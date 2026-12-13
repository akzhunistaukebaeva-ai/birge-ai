// Қазақша дыбыстау қызметі (ISSAI KazakhTTS, Назарбаев университеті) — Piper арқылы, тек серверде.
// Модель жоқ немесе Python/Piper орнатылмаған болса, қызмет «қолжетімсіз» болады,
// ал клиент браузердің сөйлеу синтезіне ауысады.
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..', '..');
const MODEL = process.env.PIPER_MODEL || path.join(ROOT, 'models', 'kk-issai-high.onnx');
const PYTHON = process.env.PIPER_PYTHON || 'python3';
const CACHE = process.env.TTS_CACHE_DIR || path.join(ROOT, 'data', 'tts-cache');

export const VOICES = [
  { id: 'raya', speaker: 'ISSAI_KazakhTTS_F1_Raya', label: 'Рая (әйел дауысы)' },
  { id: 'f1', speaker: 'ISSAI_KazakhTTS2_F1', label: 'Әйел дауысы 2' },
  { id: 'f2', speaker: 'ISSAI_KazakhTTS2_F2', label: 'Әйел дауысы 3' },
  { id: 'f3', speaker: 'ISSAI_KazakhTTS2_F3', label: 'Әйел дауысы 4' },
  { id: 'iseke', speaker: 'ISSAI_KazakhTTS_M1_Iseke', label: 'Исеке (ер дауысы)' },
  { id: 'm2', speaker: 'ISSAI_KazakhTTS2_M2', label: 'Ер дауысы 2' },
];
export const DEFAULT_VOICE = process.env.TTS_VOICE || 'raya';
export const ATTRIBUTION = 'Дыбыстау: ISSAI KazakhTTS / KazakhTTS2 моделі — Назарбаев университетінің Ақылды жүйелер және жасанды интеллект институты (issai.nu.edu.kz), CC BY 4.0. Mussakhojayeva S. et al. KazakhTTS: An Open-Source Kazakh Text-to-Speech Synthesis Dataset. Interspeech 2021.';

let worker = null;
let state = { status: 'off', error: null, speakers: {} }; // off | starting | ready | failed
const pending = new Map();
const inflight = new Map(); // бір мәтінге қатар келген сұрауларды біріктіру
let buf = '';

export function ttsStatus() {
  return {
    available: state.status === 'ready',
    status: state.status,
    engine: 'piper',
    model: 'ISSAI KazakhTTS (kk-issai-high)',
    voices: VOICES.map(({ id, label }) => ({ id, label })),
    defaultVoice: DEFAULT_VOICE,
    attribution: ATTRIBUTION,
    error: state.status === 'failed' ? state.error : null,
  };
}

export function startTTS() {
  if (process.env.TTS_ENABLED === 'false') { state = { ...state, status: 'off', error: 'TTS_ENABLED=false' }; return; }
  if (!fs.existsSync(MODEL)) {
    state = { ...state, status: 'failed', error: `Модель табылмады: ${path.relative(ROOT, MODEL)}. «npm run tts:setup» орындаңыз.` };
    console.log(`[tts] ${state.error}`);
    return;
  }
  fs.mkdirSync(CACHE, { recursive: true });
  state.status = 'starting';
  worker = spawn(PYTHON, [path.join(__dirname, 'piper_worker.py'), MODEL], { stdio: ['pipe', 'pipe', 'pipe'] });
  worker.on('error', (e) => { state = { ...state, status: 'failed', error: `Python іске қосылмады: ${e.message}` }; console.log('[tts]', state.error); });
  worker.stderr.on('data', (d) => { const t = String(d); if (/Error|Traceback/.test(t)) state.error = t.slice(-300); });
  worker.on('exit', (code) => {
    if (state.status !== 'failed') state = { ...state, status: 'failed', error: state.error || `Жұмысшы тоқтады (код ${code}). Python-да piper-tts орнатылғанын тексеріңіз.` };
    for (const [, p] of pending) p.reject(new Error('TTS жұмысшысы тоқтады'));
    pending.clear();
    worker = null;
    console.log(`[tts] ${state.error}`);
  });
  worker.stdout.on('data', (d) => {
    buf += d;
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (!line) continue;
      let msg;
      try { msg = JSON.parse(line); } catch { continue; }
      if (msg.ready) { state = { status: 'ready', error: null, speakers: msg.speakers || {} }; console.log('[tts] ISSAI KazakhTTS дауысы дайын'); warmUp(); continue; }
      const p = pending.get(msg.id);
      if (!p) continue;
      pending.delete(msg.id);
      clearTimeout(p.timer);
      msg.ok ? p.resolve(msg) : p.reject(new Error(msg.error || 'TTS қатесі'));
    }
  });
}

// ---- Мәтінді дайындау: ISSAI моделі тек кирилл әріптері мен тыныс белгілерін күтеді ----
const ONES = ['', 'бір', 'екі', 'үш', 'төрт', 'бес', 'алты', 'жеті', 'сегіз', 'тоғыз'];
const TENS = ['', 'он', 'жиырма', 'отыз', 'қырық', 'елу', 'алпыс', 'жетпіс', 'сексен', 'тоқсан'];
function numToKk(n) {
  if (n === 0) return 'нөл';
  if (n >= 1e6) return String(n).split('').map((d) => (d === '0' ? 'нөл' : ONES[+d])).join(' ');
  const parts = [];
  const th = Math.floor(n / 1000), rest = n % 1000;
  if (th) parts.push(th === 1 ? 'мың' : `${numToKk(th)} мың`);
  const h = Math.floor(rest / 100), t = Math.floor((rest % 100) / 10), o = rest % 10;
  if (h) parts.push(h === 1 ? 'жүз' : `${ONES[h]} жүз`);
  if (t) parts.push(TENS[t]);
  if (o) parts.push(ONES[o]);
  return parts.join(' ');
}
export function normalizeText(text) {
  return String(text || '')
    .replace(/\*\*/g, '')
    .replace(/[«»"“”„]/g, '')
    .replace(/(\d+)\s*%/g, (_, n) => `${numToKk(+n)} пайыз`)
    .replace(/\d+/g, (m) => numToKk(Number(m)))
    .replace(/[—–]/g, ', ')
    .replace(/[^\p{Script=Cyrillic}\s.,!?:;'()\-]/gu, ' ')
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function synthesize(text, voiceId = DEFAULT_VOICE, rate = 1) {
  if (state.status !== 'ready' || !worker) throw Object.assign(new Error('Қазақша дыбыстау қызметі қосылмаған'), { status: 503 });
  const clean = normalizeText(text).slice(0, 1500);
  if (!clean) throw Object.assign(new Error('Дыбыстайтын мәтін жоқ'), { status: 400 });
  const voice = VOICES.find((v) => v.id === voiceId) || VOICES.find((v) => v.id === DEFAULT_VOICE) || VOICES[0];
  const speaker = state.speakers[voice.speaker] ?? 0;
  const lengthScale = Math.max(0.7, Math.min(1.5, 1 / Math.max(0.5, Math.min(1.5, Number(rate) || 1)))) * 1.05; // балаларға сәл баяуырақ
  const key = crypto.createHash('sha256').update(`${voice.id}|${lengthScale.toFixed(2)}|${clean}`).digest('hex').slice(0, 32);
  const file = path.join(CACHE, `${key}.wav`);
  if (fs.existsSync(file)) return { file, cached: true, text: clean };
  if (inflight.has(key)) return inflight.get(key);
  const job = new Promise((resolve, reject) => {
    const id = key + Date.now();
    const timer = setTimeout(() => { pending.delete(id); reject(new Error('Дыбыстау уақыты асып кетті')); }, 60000);
    pending.set(id, { resolve: () => resolve({ file, cached: false, text: clean }), reject, timer });
    worker.stdin.write(JSON.stringify({ id, text: clean, speaker, length_scale: lengthScale, out: file }) + '\n');
  }).finally(() => inflight.delete(key));
  inflight.set(key, job);
  return job;
}

/** Сабақтың тұрақты сөйлемдерін алдын ала дыбыстап қою — қазылар алдында бірден ойнайды */
async function warmUp() {
  if (process.env.TTS_WARMUP === 'false') return;
  try {
    const { TEACHER_LINES, STORY_SCENES } = await import('../../shared/story.js');
    const lines = [...Object.values(TEACHER_LINES).flat().filter((x) => typeof x === 'string'), ...STORY_SCENES.flatMap((s) => [s.narration, s.simple])];
    let n = 0;
    for (const l of lines) { try { const r = await synthesize(l); if (!r.cached) n++; } catch { /* */ } }
    if (n) console.log(`[tts] ${n} сабақ сөйлемі алдын ала дыбысталды`);
  } catch { /* */ }
}
