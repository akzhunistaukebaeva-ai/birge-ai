// Мәтінді дыбыстау.
// 1) Негізгі: Назарбаев университеті ISSAI KazakhTTS моделі (серверде Piper арқылы) — нақты қазақша дауыс.
// 2) Резервтік: браузердің Web Speech API (сервер қызметі қолжетімсіз болса).
// Дыбыс деңгейі Web Audio анализаторымен өлшеніп, AI мұғалімнің аузы соған сай қозғалады.
import { DEMO_MODE } from './api';

export interface VoiceInfo { available: boolean; kazakh: boolean; voiceName: string | null; engine: 'issai' | 'browser' | 'none' }
export interface ServerTTS { available: boolean; voices: { id: string; label: string }[]; defaultVoice: string; attribution: string; status: string; error?: string | null }

let server: ServerTTS | null = null;
let serverLoad: Promise<ServerTTS | null> | null = null;
const listeners = new Set<() => void>();
const VOICE_KEY = 'birge_voice';
const ENGINE_KEY = 'birge_tts_engine'; // 'auto' | 'browser'

export function loadServerTTS(force = false): Promise<ServerTTS | null> {
  if (DEMO_MODE) return Promise.resolve(null);
  if (serverLoad && !force) return serverLoad;
  serverLoad = fetch('/api/tts/status', { credentials: 'same-origin' })
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null)
    .then((s) => { server = s; listeners.forEach((l) => l()); return s; });
  return serverLoad;
}
export const getServerTTS = () => server;
export const onTTSChange = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };

export const getVoicePref = () => { try { return localStorage.getItem(VOICE_KEY) || server?.defaultVoice || 'raya'; } catch { return 'raya'; } };
export const setVoicePref = (v: string) => { try { localStorage.setItem(VOICE_KEY, v); } catch { /* */ } listeners.forEach((l) => l()); };
export const getEnginePref = () => { try { return localStorage.getItem(ENGINE_KEY) || 'auto'; } catch { return 'auto'; } };
export const setEnginePref = (v: 'auto' | 'browser') => { try { localStorage.setItem(ENGINE_KEY, v); } catch { /* */ } listeners.forEach((l) => l()); };
const useServer = () => Boolean(server?.available) && getEnginePref() !== 'browser';

// ---- Браузер дауысы ----
function voices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  return window.speechSynthesis.getVoices();
}
export function pickVoice(): SpeechSynthesisVoice | null {
  const v = voices();
  return v.find((x) => /^kk/i.test(x.lang)) || v.find((x) => /kazakh|қазақ/i.test(x.name)) || v.find((x) => /^ru/i.test(x.lang)) || null;
}
export function voiceInfo(): VoiceInfo {
  if (useServer()) {
    const v = server!.voices.find((x) => x.id === getVoicePref());
    return { available: true, kazakh: true, voiceName: v?.label || 'ISSAI', engine: 'issai' };
  }
  const available = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const v = pickVoice();
  return { available, kazakh: Boolean(v && (/^kk/i.test(v.lang) || /kazakh/i.test(v.name))), voiceName: v?.name || null, engine: available ? 'browser' : 'none' };
}
export function onVoicesReady(cb: () => void) {
  loadServerTTS().then(() => cb());
  const off = onTTSChange(cb);
  if (!('speechSynthesis' in window)) return off;
  window.speechSynthesis.addEventListener('voiceschanged', cb);
  return () => { off(); window.speechSynthesis.removeEventListener('voiceschanged', cb); };
}

export interface SpeakHandle { stop: () => void }
export interface SpeakOpts { volume?: number; rate?: number; onStart?: () => void; onEnd?: () => void; onBoundary?: (charIndex: number) => void; onLevel?: (level: number) => void }

// ---- Ағымдағы ойнату ----
let current: { audio?: HTMLAudioElement; raf?: number; ended?: boolean; opts?: SpeakOpts; token: number } | null = null;
let token = 0;
let ctx: AudioContext | null = null;
const audioCache = new Map<string, string>(); // мәтін → blob URL (бір беттің ішінде қайталамау үшін)

function finish(c: typeof current) {
  if (!c || c.ended) return;
  c.ended = true;
  if (c.raf) cancelAnimationFrame(c.raf);
  c.opts?.onLevel?.(0);
  c.opts?.onEnd?.();
}

function speakServer(text: string, opts: SpeakOpts): SpeakHandle {
  const my = ++token;
  const c: NonNullable<typeof current> = { token: my, opts };
  current = c;
  (async () => {
    const voice = getVoicePref();
    const key = `${voice}|${opts.rate || 1}|${text}`;
    let url = audioCache.get(key);
    try {
      if (!url) {
        const r = await fetch('/api/tts', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, voice, rate: opts.rate || 1 }) });
        if (!r.ok) throw new Error(`TTS ${r.status}`);
        url = URL.createObjectURL(await r.blob());
        audioCache.set(key, url);
      }
    } catch {
      if (current?.token !== my) return;
      // Сервер дауысы сәтсіз — браузер дауысына ауысу
      const h = speakBrowser(text, opts);
      c.audio = undefined;
      (c as any).fallback = h;
      return;
    }
    if (current?.token !== my) return; // басқа сөйлем басталып кетті
    const audio = new Audio(url);
    audio.volume = Math.max(0, Math.min(1, opts.volume ?? 1));
    c.audio = audio;
    // Дыбыс деңгейін өлшеу (ауыз қозғалысы үшін)
    let analyser: AnalyserNode | null = null;
    try {
      const C = window.AudioContext || (window as any).webkitAudioContext;
      ctx ||= new C();
      if (ctx.state === 'suspended') await ctx.resume();
      const src = ctx.createMediaElementSource(audio);
      analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      src.connect(analyser);
      analyser.connect(ctx.destination);
    } catch { analyser = null; }
    const data = new Uint8Array(1024);
    const words: number[] = [];
    text.replace(/\S+/g, (_m, i) => { words.push(i); return _m; });
    const tick = () => {
      if (c.ended) return;
      if (analyser && opts.onLevel) {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) { const v = (data[i] - 128) / 128; sum += v * v; }
        opts.onLevel(Math.min(1, Math.sqrt(sum / data.length) * 4.2));
      }
      if (opts.onBoundary && audio.duration) {
        const pos = Math.floor((audio.currentTime / audio.duration) * text.length);
        const w = words.filter((i) => i <= pos).pop();
        if (w !== undefined) opts.onBoundary(w);
      }
      c.raf = requestAnimationFrame(tick);
    };
    audio.onplay = () => { opts.onStart?.(); c.raf = requestAnimationFrame(tick); };
    audio.onended = () => finish(c);
    audio.onerror = () => finish(c);
    try { await audio.play(); } catch { finish(c); }
  })();
  return { stop: () => stopSpeech(true) };
}

function speakBrowser(text: string, opts: SpeakOpts): SpeakHandle {
  if (!('speechSynthesis' in window)) { opts.onEnd?.(); return { stop: () => {} }; }
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/\*\*/g, ''));
  const v = pickVoice();
  if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'kk-KZ';
  u.volume = opts.volume ?? 1;
  u.rate = (opts.rate ?? 1) * 0.92;
  let levelTimer: number | undefined;
  u.onstart = () => {
    opts.onStart?.();
    // Браузер дауысының деңгейін өлшеу мүмкін емес — шамамен қозғалыс
    if (opts.onLevel) levelTimer = window.setInterval(() => opts.onLevel!(0.25 + Math.random() * 0.6), 110);
  };
  const end = () => { clearInterval(levelTimer); opts.onLevel?.(0); opts.onEnd?.(); };
  u.onend = end;
  u.onerror = end;
  u.onboundary = (e) => opts.onBoundary?.(e.charIndex);
  synth.speak(u);
  return { stop: () => { synth.cancel(); end(); } };
}

export function speak(text: string, opts: SpeakOpts = {}): SpeakHandle {
  stopSpeech(true);
  if (useServer()) return speakServer(text, opts);
  return speakBrowser(text, opts);
}

export const pauseSpeech = () => { if (current?.audio) current.audio.pause(); else window.speechSynthesis?.pause(); };
export const resumeSpeech = () => { if (current?.audio) current.audio.play().catch(() => {}); else window.speechSynthesis?.resume(); };
export function stopSpeech(silent = true) {
  const c = current;
  current = null;
  token++;
  if (c?.audio) { c.audio.pause(); c.audio.src = ''; }
  if (c && !silent) finish(c); else if (c) { c.ended = true; if (c.raf) cancelAnimationFrame(c.raf); c.opts?.onLevel?.(0); }
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
}
