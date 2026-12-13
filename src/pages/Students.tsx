import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Users, Plus, Search, Pencil, Trash2 } from 'lucide-react';
import { R, Student, ClassRow } from '../lib/api';
import { useData, useToast } from '../lib/app';
import { NEED_CATEGORIES, categoryById } from '@shared/needs.js';
import { Button, Card, PageHeader, PageSkeleton, ErrorState, EmptyState, Input, Select, Confirm, Badge, fmtDate } from '../components/ui';
import { Avatar } from '../components/Learning';
import { StudentForm } from '../components/StudentForm';

export default function Students() {
  const toast = useToast();
  const nav = useNavigate();
  const st = useData(() => R.list<Student>('students'));
  const cl = useData(() => R.list<ClassRow>('classes'));
  const [q, setQ] = useState('');
  const [cls, setCls] = useState('');
  const [need, setNeed] = useState('');
  const [edit, setEdit] = useState<Student | null | 'new'>(null);
  const [del, setDel] = useState<Student | null>(null);
  const [busy, setBusy] = useState(false);

  const list = useMemo(() => (st.data || []).filter((s) =>
    (!q || s.full_name.toLowerCase().includes(q.toLowerCase())) && (!cls || String(s.class_id) === cls) && (!need || s.needs.includes(need))), [st.data, q, cls, need]);

  const remove = async () => {
    if (!del) return;
    setBusy(true);
    try { await R.remove('students', del.id); toast('success', 'Оқушы профилі жойылды'); setDel(null); st.reload(); }
    catch (e: any) { toast('error', e.message); } finally { setBusy(false); }
  };

  if (st.loading || cl.loading) return <PageSkeleton />;
  if (st.error) return <ErrorState text={st.error} onRetry={st.reload} />;
  return (
    <div>
      <PageHeader icon={<Users />} title="Оқушылар профилі" subtitle="Әр оқушының жеке оқу қажеттіліктері мен қолдау тәсілдері" actions={<Button icon={<Plus size={18} />} onClick={() => setEdit('new')}>Оқушы қосу</Button>} />
      <Card className="p-4 mb-5 grid md:grid-cols-[1fr_200px_240px] gap-3">
        <div className="relative"><Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-4" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Оқушыны іздеу…" className="pl-10" aria-label="Іздеу" /></div>
        <Select value={cls} onChange={(e) => setCls(e.target.value)} aria-label="Сынып бойынша сүзу"><option value="">Барлық сынып</option>{cl.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
        <Select value={need} onChange={(e) => setNeed(e.target.value)} aria-label="Қажеттілік бойынша сүзу"><option value="">Барлық қажеттіліктер</option>{NEED_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</Select>
      </Card>
      {list.length === 0 ? (
        <Card><EmptyState illustration="students" art="🔍" title={st.data!.length ? 'Сүзгіге сай оқушы табылмады' : 'Әзірге оқушы жоқ'} action={!st.data!.length && <Button onClick={() => setEdit('new')}>Оқушы қосу</Button>} /></Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="hidden md:grid grid-cols-[2fr_1fr_2fr_120px] gap-4 px-5 py-3 text-xs font-bold uppercase tracking-wide text-ink-4 border-b border-line"><span>Оқушы</span><span>Сынып</span><span>Қолдау бағыттары</span><span className="text-right">Әрекет</span></div>
          {list.map((s) => (
            <div key={s.id} className="grid md:grid-cols-[2fr_1fr_2fr_120px] gap-2 md:gap-4 items-center px-5 py-4 border-b border-slate-50 last:border-0 hover:bg-brand-25/30 transition">
              <Link to={`/students/${s.id}`} className="flex items-center gap-3"><Avatar s={s} /><div><div className="font-semibold text-ink">{s.full_name}</div><div className="text-xs text-ink-4">Қосылған: {fmtDate(s.created_at)}</div></div></Link>
              <div className="text-sm text-ink-2">{s.class_name || '—'}</div>
              <div className="flex flex-wrap gap-1">{s.needs.length ? s.needs.map((n) => <Badge key={n}>{categoryById(n)?.short}</Badge>) : <span className="text-xs text-ink-4">—</span>}</div>
              <div className="flex md:justify-end gap-1">
                <button onClick={() => nav(`/students/${s.id}`)} className="px-3 py-1.5 rounded-lg text-sm font-semibold text-brand hover:bg-brand-25">Ашу</button>
                <button onClick={() => setEdit(s)} aria-label="Өңдеу" className="p-2 rounded-lg hover:bg-line-soft text-ink-3"><Pencil size={16} /></button>
                <button onClick={() => setDel(s)} aria-label="Жою" className="p-2 rounded-lg hover:bg-danger-50 text-danger"><Trash2 size={16} /></button>
              </div>
            </div>
          ))}
        </Card>
      )}
      <StudentForm open={!!edit} onClose={() => setEdit(null)} student={edit === 'new' ? null : edit} classes={cl.data || []} onSaved={() => st.reload()} />
      <Confirm open={!!del} title="Оқушы профилін жою" text={`${del?.full_name} профилі және оның барлық нәтижелері, материалдары өшіріледі. Бұл әрекетті қайтару мүмкін емес.`} onCancel={() => setDel(null)} onConfirm={remove} loading={busy} />
    </div>
  );
}
