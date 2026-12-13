// 12 ойын — әрқайсысының өз механикасы бар. Мазмұны: «Әке мен бала».
// Барлығы оқушы қажеттіліктеріне бейімделеді (p — presentation параметрлері).
import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, Lock, Unlock, Volume2 } from 'lucide-react';
import { QUESTIONS, EVENTS, TRUE_FALSE, DETECTIVE_CLUES, WHO_SAID, CHARACTERS, ODD_ONE_OUT, HIDDEN_WORDS } from '@shared/story.js';
import { syllabify } from '@shared/adapt.js';
import { GameApi, GameMeta, Choice } from './GameShell';
import { Button } from '../components/ui';
import { speak } from '../lib/speech';

const shuffle = <T,>(a: T[], seed = 7) => a.map((x, i) => ({ x, k: Math.sin(i * 999 + seed) })).sort((a, b) => a.k - b.k).map((o) => o.x);
const txt = (p: any, t: string) => (p.syllables ? syllabify(t) : t);

/** Сұрақты бейімдеу: иә/жоқ немесе суретті нұсқа */
function adaptQ(q: (typeof QUESTIONS)[number], p: any) {
  if (p.yesNo) return { q: q.yesNo.q, options: ['Иә', 'Жоқ'], pics: ['👍', '👎'], answer: q.yesNo.answer ? 'Иә' : 'Жоқ' };
  const opts = p.oneAtATime || p.simpleText ? q.options.slice(0, 3) : q.options;
  return { q: q.q, options: opts, pics: q.pics, answer: q.answer };
}

function QuestionBlock({ q, p, onAnswer }: { q: ReturnType<typeof adaptQ>; p: any; onAnswer: (ok: boolean) => void }) {
  const [bad, setBad] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  return (
    <div>
      <div className="flex items-start gap-2 mb-3">
        <p className="font-bold text-ink text-lg flex-1">{txt(p, q.q)}</p>
        {p.audio && <button onClick={() => speak(q.q)} aria-label="Сұрақты тыңдау" className="p-2 rounded-lg bg-brand-50 text-brand"><Volume2 size={16} /></button>}
      </div>
      <div className={`grid gap-2 ${q.options.length === 2 ? 'grid-cols-2' : 'grid-cols-2 md:grid-cols-4'}`}>
        {q.options.map((o, i) => (
          <Choice key={o} big={p.largeButtons} state={ok === o ? 'ok' : bad === o ? 'bad' : null}
            onClick={() => { if (ok) return; const r = o === q.answer; if (r) setOk(o); else { setBad(o); setTimeout(() => setBad(null), 700); } onAnswer(r); }}>
            {(p.pictures || p.yesNo) && q.pics?.[i] && <span className={`block ${p.bigPictures ? 'text-5xl' : 'text-3xl'}`}>{q.pics[i]}</span>}
            {txt(p, o)}
          </Choice>
        ))}
      </div>
    </div>
  );
}

// 1. Сиқырлы сандық
function MagicChest({ p, report, finish }: GameApi) {
  const qs = QUESTIONS.slice(0, p.oneAtATime ? 4 : 6);
  const [open, setOpen] = useState<number[]>([]);
  const [active, setActive] = useState<number | null>(p.oneAtATime ? 0 : null);
  const gems = ['💎', '🌟', '🍒', '🏅', '🎁', '🪙'];
  const done = (i: number) => {
    const n = [...open, i];
    setOpen(n);
    setTimeout(() => { if (n.length === qs.length) finish(); else setActive(p.oneAtATime ? i + 1 : null); }, 900);
  };
  return (
    <div>
      <div className={`grid gap-3 ${p.oneAtATime ? 'grid-cols-4' : 'grid-cols-3 md:grid-cols-6'} mb-5`}>
        {qs.map((_, i) => (
          <motion.button key={i} whileHover={{ y: -4 }} onClick={() => !open.includes(i) && !p.oneAtATime && setActive(i)} aria-label={`Сандық ${i + 1}`}
            className={`aspect-square rounded-2xl grid place-items-center text-4xl border-2 ${active === i ? 'border-brand bg-brand-50' : 'border-gold-100 bg-gradient-to-b from-amber-100 to-amber-200'}`}>
            <AnimatePresence mode="wait">
              {open.includes(i) ? <motion.span key="g" initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }}>{gems[i]}</motion.span> : <motion.span key="c">🧰</motion.span>}
            </AnimatePresence>
          </motion.button>
        ))}
      </div>
      {active !== null && !open.includes(active) ? (
        <motion.div key={active} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl bg-page p-4">
          <QuestionBlock q={adaptQ(qs[active], p)} p={p} onAnswer={(ok) => { report(`chest${active}`, ok); if (ok) done(active); }} />
        </motion.div>
      ) : <p className="text-center text-ink-3">Сандықты таңдап, сұраққа жауап бер — ішінен сыйлық шығады!</p>}
    </div>
  );
}

// 2. Білім лабиринті
function Maze({ p, report, finish }: GameApi) {
  const steps = QUESTIONS.slice(0, 5);
  const [pos, setPos] = useState(0);
  const [bump, setBump] = useState(false);
  const q = steps[pos];
  const doors = useMemo(() => {
    if (!q) return [];
    if (p.yesNo) return [{ label: 'Иә', ok: q.yesNo.answer }, { label: 'Жоқ', ok: !q.yesNo.answer }];
    return shuffle([q.answer, ...q.options.filter((o) => o !== q.answer).slice(0, 2)], pos).map((o) => ({ label: o, ok: o === q.answer }));
  }, [pos]); // eslint-disable-line
  const nodes = steps.length + 1;
  return (
    <div>
      <svg viewBox="0 0 600 90" className="w-full mb-4">
        <path d="M30 45 H570" stroke="#CBD5E1" strokeWidth="10" strokeDasharray="2 14" strokeLinecap="round" />
        {Array.from({ length: nodes }).map((_, i) => <circle key={i} cx={30 + (540 / (nodes - 1)) * i} cy={45} r={i === nodes - 1 ? 22 : 14} fill={i <= pos ? '#2563EB' : '#E2E8F0'} />)}
        <text x={570} y={53} textAnchor="middle" fontSize="22">🏁</text>
        <motion.text animate={{ x: 30 + (540 / (nodes - 1)) * pos + (bump ? -12 : 0) }} transition={{ type: 'spring', damping: 12 }} y={30} textAnchor="middle" fontSize="28">👦</motion.text>
      </svg>
      {q && (
        <div className="rounded-2xl bg-page p-4">
          <p className="font-bold text-ink text-lg mb-3">{txt(p, p.yesNo ? q.yesNo.q : q.q)}</p>
          <div className={`grid gap-3 ${doors.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
            {doors.map((d) => (
              <motion.button key={d.label} data-sound="none" whileHover={{ y: -3 }} onClick={() => {
                report(`maze${pos}`, d.ok);
                if (d.ok) { if (pos + 1 >= steps.length) { setPos(pos + 1); setTimeout(finish, 900); } else setPos(pos + 1); }
                else { setBump(true); setTimeout(() => setBump(false), 500); }
              }} className={`rounded-t-[40px] rounded-b-xl border-4 border-amber-700 bg-gradient-to-b from-amber-500 to-amber-700 text-white font-bold px-2 ${p.largeButtons ? 'min-h-[130px] text-lg' : 'min-h-[110px]'}`}>
                🚪<br />{txt(p, d.label)}
              </motion.button>
            ))}
          </div>
          <p className="text-xs text-ink-3 mt-3 text-center">Дұрыс есікті таңдасаң, лабиринтте алға жүресің.</p>
        </div>
      )}
    </div>
  );
}

// 3. Қазынаны тап
function Treasure({ p, report, finish }: GameApi) {
  const items = TRUE_FALSE.slice(0, p.oneAtATime ? 4 : 6);
  const spots = [[90, 80], [230, 60], [380, 110], [500, 70], [150, 190], [420, 200]];
  const [found, setFound] = useState<number[]>([]);
  const [cur, setCur] = useState<number | null>(null);
  const answer = (v: boolean) => {
    if (cur === null) return;
    const ok = items[cur].a === v;
    report(`spot${cur}`, ok);
    if (ok) { const n = [...found, cur]; setFound(n); setCur(null); if (n.length === items.length) setTimeout(finish, 1200); }
  };
  return (
    <div>
      <svg viewBox="0 0 600 260" className="w-full rounded-2xl bg-[#FEF3C7] border-4 border-gold-100">
        <path d="M20 230 Q150 150 260 200 T 580 120" stroke="#93C5FD" strokeWidth="18" fill="none" opacity=".7" />
        <text x="520" y="230" fontSize="34">🌴</text><text x="30" y="50" fontSize="30">⛰️</text>
        {items.map((_, i) => {
          const [x, y] = spots[i];
          const f = found.includes(i);
          return (
            <g key={i} role="button" tabIndex={0} aria-label={`Белгі ${i + 1}`} onClick={() => !f && setCur(i)} onKeyDown={(e) => e.key === 'Enter' && !f && setCur(i)} style={{ cursor: 'pointer' }}>
              <circle cx={x} cy={y} r={p.largeButtons ? 30 : 24} fill={cur === i ? '#2563EB' : f ? '#16A085' : '#fff'} stroke="#B45309" strokeWidth="3" />
              <text x={x} y={y + 9} textAnchor="middle" fontSize="24">{f ? '🪙' : '❌'}</text>
            </g>
          );
        })}
        {found.length === items.length && <motion.text initial={{ scale: 0 }} animate={{ scale: 1 }} x="300" y="150" textAnchor="middle" fontSize="70">💰</motion.text>}
      </svg>
      {cur !== null ? (
        <div className="mt-4 rounded-2xl bg-page p-4">
          <p className="font-bold text-ink text-lg mb-3">«{txt(p, items[cur].s)}» Бұл шын ба?</p>
          <div className="grid grid-cols-2 gap-3">
            <Choice big onClick={() => answer(true)}>✅ Шын</Choice>
            <Choice big onClick={() => answer(false)}>❌ Жалған</Choice>
          </div>
        </div>
      ) : <p className="text-center text-ink-3 mt-3">Картадағы белгіні таңда. Барлық тиынды жинасаң — қазына ашылады!</p>}
    </div>
  );
}

// 4. Оқиға детективі
function Detective({ p, report, finish }: GameApi) {
  const clues = DETECTIVE_CLUES;
  const [i, setI] = useState(0);
  const [marks, setMarks] = useState<Record<number, boolean>>({});
  const decide = (v: boolean) => {
    const ok = clues[i].inStory === v;
    report(`clue${i}`, ok);
    if (ok) { setMarks({ ...marks, [i]: v }); if (i + 1 >= clues.length) setTimeout(finish, 700); else setTimeout(() => setI(i + 1), 500); }
  };
  return (
    <div className="grid md:grid-cols-[1fr_220px] gap-4">
      <div className="rounded-2xl bg-slate-900 text-white p-5 relative overflow-hidden">
        <Search className="absolute -right-4 -bottom-4 text-white/10" size={140} />
        <div className="text-xs uppercase tracking-widest text-amber-300 font-bold mb-2">Дәлел №{i + 1}</div>
        <motion.p key={i} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="text-xl md:text-2xl font-bold">🔍 {txt(p, clues[i].text)}</motion.p>
        <p className="text-sm text-ink-4 mt-3">Бұл әңгімеде болды ма?</p>
        <div className="grid grid-cols-2 gap-3 mt-4">
          <Choice big onClick={() => decide(true)} className="!bg-success !border-success text-white">Болды</Choice>
          <Choice big onClick={() => decide(false)} className="!bg-danger !border-danger text-white">Болмады</Choice>
        </div>
      </div>
      <div className="rounded-2xl bg-gold-50 p-3">
        <div className="text-sm font-bold text-gold-600 mb-2">📁 Іс папкасы</div>
        <ul className="space-y-1.5 text-xs">
          {clues.map((c, k) => <li key={k} className={`rounded-lg px-2 py-1.5 ${marks[k] === undefined ? 'bg-white/60 text-ink-4' : marks[k] ? 'bg-success-50 text-success' : 'bg-danger-50 text-danger line-through'}`}>{marks[k] === undefined ? '???' : c.text}</li>)}
        </ul>
      </div>
    </div>
  );
}

// 5. Кім тапқыр?
function WhoSaid({ p, report, finish }: GameApi) {
  const [i, setI] = useState(0);
  const [streak, setStreak] = useState(0);
  const item = WHO_SAID[i];
  const pick = (who: string) => {
    const ok = who === item.who;
    report(`who${i}`, ok);
    setStreak(ok ? streak + 1 : 0);
    if (ok) { if (i + 1 >= WHO_SAID.length) setTimeout(finish, 700); else setTimeout(() => setI(i + 1), 600); }
  };
  return (
    <div className="text-center">
      <div className="flex justify-center gap-1 mb-4">{Array.from({ length: WHO_SAID.length }).map((_, k) => <span key={k} className={`w-8 h-2 rounded-full ${k < i ? 'bg-success' : k === i ? 'bg-brand' : 'bg-line'}`} />)}</div>
      <motion.div key={i} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="relative inline-block max-w-lg rounded-3xl bg-brand-50 border-2 border-brand-100 px-6 py-5 text-xl font-bold text-ink mb-6">
        💬 «{txt(p, item.text)}»
        {p.audio && <button onClick={() => speak(item.text)} aria-label="Тыңдау" className="ml-2 align-middle p-1.5 rounded-lg bg-white text-brand"><Volume2 size={16} /></button>}
      </motion.div>
      <p className="text-ink-3 mb-3">Бұл сөзді кім айтты?</p>
      <div className="grid grid-cols-2 gap-4 max-w-md mx-auto">
        {CHARACTERS.slice(0, 2).map((c) => (
          <Choice key={c.id} big onClick={() => pick(c.id)} className="py-4"><span className="block text-6xl">{c.icon}</span>{c.name}</Choice>
        ))}
      </div>
      {streak >= 2 && <p className="mt-4 font-bold text-gold-600">🔥 Қатарынан {streak} дұрыс жауап!</p>}
      <p className="text-[11px] text-ink-4 mt-4">Сөйлемдер әңгімеден бейімделген, автордың дәйексөзі емес.</p>
    </div>
  );
}

// 6. Суреттер сөйлейді
function PicturesTalk({ p, report, finish }: GameApi) {
  const evs = EVENTS.slice(0, p.oneAtATime ? 4 : 6);
  const [i, setI] = useState(0);
  const e = evs[i];
  const opts = useMemo(() => shuffle([e, ...shuffle(EVENTS.filter((x) => x.id !== e.id), i).slice(0, p.yesNo ? 1 : 2)], i + 3), [i]); // eslint-disable-line
  const pick = (id: string) => {
    const ok = id === e.id;
    report(`pic${i}`, ok);
    if (ok) { if (i + 1 >= evs.length) setTimeout(finish, 600); else setTimeout(() => setI(i + 1), 600); }
  };
  return (
    <div className="grid md:grid-cols-2 gap-5 items-center">
      <motion.div key={i} initial={{ rotate: -6, scale: 0.8, opacity: 0 }} animate={{ rotate: 0, scale: 1, opacity: 1 }} className="aspect-square max-w-xs mx-auto w-full rounded-[2rem] bg-gradient-to-br from-sky-100 to-brand-50 border-8 border-white shadow-lift grid place-items-center">
        <span style={{ fontSize: p.bigPictures ? 150 : 120 }}>{e.icon}</span>
      </motion.div>
      <div>
        <p className="font-bold text-ink text-lg mb-3">Сурет не туралы «айтып» тұр?</p>
        <div className="grid gap-2">{opts.map((o) => <Choice key={o.id} big={p.largeButtons} onClick={() => pick(o.id)} className="text-left">{txt(p, o.text)}</Choice>)}</div>
        <p className="text-xs text-ink-4 mt-3">{i + 1} / {evs.length}</p>
      </div>
    </div>
  );
}

// 7. Уақыт саяхаты — сүйреусіз, тек басу арқылы реттеу
function TimeTravel({ p, report, finish }: GameApi) {
  const evs = p.oneAtATime || p.shortScenes ? EVENTS.filter((_, i) => [0, 1, 3, 4, 5].includes(i)) : EVENTS;
  const pool = useMemo(() => shuffle(evs, 11), []); // eslint-disable-line
  const [placed, setPlaced] = useState<string[]>([]);
  const [shake, setShake] = useState<string | null>(null);
  const tap = (id: string) => {
    const expected = evs[placed.length].id;
    const ok = id === expected;
    report(`step${placed.length}`, ok);
    if (ok) { const n = [...placed, id]; setPlaced(n); if (n.length === evs.length) setTimeout(finish, 800); }
    else { setShake(id); setTimeout(() => setShake(null), 500); }
  };
  return (
    <div>
      <div className="relative mb-5">
        <div className="absolute top-7 left-4 right-4 h-1.5 bg-gradient-to-r from-brand via-violet-400 to-accent rounded-full" />
        <div className="relative flex justify-between">
          {evs.map((_, k) => (
            <div key={k} className={`w-14 h-14 rounded-2xl grid place-items-center text-2xl border-4 ${placed[k] ? 'bg-white border-brand' : 'bg-line-soft border-white'}`}>
              {placed[k] ? EVENTS.find((e) => e.id === placed[k])!.icon : <span className="text-sm font-bold text-ink-4">{k + 1}</span>}
            </div>
          ))}
        </div>
      </div>
      <p className="font-bold text-ink mb-3">⏳ {placed.length + 1}-оқиға қайсысы? Келесі болған оқиғаны бас.</p>
      <div className="grid sm:grid-cols-2 gap-2">
        {pool.filter((e) => !placed.includes(e.id)).map((e) => (
          <Choice key={e.id} big={p.largeButtons} state={shake === e.id ? 'bad' : null} onClick={() => tap(e.id)} className="text-left flex items-center gap-3"><span className="text-2xl">{e.icon}</span>{txt(p, e.text)}</Choice>
        ))}
      </div>
    </div>
  );
}

// 8. Құпия есік
function SecretDoor({ p, report, finish }: GameApi) {
  const qs = [QUESTIONS[0], QUESTIONS[2], QUESTIONS[3]];
  const [i, setI] = useState(0);
  const [digits, setDigits] = useState<number[]>([]);
  const opened = digits.length === qs.length;
  const aq = qs[i] ? adaptQ(qs[i], p) : null;
  return (
    <div className="grid md:grid-cols-[220px_1fr] gap-5 items-center">
      <div className="mx-auto">
        <div className="relative w-44 h-64 rounded-t-[90px] bg-gradient-to-b from-violet-700 to-indigo-900 border-8 border-amber-400 overflow-hidden shadow-lift" style={{ perspective: 600 }}>
          <motion.div className="absolute inset-0 bg-gradient-to-b from-violet-500 to-indigo-700 rounded-t-[80px] origin-left grid place-items-center" animate={{ rotateY: opened ? -75 : 0 }} transition={{ duration: 1.2 }}>
            {opened ? <Unlock className="text-amber-300" size={40} /> : <Lock className="text-amber-300" size={40} />}
          </motion.div>
          {opened && <div className="absolute inset-0 grid place-items-center text-5xl -z-0">🌟</div>}
        </div>
        <div className="flex justify-center gap-2 mt-3">{qs.map((_, k) => <span key={k} className="w-11 h-12 rounded-xl bg-navy text-accent text-2xl font-bold grid place-items-center">{digits[k] ?? '?'}</span>)}</div>
      </div>
      <div>
        {aq && !opened ? (
          <>
            <p className="text-sm text-ink-3 mb-2">Әр дұрыс жауап құлыптың бір санын ашады.</p>
            <QuestionBlock key={i} q={aq} p={p} onAnswer={(ok) => {
              report(`door${i}`, ok);
              if (ok) { const d = [...digits, (aq.options.indexOf(aq.answer) + 1) * (i + 1)]; setDigits(d); if (d.length === qs.length) setTimeout(finish, 1500); else setTimeout(() => setI(i + 1), 500); }
            }} />
          </>
        ) : <p className="text-xl font-bold text-success text-center">Есік ашылды! Құпия код: {digits.join('')}</p>}
      </div>
    </div>
  );
}

// 9. Кейіпкерді құтқар — көпір салу
function SaveHero({ p, report, finish }: GameApi) {
  const items = TRUE_FALSE.slice(0, 5);
  const [planks, setPlanks] = useState(0);
  const cur = items[planks];
  const answer = (v: boolean) => {
    const ok = cur.a === v;
    report(`plank${planks}`, ok);
    if (ok) { const n = planks + 1; setPlanks(n); if (n === items.length) setTimeout(finish, 1600); }
  };
  return (
    <div>
      <svg viewBox="0 0 600 200" className="w-full rounded-2xl">
        <rect width="600" height="200" fill="#E0F2FE" />
        <rect x="0" y="110" width="120" height="90" fill="#86EFAC" /><rect x="480" y="110" width="120" height="90" fill="#86EFAC" />
        <motion.path d="M120 160 Q300 190 480 160 V200 H120z" fill="#3B82F6" animate={{ d: ['M120 160 Q300 190 480 160 V200 H120z', 'M120 165 Q300 175 480 165 V200 H120z'] }} transition={{ duration: 2, repeat: Infinity, repeatType: 'reverse' }} />
        {items.map((_, k) => <motion.rect key={k} x={124 + k * 71} y={108} width={68} height={12} rx={3} fill="#92400E" initial={{ y: -60, opacity: 0 }} animate={k < planks ? { y: 108, opacity: 1 } : { y: -60, opacity: 0 }} />)}
        <motion.text fontSize="44" y={105} animate={{ x: planks === items.length ? 520 : 50 }} transition={{ duration: 1.4 }}>👦</motion.text>
        <text x="530" y="105" fontSize="40">👨</text>
      </svg>
      {cur ? (
        <div className="mt-4 rounded-2xl bg-page p-4">
          <p className="text-sm text-ink-3">Баланы әкесіне жеткіз! Әр дұрыс жауап — бір тақтай.</p>
          <p className="font-bold text-ink text-lg my-3">«{txt(p, cur.s)}»</p>
          <div className="grid grid-cols-2 gap-3"><Choice big onClick={() => answer(true)}>👍 Иә, солай</Choice><Choice big onClick={() => answer(false)}>👎 Жоқ, олай емес</Choice></div>
        </div>
      ) : <p className="text-center font-bold text-success mt-4">Көпір дайын! Бала әкесіне жетті!</p>}
    </div>
  );
}

// 10. Артық затты тап
function OddOne({ p, report, finish }: GameApi) {
  const sets = ODD_ONE_OUT.slice(0, p.oneAtATime ? 3 : 4);
  const [i, setI] = useState(0);
  const [why, setWhy] = useState<string | null>(null);
  const [bad, setBad] = useState<string | null>(null);
  const s = sets[i];
  const pick = (w: string) => {
    if (why) return;
    const ok = w === s.odd;
    report(`odd${i}`, ok);
    if (ok) { setWhy(s.why); setTimeout(() => { setWhy(null); if (i + 1 >= sets.length) finish(); else setI(i + 1); }, 1800); }
    else { setBad(w); setTimeout(() => setBad(null), 500); }
  };
  return (
    <div className="text-center">
      <p className="font-bold text-ink text-lg mb-4">Қайсысы артық? ({i + 1}/{sets.length})</p>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 max-w-2xl mx-auto">
        {s.items.map(([icon, w]) => (
          <Choice key={w} big state={why && w === s.odd ? 'ok' : bad === w ? 'bad' : null} onClick={() => pick(w)} className="py-4">
            <span className={`block ${p.bigPictures ? 'text-6xl' : 'text-5xl'}`}>{icon}</span>{txt(p, w)}
          </Choice>
        ))}
      </div>
      <AnimatePresence>{why && <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-4 inline-block rounded-xl bg-success-50 text-success px-4 py-2 font-semibold">💡 {why}</motion.p>}</AnimatePresence>
    </div>
  );
}

// 11. Сәйкестендіру әлемі — басу арқылы жұптау
function MatchWorld({ p, report, finish }: GameApi) {
  const left = CHARACTERS;
  const right = useMemo(() => shuffle(CHARACTERS.map((c) => ({ id: c.id, text: c.action })), 5), []);
  const [sel, setSel] = useState<string | null>(null);
  const [pairs, setPairs] = useState<string[]>([]);
  const [bad, setBad] = useState<string | null>(null);
  const pick = (rid: string) => {
    if (!sel) return;
    const ok = rid === sel;
    report(`match${sel}`, ok);
    if (ok) { const n = [...pairs, sel]; setPairs(n); setSel(null); if (n.length === left.length) setTimeout(finish, 800); }
    else { setBad(rid); setTimeout(() => setBad(null), 500); }
  };
  return (
    <div>
      <p className="text-ink-3 mb-4 text-center">1) Кейіпкерді бас. 2) Оның әрекетін бас.</p>
      <div className="grid grid-cols-2 gap-4 md:gap-10">
        <div className="space-y-3">
          {left.map((c) => (
            <button key={c.id} disabled={pairs.includes(c.id)} onClick={() => setSel(c.id)} aria-pressed={sel === c.id}
              className={`w-full flex items-center gap-3 rounded-2xl border-2 p-3 font-bold transition ${pairs.includes(c.id) ? 'bg-success-50 border-success opacity-70' : sel === c.id ? 'border-brand bg-brand-50 scale-[1.03]' : 'border-line bg-white'} ${p.largeButtons ? 'min-h-[80px] text-lg' : ''}`}>
              <span className="text-4xl">{c.icon}</span>{c.name}
            </button>
          ))}
        </div>
        <div className="space-y-3">
          {right.map((r) => (
            <Choice key={r.id} big={p.largeButtons} state={pairs.includes(r.id) ? 'ok' : bad === r.id ? 'bad' : null} onClick={() => !pairs.includes(r.id) && pick(r.id)} className="w-full text-left py-3">
              {txt(p, r.text)}
            </Choice>
          ))}
        </div>
      </div>
    </div>
  );
}

// 12. Жасырын сөз
function HiddenWord({ p, report, finish }: GameApi) {
  const words = HIDDEN_WORDS.slice(0, p.oneAtATime ? 3 : 4);
  const [i, setI] = useState(0);
  const w = words[i];
  const letters = useMemo(() => shuffle([...w.word, ...(p.simpleText || p.readyAnswers ? [] : ['Б', 'Е'])], i + 2), [i]); // eslint-disable-line
  const [used, setUsed] = useState<number[]>([]);
  const [wrong, setWrong] = useState(false);
  const built = used.map((k) => letters[k]).join('');
  const choose = p.yesNo || p.readyAnswers; // коммуникациялық қолдау: дайын сөзден таңдау
  const opts = useMemo(() => shuffle([w.word, ...HIDDEN_WORDS.filter((x) => x.word !== w.word).slice(0, 2).map((x) => x.word)], i), [i]); // eslint-disable-line
  const next = () => { setUsed([]); if (i + 1 >= words.length) finish(); else setI(i + 1); };
  const tapLetter = (k: number) => {
    const n = [...used, k];
    const b = n.map((x) => letters[x]).join('');
    if (!w.word.startsWith(b)) { report(`word${i}`, false); setWrong(true); setTimeout(() => { setWrong(false); setUsed([]); }, 600); return; }
    setUsed(n);
    if (b === w.word) { report(`word${i}`, true); setTimeout(next, 900); }
  };
  return (
    <div className="text-center">
      <div className={`inline-block rounded-3xl bg-brand-50 px-6 py-4 mb-4`}>
        <div className={p.bigPictures ? 'text-7xl' : 'text-6xl'}>{w.icon}</div>
        <p className="text-ink-2 mt-1">Жұмбақ: {w.hint}</p>
      </div>
      {choose ? (
        <div className="grid grid-cols-3 gap-3 max-w-lg mx-auto">
          {opts.map((o) => <Choice key={o} big onClick={() => { const ok = o === w.word; report(`word${i}`, ok); if (ok) setTimeout(next, 700); }}>{o}</Choice>)}
        </div>
      ) : (
        <>
          <motion.div animate={wrong ? { x: [0, -10, 10, -6, 0] } : {}} className="flex justify-center gap-2 mb-5">
            {[...w.word].map((_, k) => <span key={k} className={`w-12 h-14 md:w-14 md:h-16 rounded-xl border-b-4 grid place-items-center text-2xl font-bold ${built[k] ? 'bg-white border-brand text-ink' : 'bg-line-soft border-slate-300'}`}>{built[k] || ''}</span>)}
          </motion.div>
          <div className="flex flex-wrap justify-center gap-2">
            {letters.map((l, k) => (
              <motion.button key={k} whileTap={{ scale: 0.9 }} disabled={used.includes(k)} onClick={() => tapLetter(k)}
                className={`rounded-xl font-bold text-xl bg-gradient-to-b from-accent to-amber-400 text-ink shadow disabled:opacity-20 ${p.largeButtons ? 'w-16 h-16' : 'w-12 h-12'}`}>{l}</motion.button>
            ))}
          </div>
          <Button variant="ghost" size="sm" className="mt-4" onClick={() => setUsed([])}>Тазалау</Button>
        </>
      )}
    </div>
  );
}

export const GAMES: GameMeta[] = [
  { id: 'magic-chest', title: 'Сиқырлы сандық', emoji: '🧰', color: '#D97706', mechanic: 'Сандық ашу: сұрақ → сыйлық', instructions: 'Сандықты таңда да, ішіндегі сұраққа жауап бер. Дұрыс жауап берсең, сандық ашылып, сыйлық шығады!', Component: MagicChest },
  { id: 'maze', title: 'Білім лабиринті', emoji: '🌀', color: '#7C3AED', mechanic: 'Дұрыс есікпен алға жылжу', instructions: 'Әр қиылыста бірнеше есік бар. Сұраққа сай дұрыс есікті таңдап, мәреге жет!', Component: Maze },
  { id: 'treasure', title: 'Қазынаны тап', emoji: '🗺️', color: '#B45309', mechanic: 'Картадағы шын/жалған белгілер', instructions: 'Картадағы белгілерді аш. Әр белгіде бір сөйлем бар: ол әңгімеде шын ба, жалған ба? Барлық тиынды жинап, қазынаны тап!', Component: Treasure },
  { id: 'detective', title: 'Оқиға детективі', emoji: '🕵️', color: '#0F172A', mechanic: 'Дәлелдерді іріктеу', instructions: 'Сен — детективсің! Әр дәлелді тексер: бұл әңгімеде болды ма, болмады ма?', Component: Detective },
  { id: 'who-said', title: 'Кім тапқыр?', emoji: '🧠', color: '#2563EB', mechanic: 'Сөзді кейіпкермен байланыстыру', instructions: 'Сөйлемді оқы немесе тыңда. Оны кім айтты — әкесі ме, баласы ма?', Component: WhoSaid },
  { id: 'pictures-talk', title: 'Суреттер сөйлейді', emoji: '🖼️', color: '#0891B2', mechanic: 'Суретке сай сөйлемді табу', instructions: 'Суретке мұқият қара. Ол әңгіменің қай сәтін көрсетіп тұр? Дұрыс сөйлемді таңда.', Component: PicturesTalk },
  { id: 'time-travel', title: 'Уақыт саяхаты', emoji: '⏳', color: '#DB2777', mechanic: 'Оқиғаларды ретімен қою (сүйреусіз)', instructions: 'Оқиғалар шашылып кетті! Алдымен не болғанын, сосын не болғанын басу арқылы ретімен қой.', Component: TimeTravel },
  { id: 'secret-door', title: 'Құпия есік', emoji: '🚪', color: '#4F46E5', mechanic: 'Құлыптың кодын жинау', instructions: 'Құпия есік құлыпталған. Әр дұрыс жауап кодтың бір санын ашады. Барлық санды жинап, есікті аш!', Component: SecretDoor },
  { id: 'save-hero', title: 'Кейіпкерді құтқар', emoji: '🌉', color: '#16A085', mechanic: 'Көпір салу: әр жауап — тақтай', instructions: 'Бала өзеннің арғы бетінде қалды. Сөйлемдердің дұрыс-бұрысын анықтап, көпір сал да, оны әкесіне жеткіз!', Component: SaveHero },
  { id: 'odd-one', title: 'Артық затты тап', emoji: '🔎', color: '#EA580C', mechanic: 'Топтан тыс затты анықтау', instructions: 'Төрт заттың біреуі артық. Қайсысы басқаларына ұқсамайды? Тауып, бас!', Component: OddOne },
  { id: 'match-world', title: 'Сәйкестендіру әлемі', emoji: '🧩', color: '#65A30D', mechanic: 'Кейіпкер ↔ әрекет жұптары', instructions: 'Алдымен кейіпкерді, сосын оның әңгімеде не істегенін бас. Барлық жұпты тап!', Component: MatchWorld },
  { id: 'hidden-word', title: 'Жасырын сөз', emoji: '🔤', color: '#9333EA', mechanic: 'Әріптерден сөз құрау', instructions: 'Жұмбақты оқы да, әріптерді ретімен басып, жасырын сөзді құра!', Component: HiddenWord },
];
