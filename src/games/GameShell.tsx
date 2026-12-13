import { ReactNode, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Play, RotateCcw, Volume2, Star, Trophy } from 'lucide-react';
import { PRAISE, RETRY } from '@shared/story.js';
import { describePresentation } from '@shared/needs.js';
import { Button, Badge } from '../components/ui';
import { sound } from '../lib/sound';
import { speak } from '../lib/speech';
import { R } from '../lib/api';
import { useToast } from '../lib/app';
import { Art } from '../components/Art';

export interface GameApi {
  p: any;
  /** Әр элемент үшін жауапты тіркеу: бірінші әрекеттегі дұрыстық есептеледі */
  report: (itemKey: string, ok: boolean) => void;
  finish: () => void;
  say: (t: string) => void;
}
export interface GameMeta { id: string; title: string; emoji: string; color: string; mechanic: string; instructions: string; Component: (api: GameApi) => JSX.Element }

export function Confetti() {
  const bits = Array.from({ length: 36 });
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {bits.map((_, i) => (
        <motion.span key={i} className="absolute w-2.5 h-3.5 rounded-sm" style={{ left: `${(i * 37) % 100}%`, background: ['#2563EB', '#F5C451', '#16A085', '#EC4899', '#8B5CF6'][i % 5] }}
          initial={{ y: -20, rotate: 0, opacity: 1 }} animate={{ y: 520, rotate: 360 + i * 20, opacity: [1, 1, 0] }} transition={{ duration: 2 + (i % 5) * 0.3, delay: (i % 7) * 0.08 }} />
      ))}
    </div>
  );
}

export function GameShell({ game, p, student, lessonId, onDone, embedded }: { game: GameMeta; p: any; student?: { id: number; full_name: string } | null; lessonId?: number | null; onDone?: (r: { correct: number; total: number }) => void; embedded?: boolean }) {
  const toast = useToast();
  const [phase, setPhase] = useState<'intro' | 'play' | 'done'>('intro');
  const [round, setRound] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const items = useRef<Record<string, { first: boolean; tries: number }>>({});
  const start = useRef(Date.now());
  const [summary, setSummary] = useState({ correct: 0, total: 0, attempts: 0, stars: 0 });
  const [saved, setSaved] = useState(false);
  const progressCount = Object.keys(items.current).length;

  const api: GameApi = {
    p,
    report: (key, ok) => {
      const it = items.current[key] || { first: ok, tries: 0 };
      it.tries++;
      items.current[key] = it;
      setFeedback({ ok, text: ok ? PRAISE[(it.tries + key.length) % PRAISE.length] : RETRY });
      sound(ok ? 'correct' : 'incorrect');
      if (p.audio && !p.silent) speak(ok ? PRAISE[0] : RETRY);
      setTimeout(() => setFeedback(null), 1400);
    },
    finish: async () => {
      const vals = Object.values(items.current);
      const correct = vals.filter((v) => v.first).length;
      const total = vals.length;
      const attempts = vals.reduce((a, v) => a + v.tries, 0);
      const ratio = total ? correct / total : 0;
      const stars = ratio >= 0.9 ? 3 : ratio >= 0.6 ? 2 : 1;
      setSummary({ correct, total, attempts, stars });
      setPhase('done');
      sound(stars === 3 ? 'achievement' : 'success');
      if (student) {
        try {
          await R.create('results', {
            student_id: student.id, lesson_id: lessonId || null, activity_type: 'game', activity_key: game.title,
            correct, total, attempts, stars, duration_sec: Math.round((Date.now() - start.current) / 1000),
            adaptations: describePresentation(p), objective_met: ratio >= 0.7 ? 1 : 0,
          });
          setSaved(true);
        } catch (e: any) { toast('error', `Нәтиже сақталмады: ${e.message}`); }
      }
      onDone?.({ correct, total });
    },
    say: (t) => { if (!p.silent) speak(t); },
  };

  const restart = () => { items.current = {}; start.current = Date.now(); setSaved(false); setRound((r) => r + 1); setPhase('play'); };
  const C = game.Component;
  return (
    <div className={`relative overflow-hidden rounded-3xl border ${p.highContrast ? 'border-black border-2 bg-white' : 'border-line bg-white'} shadow-card`} style={{ fontSize: `${(p.fontScale || 1) * 100}%` }}>
      <div className="flex items-center gap-3 px-4 md:px-6 py-4 text-white" style={{ background: `linear-gradient(120deg, ${game.color}, #102D63)` }}>
        <span className="text-3xl">{game.emoji}</span>
        <div className="flex-1 min-w-0">
          <h2 className="font-bold text-lg leading-tight">{game.title}</h2>
          <p className="text-xs text-white/75">{game.mechanic}</p>
        </div>
        {phase === 'play' && <span className="text-sm font-bold bg-white/15 px-3 py-1 rounded-full">✓ {progressCount}</span>}
      </div>
      <div className={`p-4 md:p-6 ${embedded ? '' : 'min-h-[380px]'}`}>
        {phase === 'intro' && (
          <div className="text-center max-w-xl mx-auto py-6">
            <Art name={[`games/${game.id}.webp`, `games/${game.id}.png`]} alt={game.title} className="mx-auto mb-5 w-full max-w-sm aspect-video rounded-2xl overflow-hidden shadow-card" imgClassName="object-cover"
              fallback={<motion.div className="text-7xl mb-4" animate={{ rotate: [0, -8, 8, 0] }} transition={{ duration: 2, repeat: Infinity }}>{game.emoji}</motion.div>} />
            <h3 className="font-bold text-ink text-xl mb-2">Нұсқаулық</h3>
            <p className="text-ink-2">{game.instructions}</p>
            {describePresentation(p).length > 0 && (
              <div className="mt-4 flex flex-wrap justify-center gap-1.5">{describePresentation(p).slice(0, 6).map((d: string) => <Badge key={d}>{d}</Badge>)}</div>
            )}
            <div className="mt-6 flex justify-center gap-2">
              {!p.silent && <Button variant="secondary" icon={<Volume2 size={18} />} onClick={() => speak(game.instructions)}>Тыңдау</Button>}
              <Button size={p.largeButtons ? 'lg' : 'md'} data-sound="gameStart" icon={<Play size={18} />} onClick={() => { start.current = Date.now(); setPhase('play'); }}>Бастау</Button>
            </div>
            {!student && <p className="mt-4 text-xs text-gold-600">Оқушы таңдалмаған — жаттығу режимі, нәтиже сақталмайды.</p>}
          </div>
        )}
        {phase === 'play' && <C key={round} {...api} />}
        {phase === 'done' && (
          <div className="text-center py-8 relative">
            <Confetti />
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', damping: 10 }} className="inline-grid place-items-center w-24 h-24 rounded-full bg-accent text-ink mb-4"><Trophy size={44} /></motion.div>
            <h3 className="text-2xl font-bold text-ink">{summary.stars === 3 ? 'Жарайсың!' : summary.stars === 2 ? 'Керемет ой!' : 'Тамаша талпыныс!'}</h3>
            <div className="flex justify-center gap-1 my-3">{[1, 2, 3].map((s) => <motion.span key={s} initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.3 + s * 0.2 }}><Star size={40} className={s <= summary.stars ? 'fill-accent text-accent' : 'text-slate-200'} /></motion.span>)}</div>
            <p className="text-ink-2">Бірінші әрекетпен дұрыс: <b>{summary.correct}/{summary.total}</b> · Барлық әрекет: {summary.attempts}</p>
            {saved && <p className="text-xs text-success mt-2">Нәтиже {student?.full_name} профиліне сақталды</p>}
            <div className="mt-6 flex justify-center gap-2"><Button variant="secondary" icon={<RotateCcw size={16} />} onClick={restart}>Қайта ойнау</Button></div>
          </div>
        )}
      </div>
      <AnimatePresence>
        {feedback && phase === 'play' && (
          <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} className={`absolute bottom-4 left-1/2 -translate-x-1/2 px-5 py-2.5 rounded-full font-bold shadow-lift ${feedback.ok ? 'bg-success text-white' : 'bg-gold-100 text-gold-600'}`}>
            {feedback.ok ? '⭐ ' : '💪 '}{feedback.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Choice({ children, onClick, state, big, className = '' }: { children: ReactNode; onClick: () => void; state?: 'ok' | 'bad' | null; big?: boolean; className?: string }) {
  return (
    <motion.button type="button" data-sound="none" onClick={onClick} whileTap={{ scale: 0.95 }} animate={state === 'bad' ? { x: [0, -8, 8, -6, 6, 0] } : {}}
      className={`rounded-2xl border-2 px-4 font-semibold text-ink transition focus-visible:ring-4 focus-visible:ring-brand/30 outline-none ${big ? 'min-h-[72px] text-lg' : 'min-h-[52px]'} ${state === 'ok' ? 'bg-success-50 border-success text-success' : state === 'bad' ? 'bg-gold-50 border-gold-400' : 'bg-white border-line hover:border-brand-300 hover:bg-brand-25'} ${className}`}>
      {children}
    </motion.button>
  );
}
