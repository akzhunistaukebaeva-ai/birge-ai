import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, RefreshCw, Pencil, Volume2, ArrowUp, ArrowDown, ChevronDown, Sparkles } from 'lucide-react';
import { NeedArt } from './Illustrations';
import { artUrl } from './Art';
import { NEED_CATEGORIES, presentationFor, describePresentation } from '@shared/needs.js';
import { PRAISE, RETRY } from '@shared/story.js';
import { MaterialContent, Task } from '../lib/api';
import { RichText, Button, Textarea, Badge } from './ui';
import { speak } from '../lib/speech';
import { sound } from '../lib/sound';

export function Avatar({ s, size = 44 }: { s: { avatar?: string; full_name: string }; size?: number }) {
  if (s.avatar?.startsWith('img:')) return <img src={artUrl(s.avatar.slice(4))} alt="" className="shrink-0 rounded-2xl object-cover bg-brand-50" style={{ width: size, height: size }} onError={(e) => ((e.target as HTMLImageElement).style.visibility = 'hidden')} />;
  const emoji = s.avatar && /\p{Extended_Pictographic}/u.test(s.avatar);
  return (
    <div className="shrink-0 grid place-items-center rounded-2xl bg-gradient-to-br from-brand-50 to-blue-100 text-ink font-bold" style={{ width: size, height: size, fontSize: emoji ? size * 0.5 : size * 0.4 }}>
      {emoji ? s.avatar : s.full_name?.[0]}
    </div>
  );
}

export function NeedsSelector({ needs, supports, onChange, compact }: { needs: string[]; supports: string[]; onChange: (needs: string[], supports: string[]) => void; compact?: boolean }) {
  const [open, setOpen] = useState<string | null>(needs[0] || null);
  const toggleCat = (id: string) => {
    if (needs.includes(id)) {
      const cat = NEED_CATEGORIES.find((c) => c.id === id)!;
      onChange(needs.filter((n) => n !== id), supports.filter((s) => !cat.options.some((o) => o.id === s)));
      if (open === id) setOpen(null);
    } else {
      const cat = NEED_CATEGORIES.find((c) => c.id === id)!;
      // Санат таңдалғанда алғашқы екі тәсіл әдепкі бойынша қосылады — мұғалім өзгерте алады
      onChange([...needs, id], [...supports, ...cat.options.slice(0, 2).map((o) => o.id).filter((o) => !supports.includes(o))]);
      setOpen(id);
    }
  };
  const toggleOpt = (cat: string, id: string) => {
    const ns = supports.includes(id) ? supports.filter((s) => s !== id) : [...supports, id];
    onChange(needs.includes(cat) ? needs : [...needs, cat], ns);
  };
  const p = presentationFor(supports, needs);
  const effects = describePresentation(p);
  const openCat = NEED_CATEGORIES.find((c) => c.id === open && needs.includes(c.id));
  return (
    <div>
      <div className={`grid gap-2.5 ${compact ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4'}`}>
        {NEED_CATEGORIES.map((c: any) => {
          const on = needs.includes(c.id);
          const count = c.options.filter((o: any) => supports.includes(o.id)).length;
          return (
            <motion.button key={c.id} type="button" onClick={() => toggleCat(c.id)} aria-pressed={on} whileTap={{ scale: 0.98 }}
              className={`group relative text-left rounded-2xl p-3 border-2 transition-all ${on ? 'shadow-card' : 'bg-white border-line hover:border-brand-200 hover:shadow-card'}`}
              style={on ? { borderColor: c.color, background: `${c.color}0D` } : {}}>
              <div className="flex items-start gap-3">
                <NeedArt id={c.id} color={c.color} size={compact ? 40 : 46} muted={!on} />
                <div className="min-w-0 flex-1 pr-5">
                  <div className="text-[13.5px] font-semibold text-ink leading-tight">{c.title}</div>
                  <div className="text-2xs text-ink-3 mt-1 leading-snug">{on && count ? `${count} тәсіл таңдалды` : c.desc}</div>
                </div>
              </div>
              <span className={`absolute top-2.5 right-2.5 grid place-items-center w-5 h-5 rounded-full border-2 transition ${on ? 'text-white' : 'border-line bg-white'}`} style={on ? { background: c.color, borderColor: c.color } : {}}>{on && <Check size={12} strokeWidth={3} />}</span>
              {on && <span onClick={(e) => { e.stopPropagation(); setOpen(open === c.id ? null : c.id); }} role="button" tabIndex={0} aria-label="Тәсілдерді баптау" className="absolute bottom-2 right-2 grid place-items-center w-6 h-6 rounded-md hover:bg-white" style={{ color: c.color }}><ChevronDown size={15} className={`transition ${open === c.id ? 'rotate-180' : ''}`} /></span>}
            </motion.button>
          );
        })}
      </div>
      <AnimatePresence initial={false}>
        {openCat && (
          <motion.div key={openCat.id} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="mt-3 rounded-2xl border bg-white p-4" style={{ borderColor: `${openCat.color}40` }}>
              <div className="flex items-center gap-2 mb-3"><NeedArt id={openCat.id} color={openCat.color} size={28} /><span className="text-sm font-semibold text-ink">{openCat.title}: қолдау тәсілдері</span></div>
              <div className="grid sm:grid-cols-2 gap-1.5">
                {openCat.options.map((o: any) => {
                  const on = supports.includes(o.id);
                  return (
                    <button key={o.id} type="button" role="checkbox" aria-checked={on} onClick={() => toggleOpt(openCat.id, o.id)}
                      className={`flex items-center gap-2.5 h-10 px-3 rounded-xl text-[13px] font-medium border transition text-left ${on ? 'bg-white text-ink' : 'bg-page border-transparent text-ink-2 hover:border-line'}`} style={on ? { borderColor: openCat.color } : {}}>
                      <span className={`grid place-items-center w-[18px] h-[18px] rounded-md border-2 shrink-0 ${on ? 'text-white' : 'border-ink-4/50'}`} style={on ? { background: openCat.color, borderColor: openCat.color } : {}}>{on && <Check size={11} strokeWidth={3} />}</span>
                      {o.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="mt-3 rounded-2xl bg-gradient-to-r from-brand-25 to-lavender-50 border border-brand-100 p-3.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-brand-700 mb-2"><Sparkles size={14} /> Материал мен ойындарға бірден әсер ететін бейімдеулер</div>
        <div className="flex flex-wrap gap-1.5">
          {effects.length ? effects.map((d: string) => <span key={d} className="text-2xs font-semibold px-2 py-1 rounded-md bg-white text-ink-2 border border-line">{d}</span>) : <span className="text-xs text-ink-3">Әзірге қолдау түрі таңдалмаған — жалпы формат қолданылады.</span>}
        </div>
      </div>
      <p className="mt-2 text-2xs text-ink-4">Бұл — медициналық диагноз емес, педагогикалық қолдау тәсілдері. Бір оқушыға бірнеше бағыт таңдауға болады.</p>
    </div>
  );
}

const SECTION_TITLES: Record<string, string> = {
  adaptedText: 'Бейімделген мәтін', simplified: 'Жеңілдетілген түсіндірме', shortVersion: 'Қысқа нұсқа', syllables: 'Буынға бөлінген нұсқа',
  vocabulary: 'Маңызды сөздер', visualSuggestions: 'Көрнекі оқу ұсыныстары', questions: 'Түсінуге арналған сұрақтар',
  assignments: 'Өзіндік тапсырмалар', activities: 'Интерактивті әрекеттер', teacherGuidance: 'Мұғалімге нұсқау',
};
export const SECTION_ORDER = Object.keys(SECTION_TITLES);

export function MaterialView({ content, presentation, editable, onEdit, onRegenerate, regenerating }: {
  content: MaterialContent; presentation?: any; editable?: boolean; onEdit?: (key: string, value: any) => void; onRegenerate?: (key: string) => void; regenerating?: string | null;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const p = presentation || {};
  const style = { fontSize: `${(p.fontScale || 1) * 100}%` };
  const contrast = p.highContrast ? 'bg-white text-black [&_mark]:bg-yellow-300' : '';
  const toText = (v: any) => (Array.isArray(v) ? v.map((x) => (typeof x === 'string' ? x : x.word ? `${x.word} — ${x.meaning}` : JSON.stringify(x))).join('\n') : String(v ?? ''));
  const fromText = (key: string, t: string) => {
    if (['adaptedText', 'simplified', 'shortVersion', 'syllables'].includes(key)) return t;
    if (key === 'vocabulary') return t.split('\n').filter(Boolean).map((l) => { const [w, ...m] = l.split('—'); return { word: w.trim(), meaning: m.join('—').trim() }; });
    if (key === 'questions') return t.split('\n').filter(Boolean).map((q) => ({ type: 'open', q }));
    return t.split('\n').map((x) => x.trim()).filter(Boolean);
  };
  return (
    <div className="space-y-4" style={style}>
      {SECTION_ORDER.filter((k) => (content as any)[k] !== undefined && !((Array.isArray((content as any)[k]) && !(content as any)[k].length))).map((key) => {
        const v = (content as any)[key];
        return (
          <motion.section key={key} layout className={`rounded-2xl border p-4 md:p-5 ${p.highContrast ? 'border-black border-2' : 'border-line bg-white'} ${contrast}`}>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className={`font-bold ${p.highContrast ? 'text-black' : 'text-ink'}`}>{SECTION_TITLES[key]}</h3>
              <div className="flex gap-1 print:hidden">
                {typeof v === 'string' && <button onClick={() => speak(v)} title="Дауыстап оқу" aria-label="Дауыстап оқу" className="p-2 rounded-lg hover:bg-brand-25 text-brand"><Volume2 size={16} /></button>}
                {editable && <button onClick={() => { setEditing(key); setDraft(toText(v)); }} title="Өңдеу" aria-label="Өңдеу" className="p-2 rounded-lg hover:bg-brand-25 text-ink-3"><Pencil size={16} /></button>}
                {onRegenerate && <button onClick={() => onRegenerate(key)} disabled={!!regenerating} title="Қайта генерациялау" aria-label="Бөлімді қайта генерациялау" className="p-2 rounded-lg hover:bg-brand-25 text-ink-3 disabled:opacity-40"><RefreshCw size={16} className={regenerating === key ? 'animate-spin' : ''} /></button>}
              </div>
            </div>
            {editing === key ? (
              <div>
                <Textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={8} />
                <div className="flex gap-2 mt-2 justify-end">
                  <Button size="sm" variant="secondary" onClick={() => setEditing(null)}>Болдырмау</Button>
                  <Button size="sm" onClick={() => { onEdit?.(key, fromText(key, draft)); setEditing(null); }}>Сақтау</Button>
                </div>
              </div>
            ) : key === 'vocabulary' ? (
              <div className="grid sm:grid-cols-2 gap-2">{v.map((w: any, i: number) => <div key={i} className="rounded-xl bg-brand-50/60 p-3"><b className="text-brand">{w.word}</b> — <span className="opacity-80">{w.meaning}</span></div>)}</div>
            ) : key === 'questions' ? (
              <ol className="space-y-3">{v.map((q: any, i: number) => (
                <li key={i} className="rounded-xl bg-page p-3">
                  <div className="font-semibold">{i + 1}. {q.q}</div>
                  {q.options?.length > 0 && <div className="flex flex-wrap gap-2 mt-2">{q.options.map((o: string, j: number) => (
                    <span key={j} className={`px-3 py-1 rounded-lg border text-sm ${o === q.answer ? 'border-success text-success bg-success-50 font-semibold' : 'border-line bg-white'}`}>{q.pics?.[j] ? `${q.pics[j]} ` : ''}{o}</span>
                  ))}</div>}
                </li>
              ))}</ol>
            ) : Array.isArray(v) ? (
              <ul className="space-y-1.5">{v.map((x: string, i: number) => <li key={i} className="flex gap-2"><span className="text-brand mt-1">•</span><span>{x}</span></li>)}</ul>
            ) : (
              <RichText text={v} className={`leading-relaxed ${key === 'syllables' ? 'tracking-wide' : ''}`} />
            )}
          </motion.section>
        );
      })}
    </div>
  );
}

export const EMOTIONS = [
  { id: 'happy', label: 'Қуаныштымын', icon: '😊', color: '#FDE68A' },
  { id: 'calm', label: 'Тынышпын', icon: '😌', color: '#BBF7D0' },
  { id: 'confused', label: 'Түсінбедім', icon: '😕', color: '#E9D5FF' },
  { id: 'tired', label: 'Шаршадым', icon: '😴', color: '#E2E8F0' },
  { id: 'excited', label: 'Ынталымын', icon: '🤩', color: '#FECACA' },
];

export function EmotionPicker({ value, onChange, big }: { value?: string; onChange: (v: string) => void; big?: boolean }) {
  return (
    <div className="grid grid-cols-5 gap-2 md:gap-3" role="radiogroup" aria-label="Көңіл-күй">
      {EMOTIONS.map((e) => (
        <motion.button key={e.id} type="button" role="radio" aria-checked={value === e.id} whileHover={{ y: -4 }} whileTap={{ scale: 0.94 }} onClick={() => onChange(e.id)}
          className={`rounded-2xl p-2 md:p-3 border-2 text-center transition ${value === e.id ? 'border-navy shadow-lift' : 'border-transparent'}`} style={{ background: e.color }}>
          <div className={big ? 'text-4xl md:text-5xl' : 'text-3xl'}>{e.icon}</div>
          <div className="text-[11px] md:text-xs font-semibold text-ink mt-1">{e.label}</div>
        </motion.button>
      ))}
    </div>
  );
}

/** Оқушы өзіндік жұмысты орындайды. Нәтиже: {correct, total, answers} */
export function AssignmentRunner({ tasks, presentation, onComplete }: { tasks: Task[]; presentation?: any; onComplete: (r: { correct: number; total: number; answers: Record<string, any> }) => void }) {
  const p = presentation || {};
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [checked, setChecked] = useState<Record<string, boolean | null>>({});
  const one = p.oneAtATime || p.stepByStep;
  const visible = one ? [tasks[idx]] : tasks;
  const btn = p.largeButtons ? 'min-h-[64px] text-lg' : 'min-h-[48px]';

  const grade = (t: Task, i: number, a: any): boolean | null => {
    if (t.type === 'open') return a && String(a).trim().length > 3 ? true : null;
    if (t.type === 'order') return Array.isArray(a) && a.join() === t.items!.map((x) => x.id).join();
    if (t.type === 'match') return a && t.pairs!.every((pp, k) => a[k] === pp.right);
    return a === t.answer;
  };
  const answer = (i: number, a: any) => setAnswers((s) => ({ ...s, [i]: a }));
  const check = (i: number) => {
    const ok = grade(tasks[i], i, answers[i]);
    setChecked((c) => ({ ...c, [i]: ok }));
    if (ok) sound('correct'); else if (ok === false) sound('incorrect');
  };
  const finish = () => {
    // Ашық сұраққа жауап жазылса — орындалды деп есептеледі (мұғалім кейін қарайды)
    const correct = tasks.filter((t, i) => grade(t, i, answers[i]) === true).length;
    sound('complete');
    onComplete({ correct, total: tasks.length, answers });
  };
  const allAnswered = tasks.every((_, i) => answers[i] !== undefined);

  return (
    <div className="space-y-4" style={{ fontSize: `${(p.fontScale || 1) * 100}%` }}>
      {one && <div className="flex items-center gap-3 text-sm text-ink-3"><span className="font-bold text-ink">{idx + 1}/{tasks.length}</span><div className="flex-1 h-2 bg-brand-50 rounded-full"><div className="h-full bg-brand rounded-full transition-all" style={{ width: `${((idx + 1) / tasks.length) * 100}%` }} /></div></div>}
      {visible.map((t) => {
        const i = tasks.indexOf(t);
        return (
          <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`rounded-2xl border-2 p-4 md:p-5 ${p.highContrast ? 'border-black bg-white' : 'border-line bg-white'} ${checked[i] === true ? '!border-success' : checked[i] === false ? '!border-gold-400' : ''}`}>
            <div className="flex items-start justify-between gap-2 mb-3">
              <h4 className="font-bold text-ink">{i + 1}. {t.prompt}</h4>
              {p.audio && <button onClick={() => speak(t.prompt)} aria-label="Тапсырманы тыңдау" className="p-2 rounded-lg bg-brand-50 text-brand"><Volume2 size={16} /></button>}
            </div>
            <TaskInput t={t} value={answers[i]} onChange={(a) => answer(i, a)} btn={btn} p={p} />
            {checked[i] !== undefined && checked[i] !== null && (
              <div className={`mt-3 text-sm font-semibold ${checked[i] ? 'text-success' : 'text-gold-600'}`}>{checked[i] ? PRAISE[i % PRAISE.length] : RETRY}</div>
            )}
            <div className="mt-3 flex gap-2 justify-end">
              {t.type !== 'open' && <Button size="sm" variant="soft" data-sound="none" disabled={answers[i] === undefined} onClick={() => check(i)}>Тексеру</Button>}
            </div>
          </motion.div>
        );
      })}
      <div className="flex justify-between gap-2">
        {one ? (
          <>
            <Button variant="secondary" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>Артқа</Button>
            {idx < tasks.length - 1 ? <Button onClick={() => setIdx(idx + 1)} disabled={answers[idx] === undefined}>Келесі тапсырма</Button> : <Button variant="success" data-sound="none" disabled={!allAnswered} onClick={finish}>Аяқтау</Button>}
          </>
        ) : <Button variant="success" data-sound="none" className="ml-auto" disabled={!allAnswered} onClick={finish}>Жұмысты аяқтау</Button>}
      </div>
    </div>
  );
}

function TaskInput({ t, value, onChange, btn, p }: { t: Task; value: any; onChange: (v: any) => void; btn: string; p: any }) {
  const order = useMemo(() => {
    if (t.type !== 'order') return [];
    const ids = t.items!.map((x) => x.id);
    return [...ids].sort((a, b) => (a.charCodeAt(a.length - 1) * 7) % 5 - (b.charCodeAt(b.length - 1) * 7) % 5 || b.localeCompare(a));
  }, [t]);
  const right = useMemo(() => (t.pairs ? [...t.pairs.map((x) => x.right)].reverse() : []), [t]);
  if (t.type === 'choice' || t.type === 'picture') {
    return (
      <div className={`grid gap-2 ${t.type === 'picture' || p.pictures ? 'grid-cols-2 md:grid-cols-4' : 'grid-cols-1 sm:grid-cols-2'}`}>
        {t.options!.map((o, j) => (
          <button key={o} type="button" onClick={() => onChange(o)} aria-pressed={value === o} className={`${btn} rounded-xl border-2 px-3 py-2 font-semibold transition ${value === o ? 'border-brand bg-brand-50 text-brand' : 'border-line hover:border-brand/40'}`}>
            {(t.type === 'picture' || p.pictures) && t.pics?.[j] && <div className={p.bigPictures ? 'text-5xl' : 'text-3xl'}>{t.pics[j]}</div>}{o}
          </button>
        ))}
      </div>
    );
  }
  if (t.type === 'yesno') {
    return (
      <div className="grid grid-cols-2 gap-3">
        {['Иә', 'Жоқ'].map((o) => (
          <button key={o} type="button" onClick={() => onChange(o)} aria-pressed={value === o} className={`${btn} min-h-[72px] rounded-2xl border-2 text-xl font-bold ${value === o ? (o === 'Иә' ? 'bg-success text-white border-success' : 'bg-danger text-white border-danger') : 'border-line'}`}>
            {o === 'Иә' ? '👍 Иә' : '👎 Жоқ'}
          </button>
        ))}
      </div>
    );
  }
  if (t.type === 'fill') {
    return (
      <div>
        <p className="mb-3 text-lg">{t.sentence?.split('___')[0]}<span className="inline-block min-w-[80px] border-b-2 border-brand mx-1 text-brand font-bold text-center">{value || '…'}</span>{t.sentence?.split('___')[1]}</p>
        <div className="flex flex-wrap gap-2">{t.bank!.map((w) => <button key={w} type="button" onClick={() => onChange(w)} className={`${btn} px-4 rounded-xl border-2 font-semibold ${value === w ? 'border-brand bg-brand-50 text-brand' : 'border-line'}`}>{w}</button>)}</div>
      </div>
    );
  }
  if (t.type === 'order') {
    const cur: string[] = value || order;
    const move = (k: number, d: number) => { const n = [...cur]; const j = k + d; if (j < 0 || j >= n.length) return; [n[k], n[j]] = [n[j], n[k]]; onChange(n); };
    return (
      <ol className="space-y-2">
        {cur.map((id, k) => { const it = t.items!.find((x) => x.id === id)!; return (
          <li key={id} className="flex items-center gap-2 rounded-xl border border-line bg-page p-2">
            <span className="w-8 h-8 rounded-lg bg-navy text-white grid place-items-center font-bold text-sm">{k + 1}</span>
            {it.icon && <span className="text-2xl">{it.icon}</span>}
            <span className="flex-1 font-medium">{it.text}</span>
            <button type="button" onClick={() => move(k, -1)} aria-label="Жоғары" className="p-2 rounded-lg bg-white border"><ArrowUp size={16} /></button>
            <button type="button" onClick={() => move(k, 1)} aria-label="Төмен" className="p-2 rounded-lg bg-white border"><ArrowDown size={16} /></button>
          </li>
        ); })}
      </ol>
    );
  }
  if (t.type === 'match') {
    const cur: Record<number, string> = value || {};
    return (
      <div className="space-y-2">
        {t.pairs!.map((pp, k) => (
          <div key={k} className="flex flex-col sm:flex-row sm:items-center gap-2">
            <span className="sm:w-28 font-bold text-ink">{pp.left}</span>
            <div className="flex flex-wrap gap-1.5">{right.map((r) => <button key={r} type="button" onClick={() => onChange({ ...cur, [k]: r })} className={`px-3 py-1.5 rounded-lg border text-sm ${cur[k] === r ? 'border-brand bg-brand-50 text-brand font-semibold' : 'border-line'}`}>{r}</button>)}</div>
          </div>
        ))}
      </div>
    );
  }
  return <Textarea value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder="Жауабыңды жаз…" />;
}
