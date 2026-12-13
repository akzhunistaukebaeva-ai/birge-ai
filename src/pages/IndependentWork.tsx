import { useEffect, useMemo, useState } from 'react';
import { ClipboardList, Wand2, Trash2, Check, Play, Pencil } from 'lucide-react';
import { R, post, Student, Lesson, Assignment, Task } from '../lib/api';
import { useData, useToast } from '../lib/app';
import { presentationFor, describePresentation } from '@shared/needs.js';
import { STORY_META } from '@shared/story.js';
import { Button, Card, PageHeader, PageSkeleton, Field, Input, Select, Badge, SourceBadge, EmptyState, Modal, Confirm, Tabs, fmtDate } from '../components/ui';
import { NeedsSelector, AssignmentRunner } from '../components/Learning';

const TYPE: Record<string, string> = { choice: 'Дұрыс жауапты таңдау', picture: 'Суретпен таңдау', yesno: 'Иә / Жоқ', fill: 'Дайын сөзбен толықтыру', order: 'Ретімен қою', match: 'Сәйкестендіру', open: 'Ашық жауап' };
const STATUS: Record<string, [string, any]> = { draft: ['Жоба', 'slate'], approved: ['Бекітілген', 'blue'], completed: ['Орындалған', 'green'] };

export default function IndependentWork() {
  const toast = useToast();
  const st = useData(() => R.list<Student>('students'));
  const ls = useData(() => R.list<Lesson>('lessons'));
  const as = useData(() => R.list<Assignment>('assignments'));
  const [tab, setTab] = useState('new');
  const [sid, setSid] = useState<number | ''>('');
  const [lid, setLid] = useState<number | ''>('');
  const [objective, setObjective] = useState(STORY_META.objective);
  const [difficulty, setDifficulty] = useState('орташа');
  const [needs, setNeeds] = useState<string[]>([]);
  const [supports, setSupports] = useState<string[]>([]);
  const [draft, setDraft] = useState<{ tasks: Task[]; objective: string; source: string; model?: string; generation_id?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [run, setRun] = useState<Assignment | null>(null);
  const [del, setDel] = useState<Assignment | null>(null);
  const [editIdx, setEditIdx] = useState<number | null>(null);
  const s = st.data?.find((x) => x.id === sid);
  useEffect(() => { if (s) { setNeeds(s.needs); setSupports(s.supports); } }, [s?.id]); // eslint-disable-line
  const p = useMemo(() => presentationFor(supports, needs), [supports, needs]);
  const lesson = ls.data?.find((l) => l.id === lid);

  const generate = async () => {
    if (!sid) return toast('error', 'Оқушыны таңдаңыз');
    if (objective.trim().length < 5) return toast('error', 'Оқу мақсатын жазыңыз');
    setBusy(true);
    try { const r = await post('/api/ai/assignment', { student_id: sid, lesson_id: lid || undefined, topic: lesson?.topic || `${STORY_META.author} — «${STORY_META.title}»`, objective, difficulty, needs, supports }); setDraft(r); if (r.notice) toast('info', r.notice); }
    catch (e: any) { toast('error', e.message); } finally { setBusy(false); }
  };
  const approve = async () => {
    if (!draft) return;
    try { await R.create('assignments', { student_id: sid, lesson_id: lid || null, objective: draft.objective || objective, difficulty, tasks: draft.tasks, status: 'approved', generation_id: draft.generation_id }); toast('success', 'Тапсырма бекітіліп, сақталды'); setDraft(null); as.reload(); setTab('list'); }
    catch (e: any) { toast('error', e.message); }
  };
  const complete = async (a: Assignment, r: { correct: number; total: number; answers: any }) => {
    try {
      const score = Math.round((r.correct / Math.max(1, r.total)) * 100);
      await R.update('assignments', a.id, { status: 'completed', answers: r.answers, score });
      const stu = st.data?.find((x) => x.id === a.student_id);
      await R.create('results', { student_id: a.student_id, lesson_id: a.lesson_id, activity_type: 'assignment', activity_key: 'Өзіндік жұмыс', correct: r.correct, total: r.total, attempts: 1, stars: score >= 80 ? 3 : score >= 50 ? 2 : 1, adaptations: stu ? describePresentation(presentationFor(stu.supports, stu.needs)) : [], objective_met: score >= 70 ? 1 : 0 });
      toast('success', `Нәтиже сақталды: ${r.correct}/${r.total}`); setRun(null); as.reload();
    } catch (e: any) { toast('error', e.message); }
  };
  const updateTask = (i: number, patch: Partial<Task>) => setDraft((d) => d && ({ ...d, tasks: d.tasks.map((t, k) => (k === i ? { ...t, ...patch } : t)) }));

  if (st.loading) return <PageSkeleton />;
  const runStudent = run && st.data?.find((x) => x.id === run.student_id);
  return (
    <div>
      <PageHeader icon={<ClipboardList />} title="Өзіндік жұмыстар" subtitle="Бір оқу мақсаты — әр оқушыға ыңғайлы тапсырма форматы" actions={<Tabs value={tab} onChange={setTab} tabs={[{ id: 'new', label: 'Жаңа тапсырма' }, { id: 'list', label: `Тапсырмалар (${as.data?.length ?? 0})` }]} />} />
      {tab === 'new' && (
        <div className="grid xl:grid-cols-[420px_1fr] gap-6 items-start">
          <Card className="p-5 space-y-4">
            <Field label="Оқушы *"><Select value={sid} onChange={(e) => setSid(e.target.value ? Number(e.target.value) : '')}><option value="">Таңдаңыз</option>{st.data?.map((x) => <option key={x.id} value={x.id}>{x.full_name}</option>)}</Select></Field>
            <Field label="Сабақ"><Select value={lid} onChange={(e) => setLid(e.target.value ? Number(e.target.value) : '')}><option value="">«Әке мен бала» (әдепкі)</option>{ls.data?.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}</Select></Field>
            <Field label="Оқу мақсаты *"><Input value={objective} onChange={(e) => setObjective(e.target.value)} /></Field>
            <Field label="Күрделілігі"><div className="grid grid-cols-3 gap-2">{['жеңіл', 'орташа', 'күрделі'].map((d) => <button key={d} type="button" onClick={() => setDifficulty(d)} className={`h-10 rounded-xl border-2 text-sm font-semibold capitalize ${difficulty === d ? 'border-brand bg-brand-50 text-brand' : 'border-line text-ink-3'}`}>{d}</button>)}</div></Field>
            <div><div className="text-sm font-semibold text-ink-2 mb-2">Оқу қажеттіліктері</div><NeedsSelector needs={needs} supports={supports} onChange={(n, x) => { setNeeds(n); setSupports(x); }} compact /></div>
            <Button size="lg" className="w-full" icon={<Wand2 size={18} />} loading={busy} onClick={generate}>Тапсырмаларды генерациялау</Button>
          </Card>
          <div>
            {!draft ? <Card><EmptyState art="📝" title="Тапсырмалар осында шығады" text="Мұғалім тапсырмаларды қарап, өңдеп, содан кейін бекітеді." /></Card> : (
              <Card className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div><h2 className="font-bold text-ink">{s?.full_name} үшін тапсырмалар</h2><p className="text-sm text-ink-3">🎯 {draft.objective || objective}</p></div>
                  <div className="flex gap-2"><SourceBadge source={draft.source} model={draft.model} /><Button variant="success" icon={<Check size={16} />} onClick={approve}>Бекіту және сақтау</Button></div>
                </div>
                <ol className="space-y-3">
                  {draft.tasks.map((t, i) => (
                    <li key={i} className="rounded-2xl border border-line p-4">
                      <div className="flex items-start gap-2">
                        <Badge color="violet">{TYPE[t.type] || t.type}</Badge>
                        <div className="flex-1" />
                        <button onClick={() => setEditIdx(editIdx === i ? null : i)} aria-label="Өңдеу" className="p-1.5 rounded-lg hover:bg-line-soft text-ink-3"><Pencil size={15} /></button>
                        <button onClick={() => setDraft({ ...draft, tasks: draft.tasks.filter((_, k) => k !== i) })} aria-label="Алып тастау" className="p-1.5 rounded-lg hover:bg-danger-50 text-danger"><Trash2 size={15} /></button>
                      </div>
                      {editIdx === i ? <Input className="mt-2" value={t.prompt} onChange={(e) => updateTask(i, { prompt: e.target.value })} /> : <p className="font-semibold text-ink mt-2">{i + 1}. {t.prompt}</p>}
                      {t.options && <p className="text-sm text-ink-3 mt-1">Нұсқалар: {t.options.join(', ')} · Жауап: <b className="text-success">{t.answer}</b></p>}
                      {t.type === 'yesno' && <p className="text-sm text-ink-3 mt-1">Жауап: <b className="text-success">{t.answer}</b></p>}
                      {t.items && <p className="text-sm text-ink-3 mt-1">{t.items.map((x) => x.text).join(' → ')}</p>}
                      {t.pairs && <p className="text-sm text-ink-3 mt-1">{t.pairs.map((x) => `${x.left} — ${x.right}`).join('; ')}</p>}
                      {t.sentence && <p className="text-sm text-ink-3 mt-1">{t.sentence} ({t.bank?.join(', ')}) · Жауап: <b className="text-success">{t.answer}</b></p>}
                    </li>
                  ))}
                </ol>
                <p className="text-xs text-ink-4 mt-3">Бейімдеу: {describePresentation(p).join(', ') || 'жалпы формат'}</p>
              </Card>
            )}
          </div>
        </div>
      )}
      {tab === 'list' && (as.data?.length ? (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {as.data.map((a) => (
            <Card key={a.id} className="p-4">
              <div className="flex items-start justify-between gap-2"><div className="font-semibold text-ink">{a.student_name || '—'}</div><Badge color={STATUS[a.status]?.[1]}>{STATUS[a.status]?.[0]}</Badge></div>
              <p className="text-sm text-ink-3 mt-1 line-clamp-2">🎯 {a.objective}</p>
              <div className="flex flex-wrap gap-1 mt-2"><SourceBadge source={a.source} /><Badge color="slate">{a.tasks.length} тапсырма</Badge>{a.score !== null && <Badge color="green">{a.score}%</Badge>}</div>
              <p className="text-xs text-ink-4 mt-2">{fmtDate(a.created_at)}</p>
              <div className="flex gap-2 mt-3">
                {a.status !== 'completed' && <Button size="sm" className="flex-1" icon={<Play size={14} />} onClick={() => setRun(a)}>Орындау</Button>}
                {a.status === 'draft' && <Button size="sm" variant="soft" onClick={async () => { await R.update('assignments', a.id, { status: 'approved' }); as.reload(); }}>Бекіту</Button>}
                <Button size="sm" variant="ghost" className="text-danger" onClick={() => setDel(a)} aria-label="Жою"><Trash2 size={15} /></Button>
              </div>
            </Card>
          ))}
        </div>
      ) : <Card><EmptyState art="🗒️" title="Тапсырма әлі жоқ" action={<Button onClick={() => setTab('new')}>Жаңа тапсырма</Button>} /></Card>)}
      <Modal open={!!run} onClose={() => setRun(null)} title={`Өзіндік жұмыс — ${run?.student_name || ''}`} wide>
        {run && <AssignmentRunner tasks={run.tasks} presentation={runStudent ? presentationFor(runStudent.supports, runStudent.needs) : {}} onComplete={(r) => complete(run, r)} />}
      </Modal>
      <Confirm open={!!del} title="Тапсырманы жою" text="Бұл тапсырманы жоясыз ба?" onCancel={() => setDel(null)} onConfirm={async () => { try { await R.remove('assignments', del!.id); setDel(null); as.reload(); } catch (e: any) { toast('error', e.message); } }} />
    </div>
  );
}
