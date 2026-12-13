import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Play, Pause, Square, Volume2, Subtitles, Type, Info } from 'lucide-react';
import { speak, pauseSpeech, resumeSpeech, stopSpeech, voiceInfo, onVoicesReady, SpeakHandle } from '../lib/speech';
import { useArt, artUrl } from './Art';

/**
 * Растрлық кейіпкер (бар болса): teacher/idle.png, teacher/talk-1.png, teacher/talk-2.png, teacher/blink.png.
 * Сөйлеп тұрғанда кадрлар ауысып, ауыз қозғалады; дыбыс тоқтаса — idle кадр.
 */
function TeacherFrames({ speaking, size, fallback, level = 0 }: { speaking: boolean; size: number; fallback: JSX.Element; level?: number }) {
  const idle = useArt('teacher/idle.webp', 'teacher/idle.png');
  const t1 = useArt('teacher/talk-1.webp', 'teacher/talk-1.png');
  const t2 = useArt('teacher/talk-2.webp', 'teacher/talk-2.png');
  const blink = useArt('teacher/blink.webp', 'teacher/blink.png');
  const [frame, setFrame] = useState<string | null>(null);
  useEffect(() => {
    if (!idle) return;
    if (speaking && t1) return; // кадрды дыбыс деңгейі таңдайды (төменде)
    setFrame(idle);
    if (!blink) return;
    const id = window.setInterval(() => { setFrame(blink); setTimeout(() => setFrame(idle), 140); }, 4200);
    return () => clearInterval(id);
  }, [speaking, idle, t1, t2, blink]);
  if (!idle) return fallback;
  const shown = speaking && t1 ? (level < 0.12 ? idle : level < 0.42 || !t2 ? t1 : t2) : (frame || idle);
  return (
    <div className="relative" style={{ width: size, height: size * 1.09 }}>
      {/* Барлық кадрлар алдын ала жүктеледі, тек біреуі көрінеді — жыпылықтау болмайды */}
      {[idle, t1, t2, blink].filter(Boolean).map((f) => (
        <img key={f} src={artUrl(f!)} alt={f === idle ? 'AI мұғалім Айгерім' : ''} aria-hidden={f !== idle} className="absolute inset-0 w-full h-full object-contain transition-none" style={{ opacity: shown === f ? 1 : 0 }} />
      ))}
    </div>
  );
}

/** Анимацияланған AI мұғалім кейіпкері (SVG). Ауыз тек нақты дыбыстау кезінде қозғалады. */
export function TeacherFigure({ speaking, mood = 'happy', size = 220, wave = false, level }: { speaking: boolean; mood?: 'happy' | 'cheer'; size?: number; wave?: boolean; level?: number }) {
  return (
    <svg viewBox="0 0 220 240" width={size} height={size * 1.09} role="img" aria-label="AI мұғалім Айгерім">
      <defs>
        <linearGradient id="t-bg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#DBEAFE" /><stop offset="1" stopColor="#EFF6FF" /></linearGradient>
        <linearGradient id="t-coat" x1="0" x2="1"><stop offset="0" stopColor="#2563EB" /><stop offset="1" stopColor="#1D4ED8" /></linearGradient>
      </defs>
      <circle cx="110" cy="118" r="104" fill="url(#t-bg)" />
      <motion.g animate={{ y: [0, -3, 0] }} transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}>
        {/* дене */}
        <path d="M40 240c4-48 32-72 70-72s66 24 70 72z" fill="url(#t-coat)" />
        <path d="M96 168l14 22 14-22" fill="#fff" />
        <circle cx="110" cy="205" r="5" fill="#F5C451" />
        {/* қол */}
        <motion.g style={{ originX: '168px', originY: '200px' }} animate={wave ? { rotate: [0, -18, 6, -18, 0] } : { rotate: 0 }} transition={{ duration: 1.6, repeat: wave ? 2 : 0 }}>
          <path d="M168 200c10-22 18-44 14-62" stroke="#1D4ED8" strokeWidth="18" strokeLinecap="round" fill="none" />
          <circle cx="182" cy="132" r="11" fill="#EDC19B" />
        </motion.g>
        {/* бас */}
        <rect x="100" y="140" width="20" height="26" rx="8" fill="#E3B48C" />
        <path d="M58 96c0-40 24-62 52-62s52 22 52 62c0 8-2 30-6 40H64c-4-10-6-32-6-40z" fill="#3B2416" />
        <ellipse cx="110" cy="104" rx="40" ry="45" fill="#EDC19B" />
        <path d="M70 88c8-26 26-36 40-36 18 0 34 10 42 34-16-6-30-18-38-28-8 12-26 24-44 30z" fill="#3B2416" />
        {/* көз (жыпылықтау) */}
        <motion.g animate={{ scaleY: [1, 1, 0.1, 1] }} transition={{ duration: 4, repeat: Infinity, times: [0, 0.9, 0.95, 1] }} style={{ originY: '102px' }}>
          <ellipse cx="94" cy="102" rx="5" ry="6" fill="#1E293B" />
          <ellipse cx="126" cy="102" rx="5" ry="6" fill="#1E293B" />
          <circle cx="96" cy="100" r="1.6" fill="#fff" /><circle cx="128" cy="100" r="1.6" fill="#fff" />
        </motion.g>
        <g stroke="#102D63" strokeWidth="2.6" fill="none" opacity=".85"><rect x="83" y="92" width="22" height="19" rx="8" /><rect x="115" y="92" width="22" height="19" rx="8" /><path d="M105 100h10" /></g>
        <path d="M86 86q8-6 16 0M118 86q8-6 16 0" stroke="#3B2416" strokeWidth="3" strokeLinecap="round" fill="none" />
        <circle cx="84" cy="120" r="6" fill="#F9A8A8" opacity=".55" /><circle cx="136" cy="120" r="6" fill="#F9A8A8" opacity=".55" />
        {/* ауыз */}
        {speaking ? (
          <ellipse cx="110" cy="128" rx={8 + (level || 0) * 2} ry={1.6 + (level || 0) * 8} fill="#9F1239" style={{ transition: 'ry 60ms linear, rx 60ms linear' }} />
        ) : (
          <path d={mood === 'cheer' ? 'M96 124q14 16 28 0' : 'M99 125q11 9 22 0'} stroke="#9F1239" strokeWidth="3.4" fill={mood === 'cheer' ? '#9F1239' : 'none'} strokeLinecap="round" />
        )}
      </motion.g>
    </svg>
  );
}

export function AITeacher({ line, autoLabel = 'Тыңдау', compact = false, onDone }: { line: string; autoLabel?: string; compact?: boolean; onDone?: () => void }) {
  const [state, setState] = useState<'idle' | 'speaking' | 'paused'>('idle');
  const [subs, setSubs] = useState(true);
  const [textOnly, setTextOnly] = useState(false);
  const [volume, setVolume] = useState(0.9);
  const [charIdx, setCharIdx] = useState(-1);
  const [level, setLevel] = useState(0);
  const [vi, setVi] = useState(voiceInfo());
  const h = useRef<SpeakHandle | null>(null);
  useEffect(() => onVoicesReady(() => setVi(voiceInfo())), []);
  useEffect(() => () => stopSpeech(), []);
  useEffect(() => { stopSpeech(); setState('idle'); setCharIdx(-1); }, [line]);

  const play = () => {
    if (textOnly || !vi.available) { onDone?.(); return; }
    if (state === 'paused') { resumeSpeech(); setState('speaking'); return; }
    h.current = speak(line, {
      volume,
      onStart: () => setState('speaking'),
      onEnd: () => { setState('idle'); setCharIdx(-1); onDone?.(); },
      onBoundary: (i) => setCharIdx(i),
      onLevel: (l) => setLevel(l),
    });
  };
  const pause = () => { pauseSpeech(); setState('paused'); setLevel(0); };
  const stop = () => { h.current?.stop(); setState('idle'); setLevel(0); setCharIdx(-1); };

  const words = line.split(/(\s+)/);
  let pos = 0;
  return (
    <div className={`flex ${compact ? 'flex-col sm:flex-row sm:items-center' : 'flex-col md:flex-row md:items-center'} gap-4 md:gap-6`}>
      <div className="shrink-0 mx-auto md:mx-0"><TeacherFrames speaking={state === 'speaking'} level={level} size={compact ? 110 : 200} fallback={<TeacherFigure speaking={state === 'speaking'} level={level} size={compact ? 110 : 200} wave={!compact && state === 'speaking'} />} /></div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-2">
          <span className="font-bold text-ink">AI мұғалім Айгерім</span>
          <span className="text-[11px] px-2 py-0.5 rounded-full bg-line-soft text-ink-3" title={vi.engine === 'issai' ? 'Дыбыстау: Назарбаев университеті ISSAI KazakhTTS моделі' : 'Дыбыс браузердің сөйлеу синтезі арқылы шығады'}>
            {vi.engine === 'issai' ? `ISSAI KazakhTTS · ${vi.voiceName}` : vi.available ? (vi.kazakh ? 'Қазақ дауысы (браузер)' : 'Браузер дауысы (резервтік)') : 'Дыбыс қолжетімсіз'}
          </span>
        </div>
        {(subs || textOnly) && (
          <motion.div key={line} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="relative rounded-2xl rounded-tl-sm bg-white border border-brand-100 p-4 text-[15px] leading-relaxed text-ink-2 shadow-card">
            {words.map((w, i) => {
              const start = pos; pos += w.length;
              const active = state === 'speaking' && charIdx >= start && charIdx < pos && w.trim();
              return <span key={i} className={active ? 'bg-accent/50 rounded' : ''}>{w}</span>;
            })}
          </motion.div>
        )}
        {vi.engine === 'browser' && !vi.kazakh && !textOnly && (
          <p className="mt-2 text-[11px] text-ink-4 flex items-center gap-1"><Info size={12} /> Құрылғыда қазақ дауысы табылмады, сондықтан айтылым дәл болмауы мүмкін. Субтитр әрқашан қолжетімді.</p>
        )}
        <div className="flex flex-wrap items-center gap-2 mt-3">
          {state === 'speaking' ? (
            <button onClick={pause} className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-navy text-white text-sm font-semibold"><Pause size={16} /> Кідірту</button>
          ) : (
            <button onClick={play} disabled={textOnly || !vi.available || !line.trim()} className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-brand text-white text-sm font-semibold disabled:opacity-50"><Play size={16} /> {state === 'paused' ? 'Жалғастыру' : autoLabel}</button>
          )}
          {state !== 'idle' && <button onClick={stop} aria-label="Тоқтату" className="h-10 w-10 grid place-items-center rounded-xl bg-white border border-line text-ink-2"><Square size={15} /></button>}
          <label className="inline-flex items-center gap-2 h-10 px-3 rounded-xl bg-white border border-line text-ink-3" title="Дыбыс деңгейі">
            <Volume2 size={16} />
            <input type="range" min={0} max={1} step={0.1} value={volume} onChange={(e) => setVolume(Number(e.target.value))} className="w-20 accent-brand" aria-label="Дыбыс деңгейі" />
          </label>
          <button onClick={() => setSubs((s) => !s)} aria-pressed={subs} className={`h-10 px-3 rounded-xl border text-sm inline-flex items-center gap-1.5 ${subs ? 'bg-brand-50 border-brand-100 text-brand' : 'bg-white border-line text-ink-3'}`}><Subtitles size={16} /> Субтитр</button>
          <button onClick={() => { stop(); setTextOnly((t) => !t); }} aria-pressed={textOnly} className={`h-10 px-3 rounded-xl border text-sm inline-flex items-center gap-1.5 ${textOnly ? 'bg-brand-50 border-brand-100 text-brand' : 'bg-white border-line text-ink-3'}`}><Type size={16} /> Тек мәтін</button>
        </div>
      </div>
    </div>
  );
}
