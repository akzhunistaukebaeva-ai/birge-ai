import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, Pencil, Sparkles, PlayCircle, BarChart3, NotebookPen, Trash2 } from 'lucide-react';
import { get, R, Student, ClassRow } from '../lib/api';
import { useData, useToast } from '../lib/app';
import { optionLabel } from '@shared/needs.js';
import { Button, Card, PageSkeleton, ErrorState, Textarea, Badge, SourceBadge, fmtDate, ProgressRing, EmptyState } from '../components/ui';
import { Avatar, NeedsSelector } from '../components/Learning';
import { StudentForm } from '../components/StudentForm';

export default function StudentProfile() {
  const { id } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const a = useData(() => get(`/api/stats/student/${id}`), [id]);
  const cl = useData(() => R.list<ClassRow>('classes'));
  const [needs, setNeeds] = useState<string[]>([]);
  const [supports, setSupports] = useState<string[]>([]);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [obs, setObs] = useState('');
  const [edit, setEdit] = useState(false);

  useEffect(() => { if (a.data) { setNeeds(a.data.student.needs); setSupports(a.data.student.supports); setDirty(false); } }, [a.data]);
  if (a.loading) return <PageSkeleton />;
  if (a.error || !a.data) return <ErrorState text={a.error || 'Табылмады'} onRetry={a.reload} />;
  const { student: s, totals } = a.data;

  const saveNeeds = async () => {
    setSaving(true);
    try { await R.update('students', s.id, { needs, supports }); toast('success', 'Қажеттіліктер сақталды — келесі материалдар осыған бейімделеді'); setDirty(false); a.reload(); }
    catch (e: any) { toast('error', e.message); } finally { setSaving(false); }
  };
  const addObs = async () => {
    if (obs.trim().length < 3) return toast('error', 'Бақылау мәтінін жазыңыз');
    try { await R.create('observations', { student_id: s.id, text: obs.trim() }); setObs(''); toast('success', 'Бақылау жазылды'); a.reload(); }
    catch (e: any) { toast('error', e.message); }
  };
  const delObs = async (oid: number) => { try { await R.remove('observations', oid); a.reload(); } catch (e: any) { toast('error', e.message); } };

  return (
    <div className="space-y-6">
      <Link to="/students" className="inline-flex items-center gap-1 text-sm text-ink-3 hover:text-ink"><ArrowLeft size={16} /> Оқушылар тізімі</Link>
      <Card className="p-6 flex flex-col md:flex-row md:items-center gap-5">
        <Avatar s={s} size={84} />
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-ink">{s.full_name}</h1>
          <p className="text-ink-3 text-sm">{s.class_name || 'Сыныпсыз'} · {s.preferences || 'Оқу артықшылықтары көрсетілмеген'}</p>
          {s.notes && <p className="text-xs text-ink-4 mt-1">Ескертпе: {s.notes}</p>}
          <div className="flex flex-wrap gap-2 mt-4">
            <Button size="sm" icon={<Sparkles size={15} />} onClick={() => nav(`/generator?student=${s.id}`)}>Материал дайындау</Button>
            <Button size="sm" variant="soft" icon={<PlayCircle size={15} />} onClick={() => nav(`/lessons?student=${s.id}`)}>Сабақ бастау</Button>
            <Button size="sm" variant="secondary" icon={<BarChart3 size={15} />} onClick={() => nav(`/analytics?student=${s.id}`)}>Есеп</Button>
            <Button size="sm" variant="ghost" icon={<Pencil size={15} />} onClick={() => setEdit(true)}>Өңдеу</Button>
          </div>
        </div>
        <div className="flex gap-5 items-center">
          <ProgressRing value={totals.pct} label="дұрыс" />
          <div className="text-sm space-y-1"><div><b className="text-ink">{totals.activities}</b> әрекет</div><div><b className="text-ink">{totals.stars}</b> ⭐ жұлдыз</div><div><b className="text-ink">{totals.objectivesMet}</b> мақсатқа жетті</div></div>
        </div>
      </Card>

      <Card className="p-5 md:p-6">
        <div className="flex items-center justify-between mb-4 gap-3">
          <div><h2 className="font-bold text-ink text-lg">Жеке оқу қажеттіліктері</h2><p className="text-sm text-ink-3">Таңдаулар материалға, әңгімеге және ойындарға бірден әсер етеді</p></div>
          <Button icon={<Save size={16} />} disabled={!dirty} loading={saving} onClick={saveNeeds}>Сақтау</Button>
        </div>
        <NeedsSelector needs={needs} supports={supports} onChange={(n, sp) => { setNeeds(n); setSupports(sp); setDirty(true); }} />
      </Card>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="p-5">
          <h2 className="font-bold text-ink mb-3 flex items-center gap-2"><NotebookPen size={18} /> Мұғалім бақылаулары</h2>
          <div className="flex gap-2 mb-4"><Textarea rows={2} value={obs} onChange={(e) => setObs(e.target.value)} placeholder="Мысалы: Бүгін суреттер арқылы оқиғаны дұрыс ретке келтірді." className="!min-h-[60px]" /><Button onClick={addObs}>Қосу</Button></div>
          {a.data.observations.length === 0 ? <p className="text-sm text-ink-4">Әзірге бақылау жазылмаған.</p> : (
            <ul className="space-y-2">{a.data.observations.map((o: any) => (
              <li key={o.id} className="rounded-xl bg-page p-3 text-sm flex gap-2"><div className="flex-1"><Badge color="slate">Мұғалім жазбасы</Badge><p className="mt-1 text-ink-2">{o.text}</p><p className="text-xs text-ink-4 mt-1">{fmtDate(o.created_at)}</p></div><button onClick={() => delObs(o.id)} aria-label="Жою" className="text-ink-4 hover:text-danger self-start"><Trash2 size={15} /></button></li>
            ))}</ul>
          )}
        </Card>
        <Card className="p-5">
          <h2 className="font-bold text-ink mb-3">Оқу тарихы</h2>
          {a.data.results.length === 0 && a.data.materials.length === 0 ? <EmptyState art="🕐" title="Тарих бос" text="Материал дайындап, ойын немесе өзіндік жұмыс орындаңыз." /> : (
            <ul className="space-y-2 max-h-80 overflow-auto scrollbar-thin pr-1">
              {a.data.materials.map((m: any) => <li key={'m' + m.id} className="flex items-center gap-2 text-sm rounded-xl bg-brand-50/50 p-2.5"><span>✨</span><span className="flex-1 truncate">{m.title}</span><SourceBadge source={m.source} /></li>)}
              {a.data.results.map((r: any) => <li key={'r' + r.id} className="flex items-center gap-2 text-sm rounded-xl bg-page p-2.5"><span>{r.activity_type === 'game' ? '🎮' : r.activity_type === 'assignment' ? '📝' : '📖'}</span><span className="flex-1 truncate">{r.activity_key}</span><b className="text-ink">{r.correct}/{r.total}</b><span className="text-xs text-ink-4">{fmtDate(r.created_at)}</span></li>)}
            </ul>
          )}
          {supports.length > 0 && <div className="mt-4"><div className="text-xs font-bold text-ink-4 mb-2">ТАҢДАЛҒАН ТӘСІЛДЕР</div><div className="flex flex-wrap gap-1">{supports.map((x) => <Badge key={x} color="slate">{optionLabel(x)}</Badge>)}</div></div>}
        </Card>
      </div>
      <StudentForm open={edit} onClose={() => setEdit(false)} student={s as Student} classes={cl.data || []} onSaved={() => a.reload()} />
    </div>
  );
}
