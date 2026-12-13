import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Gamepad2, ArrowLeft, Users } from 'lucide-react';
import { R, Student } from '../lib/api';
import { useData } from '../lib/app';
import { presentationFor, describePresentation } from '@shared/needs.js';
import { Card, PageHeader, PageSkeleton, Badge } from '../components/ui';
import { StudentPicker } from '../components/StudentPicker';
import { GAMES } from '../games/games';
import { GameShell } from '../games/GameShell';
import { recommendGames } from './LessonPlayer';
import { Art } from '../components/Art';

const SID_KEY = 'birge_games_student';

export default function Games() {
  const { gameId } = useParams();
  const nav = useNavigate();
  const st = useData(() => R.list<Student>('students'));
  const [sid, setSidRaw] = useState<number | null>(() => Number(sessionStorage.getItem(SID_KEY)) || null);
  const setSid = (v: number | null) => { setSidRaw(v); sessionStorage.setItem(SID_KEY, v ? String(v) : ''); };
  const s = st.data?.find((x) => x.id === sid) || null;
  const p = useMemo(() => presentationFor(s?.supports || [], s?.needs || []), [s]);
  const rec = s ? recommendGames(p).map((g) => g.id) : [];
  if (st.loading) return <PageSkeleton />;
  const game = GAMES.find((g) => g.id === gameId);

  return (
    <div>
      {game ? (
        <button onClick={() => nav('/games')} className="inline-flex items-center gap-1 text-sm text-ink-3 hover:text-ink mb-4"><ArrowLeft size={16} /> Барлық ойындар</button>
      ) : <PageHeader icon={<Gamepad2 />} title="Интерактивті ойындар" subtitle="12 ойын — әрқайсысының өз механикасы. Барлығы оқушы қажеттілігіне бейімделеді." />}
      <Card className="p-4 mb-5">
        <div className="text-sm font-semibold text-ink-2 mb-2 flex items-center gap-2"><Users size={16} /> Ойнайтын оқушы</div>
        <StudentPicker students={st.data || []} value={sid} onChange={setSid} allowNone />
        {s && <div className="flex flex-wrap gap-1 mt-3">{describePresentation(p).map((d: string) => <Badge key={d}>{d}</Badge>)}</div>}
      </Card>
      {game ? (
        <GameShell key={game.id + (sid ?? 0)} game={game} p={p} student={s} />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {GAMES.map((g, i) => (
            <motion.button key={g.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} whileHover={{ y: -6 }} onClick={() => nav(`/games/${g.id}`)}
              className="relative text-left rounded-3xl overflow-hidden bg-white border border-line shadow-card hover:shadow-lift transition-shadow">
              <div className="h-32 grid place-items-center text-6xl relative overflow-hidden" style={{ background: `linear-gradient(135deg, ${g.color}22, ${g.color}55)` }}>
                <Art name={[`games/${g.id}.webp`, `games/${g.id}.png`]} alt="" className="absolute inset-0" imgClassName="object-cover" fallback={<motion.span animate={{ rotate: [0, -6, 6, 0] }} transition={{ duration: 3, repeat: Infinity, delay: i * 0.2 }}>{g.emoji}</motion.span>} />
                {rec.includes(g.id) && <span className="absolute top-3 right-3 text-[11px] font-bold px-2 py-1 rounded-full bg-accent text-ink">Ұсынылады</span>}
              </div>
              <div className="p-4"><div className="font-bold text-ink">{g.title}</div><div className="text-xs text-ink-3 mt-1">{g.mechanic}</div></div>
            </motion.button>
          ))}
        </div>
      )}
    </div>
  );
}
