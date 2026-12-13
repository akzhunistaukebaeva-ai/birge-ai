// ===== SoundManager =====
// Бүкіл қосымшаға ортақ, бір жерде басқарылатын дыбыс жүйесі (Web Audio API).
// • Дыбыстар файлсыз синтезделеді — жүктеу қажет емес.
// • Бірінші пайдаланушы әрекетіне дейін ешбір дыбыс ойнатылмайды (autoplay ережесі).
// • Бет ашылғанда автоматты дыбыс жоқ.
// • Қабаттасудан қорғау: әр дыбысқа минималды аралық, бір мезгілде ең көбі 4 дауыс,
//   маңызды дыбыс (дұрыс жауап, жетістік) шерту дыбыстарын басып тастайды.

export type SoundName = 'click' | 'nav' | 'success' | 'correct' | 'incorrect' | 'generated' | 'achievement' | 'notify' | 'gameStart' | 'complete';

export interface SoundSettings {
  sound: boolean;
  volume: number;
  clickSound: boolean; // шерту + навигация
  successSound: boolean; // сәттілік, дұрыс/қате жауап, генерация, жетістік
  notifySound: boolean; // хабарлама
}

const KEY = 'birge_sound';
const DEFAULTS: SoundSettings = { sound: true, volume: 0.6, clickSound: true, successSound: true, notifySound: true };

const PRIORITY: Record<SoundName, number> = { click: 1, nav: 2, notify: 3, success: 4, incorrect: 4, correct: 4, gameStart: 4, complete: 5, generated: 5, achievement: 6 };
const MIN_GAP: Record<SoundName, number> = { click: 70, nav: 90, notify: 400, success: 300, incorrect: 250, correct: 200, gameStart: 500, complete: 600, generated: 600, achievement: 900 };
const GROUP: Record<SoundName, keyof SoundSettings> = {
  click: 'clickSound', nav: 'clickSound', success: 'successSound', correct: 'successSound', incorrect: 'successSound',
  generated: 'successSound', achievement: 'successSound', notify: 'notifySound', gameStart: 'successSound', complete: 'successSound',
};
export const SOUND_LABELS: Record<SoundName, string> = {
  click: 'Батырма басу', nav: 'Навигация', success: 'Сәтті әрекет', correct: 'Дұрыс жауап',
  incorrect: 'Қате жауап', generated: 'Материал дайын', achievement: 'Жетістік', notify: 'Хабарлама',
  gameStart: 'Ойын басталды', complete: 'Тапсырма аяқталды',
};

function load(): SoundSettings {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { ...DEFAULTS }; }
}

interface Voice { prio: number; nodes: AudioScheduledSourceNode[]; gain: GainNode; end: number }

class SoundManagerImpl {
  settings: SoundSettings = load();
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private unlocked = false;
  private last: Partial<Record<SoundName, number>> = {};
  private lastSemantic = 0;
  private voices: Voice[] = [];
  private listeners = new Set<(s: SoundSettings) => void>();
  private installed = false;

  get isUnlocked() { return this.unlocked; }

  set(patch: Partial<SoundSettings>) {
    this.settings = { ...this.settings, ...patch };
    this.settings.volume = Math.max(0, Math.min(1, this.settings.volume));
    try { localStorage.setItem(KEY, JSON.stringify(this.settings)); } catch { /* жеке режим */ }
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.settings.volume, this.ctx.currentTime, 0.02);
    this.listeners.forEach((l) => l(this.settings));
  }
  subscribe(fn: (s: SoundSettings) => void) { this.listeners.add(fn); return () => { this.listeners.delete(fn); }; }

  /** Пайдаланушының бірінші әрекетінде AudioContext ашылады */
  private unlock = () => {
    if (this.unlocked) return;
    const C = window.AudioContext || (window as any).webkitAudioContext;
    if (!C) return;
    this.ctx = new C();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.settings.volume;
    this.master.connect(this.ctx.destination);
    this.unlocked = true;
  };

  /** Жаһандық делегация: барлық интерактивті элементке бір тыңдаушы */
  install() {
    if (this.installed || typeof document === 'undefined') return;
    this.installed = true;
    document.addEventListener('pointerdown', this.unlock, { capture: true });
    document.addEventListener('keydown', this.unlock, { capture: true });
    document.addEventListener('click', (e) => {
      this.unlock();
      const el = (e.target as HTMLElement)?.closest?.(
        '[data-sound], a[href], button, [role="button"], [role="tab"], [role="radio"], [role="switch"], [role="checkbox"], [role="menuitem"], summary, input[type="checkbox"], input[type="radio"]',
      ) as HTMLElement | null;
      if (!el) return;
      if ((el as HTMLButtonElement).disabled || el.getAttribute('aria-disabled') === 'true') return;
      const explicit = el.dataset.sound;
      if (explicit === 'none') return;
      if (explicit) return this.play(explicit as SoundName);
      const isNav = el.tagName === 'A' || el.getAttribute('role') === 'tab' || el.closest('nav');
      this.play(isNav ? 'nav' : 'click');
    }, { capture: true });
  }

  play(name: SoundName) {
    const s = this.settings;
    if (!s.sound || !s[GROUP[name]] || !this.unlocked || !this.ctx || !this.master) return;
    const now = performance.now();
    if (now - (this.last[name] || 0) < MIN_GAP[name]) return;
    const prio = PRIORITY[name];
    // Маңызды дыбыстан кейін бірден келген төмен/тең басымдықты дыбысты өткізіп жібереміз
    if (prio >= 3 && prio <= 4 && now - this.lastSemantic < 350) return;
    if (prio <= 2 && now - this.lastSemantic < 120) return;
    this.last[name] = now;
    if (prio >= 3) this.lastSemantic = now;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    const t = this.ctx.currentTime;
    this.voices = this.voices.filter((v) => v.end > t);
    if (prio >= 4) this.voices.filter((v) => v.prio <= 2).forEach((v) => this.stopVoice(v));
    if (this.voices.length >= 4) this.stopVoice(this.voices.sort((a, b) => a.prio - b.prio)[0]);
    const voice: Voice = { prio, nodes: [], gain: this.ctx.createGain(), end: t };
    voice.gain.connect(this.master);
    this.voices.push(voice);
    RECIPES[name](this.ctx, voice, t);
  }

  private stopVoice(v: Voice) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    v.gain.gain.cancelScheduledValues(t);
    v.gain.gain.setTargetAtTime(0, t, 0.01);
    v.end = t;
    this.voices = this.voices.filter((x) => x !== v);
  }
}

// ---- Дыбыс рецептері ----
function note(ctx: AudioContext, v: Voice, freq: number, start: number, dur: number, opts: { type?: OscillatorType; gain?: number; glideTo?: number; attack?: number } = {}) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = opts.type || 'sine';
  o.frequency.setValueAtTime(freq, start);
  if (opts.glideTo) o.frequency.exponentialRampToValueAtTime(opts.glideTo, start + dur);
  const peak = opts.gain ?? 0.2;
  const a = opts.attack ?? 0.006;
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(peak, start + a);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g).connect(v.gain);
  o.start(start);
  o.stop(start + dur + 0.03);
  v.nodes.push(o);
  v.end = Math.max(v.end, start + dur + 0.03);
}
function tick(ctx: AudioContext, v: Voice, start: number, gain = 0.12, freq = 2400) {
  const len = Math.floor(ctx.sampleRate * 0.018);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.4;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(v.gain);
  src.start(start);
  v.nodes.push(src);
  v.end = Math.max(v.end, start + 0.03);
}

const RECIPES: Record<SoundName, (c: AudioContext, v: Voice, t: number) => void> = {
  click: (c, v, t) => { tick(c, v, t, 0.18, 2600); note(c, v, 1320, t, 0.035, { gain: 0.035 }); },
  nav: (c, v, t) => { note(c, v, 540, t, 0.09, { gain: 0.07, glideTo: 680 }); tick(c, v, t, 0.06, 1800); },
  success: (c, v, t) => { note(c, v, 659.25, t, 0.16, { type: 'triangle', gain: 0.13 }); note(c, v, 987.77, t + 0.08, 0.24, { type: 'triangle', gain: 0.12 }); },
  correct: (c, v, t) => {
    [783.99, 987.77, 1318.5].forEach((f, i) => note(c, v, f, t + i * 0.07, 0.2, { type: 'triangle', gain: 0.13 }));
    note(c, v, 2637, t + 0.21, 0.25, { gain: 0.03 });
  },
  incorrect: (c, v, t) => { note(c, v, 330, t, 0.22, { gain: 0.07, glideTo: 262 }); note(c, v, 247, t + 0.12, 0.22, { gain: 0.05 }); },
  generated: (c, v, t) => {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      note(c, v, f, t + i * 0.09, 0.45, { gain: 0.09, attack: 0.01 });
      note(c, v, f * 2, t + i * 0.09 + 0.18, 0.3, { gain: 0.02 }); // жұмсақ «жаңғырық»
    });
  },
  achievement: (c, v, t) => {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => note(c, v, f, t + i * 0.1, 0.22, { type: 'triangle', gain: 0.13 }));
    [1046.5, 1318.5, 1568].forEach((f) => note(c, v, f, t + 0.42, 0.7, { type: 'triangle', gain: 0.07, attack: 0.02 }));
    [2093, 2637, 3136].forEach((f, i) => note(c, v, f, t + 0.5 + i * 0.06, 0.18, { gain: 0.025 }));
  },
  gameStart: (c, v, t) => {
    note(c, v, 392, t, 0.12, { type: 'triangle', gain: 0.1 }); note(c, v, 523.25, t + 0.1, 0.12, { type: 'triangle', gain: 0.11 });
    note(c, v, 659.25, t + 0.2, 0.28, { type: 'triangle', gain: 0.12, glideTo: 698.46 });
  },
  complete: (c, v, t) => {
    note(c, v, 587.33, t, 0.14, { type: 'triangle', gain: 0.11 }); note(c, v, 783.99, t + 0.1, 0.14, { type: 'triangle', gain: 0.12 });
    note(c, v, 1174.66, t + 0.2, 0.42, { gain: 0.09, attack: 0.015 }); note(c, v, 1567.98, t + 0.26, 0.3, { gain: 0.03 });
  },
  notify: (c, v, t) => { note(c, v, 880, t, 0.16, { gain: 0.08 }); note(c, v, 1174.66, t + 0.1, 0.26, { gain: 0.07 }); },
};

export const SoundManager = new SoundManagerImpl();
export const sound = (n: SoundName) => SoundManager.play(n);

// Ескі API-мен үйлесімділік
export const getSound = () => SoundManager.settings;
export const setSound = (p: Partial<SoundSettings>) => SoundManager.set(p);
export const subscribeSound = (fn: (s: SoundSettings) => void) => SoundManager.subscribe(fn);
export const playClick = () => sound('click');
export const playSuccess = () => sound('success');
export const playNotify = () => sound('notify');
export const playSoftError = () => sound('incorrect');
