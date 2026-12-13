import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Play, Pause, RotateCcw, ChevronLeft, ChevronRight, Maximize, Minimize, Info } from 'lucide-react';
import { STORY_SCENES, STORY_META } from '@shared/story.js';
import { syllabify } from '@shared/adapt.js';
import { speak, stopSpeech, voiceInfo } from '../lib/speech';
import { useArt, artUrl } from './Art';

export const STORY_MODES = [
  { id: 'normal', label: 'Қалыпты' },
  { id: 'simple', label: 'Жеңілдетілген баяндау' },
  { id: 'subtitles', label: 'Субтитрмен' },
  { id: 'visual', label: 'Көрнекі түсіндірмемен' },
  { id: 'short', label: 'Қысқа көріністер' },
  { id: 'large', label: 'Ірі мәтін' },
] as const;
export type StoryMode = (typeof STORY_MODES)[number]['id'];

/** Оқушы қажеттіліктерінен көрініс режимдерін анықтау */
export function modesFromPresentation(p: any): StoryMode[] {
  const m: StoryMode[] = ['subtitles'];
  if (p?.simpleText) m.push('simple');
  if (p?.visualExplanations || p?.pictures) m.push('visual');
  if (p?.shortScenes || p?.oneAtATime) m.push('short');
  if (p?.fontScale > 1) m.push('large');
  return m.length > 1 ? m : ['normal', 'subtitles'];
}

function Father({ x, holding, talking, bend }: { x: number; holding?: boolean; talking?: boolean; bend?: boolean }) {
  return (
    <motion.g initial={{ x: x - 60, opacity: 0 }} animate={{ x, opacity: 1 }} transition={{ duration: 1.2, ease: 'easeOut' }}>
      <motion.g animate={{ y: [0, -2, 0] }} transition={{ duration: 0.8, repeat: Infinity }} style={{ originX: '0px', originY: '300px' }}>
        <motion.g animate={{ rotate: bend ? 18 : 0 }} style={{ originX: '0px', originY: '250px' }}>
          <rect x="-10" y="250" width="9" height="52" rx="4" fill="#3F3F46" /><rect x="3" y="250" width="9" height="52" rx="4" fill="#3F3F46" />
          <path d="M-24 190q24-14 48 0l4 64h-56z" fill="#7C2D12" />
          <path d="M-4 190l4 64 4-64" stroke="#F5C451" strokeWidth="2" fill="none" />
          <circle cx="0" cy="166" r="20" fill="#D9A47A" />
          <path d="M-14 176q14 14 28 0v8q-14 10-28 0z" fill="#44291A" />
          <path d="M-22 156q22-26 44 0z" fill="#F8FAFC" /><path d="M-20 156h40" stroke="#B91C1C" strokeWidth="3" />
          <circle cx="-7" cy="166" r="2" fill="#1E293B" /><circle cx="7" cy="166" r="2" fill="#1E293B" />
          {talking ? <motion.ellipse cx="0" cy="176" rx="4" ry="2" fill="#7F1D1D" animate={{ ry: [1, 3.5, 1.5, 3] }} transition={{ duration: 0.6, repeat: Infinity }} /> : null}
          <path d="M22 200q14 20 8 40" stroke="#7C2D12" strokeWidth="10" strokeLinecap="round" fill="none" />
          {holding && <path d="M24 244a7 7 0 1 1 12 0" stroke="#71717A" strokeWidth="4" fill="none" />}
        </motion.g>
      </motion.g>
    </motion.g>
  );
}

function Son({ x, bend, sad, happy }: { x: number; bend?: boolean; sad?: boolean; happy?: boolean }) {
  return (
    <motion.g initial={{ x: x - 60, opacity: 0 }} animate={{ x, opacity: 1 }} transition={{ duration: 1.3, ease: 'easeOut' }}>
      <motion.g animate={bend ? { rotate: [0, 35, 35, 0] } : { y: [0, -2, 0] }} transition={bend ? { duration: 1.6, repeat: Infinity, repeatDelay: 0.4 } : { duration: 0.7, repeat: Infinity }} style={{ originX: '0px', originY: '262px' }}>
        <rect x="-8" y="262" width="7" height="40" rx="3" fill="#1E3A8A" /><rect x="2" y="262" width="7" height="40" rx="3" fill="#1E3A8A" />
        <rect x="-16" y="216" width="32" height="50" rx="12" fill="#16A085" />
        <circle cx="0" cy="198" r="16" fill="#E8B58E" />
        <path d="M-16 194q16-22 32 0q-16-8-32 0z" fill="#27180F" />
        <circle cx="-5" cy="198" r="1.8" fill="#1E293B" /><circle cx="5" cy="198" r="1.8" fill="#1E293B" />
        <path d={sad ? 'M-5 208q5-4 10 0' : happy ? 'M-6 205q6 7 12 0' : 'M-4 206h8'} stroke="#7F1D1D" strokeWidth="2" fill="none" strokeLinecap="round" />
      </motion.g>
    </motion.g>
  );
}

function Background({ kind }: { kind: string }) {
  const sky = kind === 'sunset' ? ['#FDBA74', '#FDE68A'] : ['#93C5FD', '#E0F2FE'];
  return (
    <g>
      <defs><linearGradient id={`sky-${kind}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={sky[0]} /><stop offset="1" stopColor={sky[1]} /></linearGradient></defs>
      <rect width="640" height="360" fill={`url(#sky-${kind})`} />
      <motion.circle cx={kind === 'sunset' ? 520 : 540} cy={kind === 'sunset' ? 230 : 70} r="34" fill={kind === 'sunset' ? '#F97316' : '#FDE047'} animate={{ scale: [1, 1.06, 1] }} transition={{ duration: 4, repeat: Infinity }} />
      <motion.g animate={{ x: [0, 30, 0] }} transition={{ duration: 18, repeat: Infinity }}>
        <ellipse cx="120" cy="70" rx="40" ry="13" fill="#fff" opacity=".9" /><ellipse cx="150" cy="62" rx="26" ry="12" fill="#fff" opacity=".9" />
      </motion.g>
      <path d="M0 250q120-50 240-10t220-20 180 10v130H0z" fill={kind === 'sunset' ? '#A3A35A' : '#86EFAC'} />
      <path d="M0 280q160-30 320-6t320-8v94H0z" fill={kind === 'sunset' ? '#84843F' : '#4ADE80'} />
      <path d="M-20 360q260-70 680-50v50z" fill="#D6B98C" />
      {kind === 'village' && (
        <g>
          <path d="M70 250q40-60 80 0z" fill="#F5F5F4" /><rect x="70" y="250" width="80" height="24" fill="#E7E5E4" /><path d="M104 274v-18h12v18z" fill="#92400E" />
          <rect x="410" y="232" width="110" height="60" rx="6" fill="#A16207" /><path d="M400 236l65-34 65 34z" fill="#78350F" />
          <text x="465" y="268" textAnchor="middle" fontSize="15" fill="#FEF3C7" fontWeight="700">ҰСТА</text>
        </g>
      )}
    </g>
  );
}

function Props({ props }: { props: string[] }) {
  return (
    <g>
      {props.includes('horseshoe') && (
        <motion.g initial={{ scale: 0 }} animate={{ scale: [1, 1.15, 1] }} transition={{ duration: 1.4, repeat: Infinity }} style={{ originX: '330px', originY: '318px' }}>
          <path d="M318 322a12 12 0 1 1 24 0" stroke="#71717A" strokeWidth="6" fill="none" strokeLinecap="round" />
          <circle cx="330" cy="318" r="26" fill="none" stroke="#F5C451" strokeWidth="2" strokeDasharray="4 4" />
        </motion.g>
      )}
      {props.includes('smith') && (
        <g transform="translate(470,238)">
          <rect x="-14" y="28" width="12" height="36" rx="4" fill="#27272A" /><rect x="2" y="28" width="12" height="36" rx="4" fill="#27272A" />
          <rect x="-20" y="-14" width="40" height="46" rx="12" fill="#57534E" /><circle cx="0" cy="-28" r="16" fill="#C68B5E" />
          <path d="M-14 -30q14-20 28 0z" fill="#1C1917" />
          <motion.g animate={{ rotate: [0, -40, 0] }} transition={{ duration: 0.8, repeat: Infinity }} style={{ originX: '20px', originY: '0px' }}>
            <rect x="18" y="-4" width="26" height="6" rx="2" fill="#78350F" /><rect x="40" y="-10" width="10" height="16" rx="2" fill="#52525B" />
          </motion.g>
        </g>
      )}
      {props.includes('coins') && [0, 1, 2].map((i) => (
        <motion.circle key={i} cx={380 + i * 16} cy={300} r="7" fill="#FACC15" stroke="#CA8A04" strokeWidth="2" initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.6 + i * 0.3 }} />
      ))}
      {props.includes('coins') && (
        <motion.g initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1.8 }} style={{ originX: '300px', originY: '230px' }}>
          <circle cx="292" cy="228" r="9" fill="#DC2626" /><circle cx="306" cy="232" r="9" fill="#B91C1C" /><path d="M292 219q8-14 14 4" stroke="#15803D" strokeWidth="2.5" fill="none" />
        </motion.g>
      )}
      {props.includes('cherries') && [0, 1, 2, 3, 4].map((i) => (
        <motion.g key={i} initial={{ y: -80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.4 + i * 0.7, type: 'spring', damping: 9 }}>
          <circle cx={250 + i * 46} cy={330 - (i % 2) * 8} r="7" fill="#DC2626" />
          <path d={`M${250 + i * 46} ${323 - (i % 2) * 8}q4-8 8-8`} stroke="#15803D" strokeWidth="2" fill="none" />
        </motion.g>
      ))}
    </g>
  );
}

function SceneArt({ scene }: { scene: (typeof STORY_SCENES)[number] }) {
  const id = scene.id;
  const img = useArt(`story/${id}.webp`, `story/${id}.png`, `story/${id}.jpg`);
  if (img) return (
    <motion.img src={artUrl(img)} alt={scene.visual} className="w-full h-full object-cover" initial={{ scale: 1.06 }} animate={{ scale: 1 }} transition={{ duration: 7, ease: 'easeOut' }} />
  );
  return (
    <svg viewBox="0 0 640 360" className="w-full h-full" preserveAspectRatio="xMidYMid slice" role="img" aria-label={scene.visual}>
      <Background kind={scene.bg} />
      <Props props={scene.props} />
      <Father x={id === 's4' ? 340 : 190} holding={['s3', 's4', 's5'].includes(id)} talking={['s2', 's6'].includes(id)} bend={id === 's3'} />
      <Son x={id === 's4' ? 260 : id === 's5' ? 300 : 260} bend={id === 's5'} sad={id === 's6'} happy={id === 's7'} />
      {id === 's7' && [0, 1, 2].map((i) => (
        <motion.text key={i} x={200 + i * 60} y={140} fontSize="26" initial={{ opacity: 0, y: 160 }} animate={{ opacity: [0, 1, 0], y: 100 }} transition={{ delay: i * 0.4, duration: 2.4, repeat: Infinity }}>⭐</motion.text>
      ))}
    </svg>
  );
}

export function StoryPlayer({ initialModes = ['normal', 'subtitles'], onFinish, silent = false }: { initialModes?: StoryMode[]; onFinish?: () => void; silent?: boolean }) {
  const [modes, setModes] = useState<StoryMode[]>(initialModes);
  const has = (m: StoryMode) => modes.includes(m);
  const scenes = useMemo(() => (has('short') ? STORY_SCENES.filter((s) => ['s2', 's4', 's5', 's6'].includes(s.id)) : STORY_SCENES), [modes]); // eslint-disable-line
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [full, setFull] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const timer = useRef<number>();
  const scene = scenes[Math.min(i, scenes.length - 1)];
  const textRaw = has('simple') || has('short') ? scene.simple : scene.narration;
  const tts = !silent && voiceInfo().available;

  useEffect(() => { setModes(initialModes); }, [initialModes.join(',')]); // eslint-disable-line
  useEffect(() => { if (i >= scenes.length) setI(0); }, [scenes.length]); // eslint-disable-line
  useEffect(() => () => { stopSpeech(); clearTimeout(timer.current); }, []);

  useEffect(() => {
    clearTimeout(timer.current);
    if (!playing) { stopSpeech(); return; }
    const next = () => {
      if (i < scenes.length - 1) setI((x) => x + 1);
      else { setPlaying(false); onFinish?.(); }
    };
    if (tts) {
      speak(textRaw, { onEnd: () => { timer.current = window.setTimeout(next, 900); } });
    } else {
      timer.current = window.setTimeout(next, Math.max(3500, textRaw.split(' ').length * 450));
    }
    return () => { clearTimeout(timer.current); };
  }, [playing, i, textRaw]); // eslint-disable-line

  useEffect(() => {
    const h = () => setFull(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', h);
    return () => document.removeEventListener('fullscreenchange', h);
  }, []);
  const toggleFull = () => { if (document.fullscreenElement) document.exitFullscreen(); else box.current?.requestFullscreen?.(); };
  const go = (d: number) => { stopSpeech(); setI((x) => Math.max(0, Math.min(scenes.length - 1, x + d))); };
  const toggleMode = (m: StoryMode) => setModes((ms) => (ms.includes(m) ? ms.filter((x) => x !== m) : [...ms, m]));
  const shownText = has('simple') ? syllabifyIf(textRaw, false) : textRaw;

  return (
    <div>
      <div ref={box} className={`relative overflow-hidden rounded-3xl bg-navy shadow-lift ${full ? 'flex flex-col justify-center' : ''}`}>
        <div className="relative aspect-video">
          <AnimatePresence mode="wait">
            <motion.div key={scene.id + modes.join()} className="absolute inset-0" initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
              <SceneArt scene={scene} />
            </motion.div>
          </AnimatePresence>
          <div className="absolute top-3 left-3 right-3 flex justify-between items-start gap-2 pointer-events-none">
            <span className="px-3 py-1 rounded-full bg-white/90 text-ink text-xs font-bold">{i + 1}/{scenes.length} · {scene.title}</span>
            {has('visual') && <span className="max-w-[55%] px-3 py-1.5 rounded-2xl bg-accent text-ink text-xs font-semibold shadow">👁 {scene.visual}</span>}
          </div>
          {(has('subtitles') || has('large') || !tts) && (
            <div className="absolute bottom-0 inset-x-0 p-3 md:p-4 bg-gradient-to-t from-black/75 to-transparent">
              <p className={`text-white text-center font-semibold drop-shadow ${has('large') ? 'text-xl md:text-3xl leading-snug' : 'text-sm md:text-lg'}`}>{shownText}</p>
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 px-3 py-3 bg-navy-900">
          <button onClick={() => go(-1)} aria-label="Алдыңғы көрініс" className="p-2.5 rounded-xl bg-white/10 text-white hover:bg-white/20"><ChevronLeft size={18} /></button>
          <button onClick={() => setPlaying((p) => !p)} className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-accent text-ink font-bold">{playing ? <><Pause size={16} /> Кідірту</> : <><Play size={16} /> Ойнату</>}</button>
          <button onClick={() => go(1)} aria-label="Келесі көрініс" className="p-2.5 rounded-xl bg-white/10 text-white hover:bg-white/20"><ChevronRight size={18} /></button>
          <button onClick={() => { stopSpeech(); setI(0); setPlaying(true); }} className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl bg-white/10 text-white text-sm"><RotateCcw size={15} /> Қайта</button>
          <div className="flex-1 flex gap-1 px-2 min-w-[80px]">
            {scenes.map((s, k) => <button key={s.id} onClick={() => { stopSpeech(); setI(k); }} aria-label={`Көрініс ${k + 1}`} className={`h-1.5 flex-1 rounded-full ${k <= i ? 'bg-accent' : 'bg-white/20'}`} />)}
          </div>
          <button onClick={toggleFull} aria-label="Толық экран" className="p-2.5 rounded-xl bg-white/10 text-white">{full ? <Minimize size={18} /> : <Maximize size={18} />}</button>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2" aria-label="Көру режимдері">
        {STORY_MODES.map((m) => (
          <button key={m.id} onClick={() => toggleMode(m.id)} aria-pressed={has(m.id)} className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${has(m.id) ? 'bg-navy text-white border-navy' : 'bg-white text-ink-2 border-line hover:border-brand/40'}`}>{m.label}</button>
        ))}
      </div>
      <p className="mt-3 text-xs text-ink-4 flex items-start gap-1.5"><Info size={14} className="shrink-0 mt-0.5" /> Анимация SVG/CSS арқылы жасалған (AI видео емес). {STORY_META.sourceNote} Дыбыс — браузердің сөйлеу синтезі.</p>
    </div>
  );
}

function syllabifyIf(t: string, on: boolean) { return on ? syllabify(t) : t; }
