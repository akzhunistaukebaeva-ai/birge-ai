import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { School, Plus, Pencil, Trash2, UserPlus, PlayCircle } from 'lucide-react';
import { R, ClassRow, Student } from '../lib/api';
import { useData, useToast } from '../lib/app';
import { categoryById } from '@shared/needs.js';
import { Button, Card, PageHeader, PageSkeleton, ErrorState, EmptyState, Modal, Field, Input, Textarea, Confirm, Badge } from '../components/ui';
import { Avatar } from '../components/Learning';
import { StudentForm } from '../components/StudentForm';

export default function MyClass() {
  const toast = useToast();
  const nav = useNavigate();
  const classes = useData(() => R.list<ClassRow>('classes'));
  const [sel, setSel] = useState<number | null>(null);
  const students = useData(() => (sel ? R.list<Student>('students', { class_id: sel }) : Promise.resolve([])), [sel]);
  const [form, setForm] = useState<Partial<ClassRow> | null>(null);
  const [del, setDel] = useState<ClassRow | null>(null);
  const [busy, setBusy] = useState(false);
  const [addStudent, setAddStudent] = useState(false);

  useEffect(() => { if (!sel && classes.data?.length) setSel(classes.data[0].id); }, [classes.data]); // eslint-disable-line

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!form?.name || form.name.trim().length < 2) return toast('error', 'Сынып атауын енгізіңіз');
    setBusy(true);
    try {
      const body = { name: form.name.trim(), grade: form.grade, description: form.description };
      const r = form.id ? await R.update<ClassRow>('classes', form.id, body) : await R.create<ClassRow>('classes', body);
      toast('success', form.id ? 'Сынып жаңартылды' : 'Сынып құрылды');
      setForm(null); await classes.reload(); setSel(r.id);
    } catch (e: any) { toast('error', e.message); } finally { setBusy(false); }
  };
  const remove = async () => {
    if (!del) return;
    setBusy(true);
    try { await R.remove('classes', del.id); toast('success', 'Сынып жойылды. Оқушы профильдері сақталды.'); setDel(null); setSel(null); classes.reload(); }
    catch (e: any) { toast('error', e.message); } finally { setBusy(false); }
  };

  if (classes.loading) return <PageSkeleton />;
  if (classes.error) return <ErrorState text={classes.error} onRetry={classes.reload} />;
  const current = classes.data!.find((c) => c.id === sel);

  return (
    <div>
      <PageHeader icon={<School />} title="Менің сыныбым" subtitle="Сыныптарды құрыңыз және оқушыларды басқарыңыз" actions={<Button icon={<Plus size={18} />} onClick={() => setForm({ name: '', grade: '3-сынып' })}>Сынып құру</Button>} />
      {classes.data!.length === 0 ? (
        <Card><EmptyState art="🏫" title="Әзірге сынып жоқ" text="Алғашқы сыныпты құрып, оқушы профилдерін қосыңыз." action={<Button onClick={() => setForm({ name: '', grade: '3-сынып' })}>Сынып құру</Button>} /></Card>
      ) : (
        <>
          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-thin mb-6">
            {classes.data!.map((c) => (
              <button key={c.id} onClick={() => setSel(c.id)} className={`shrink-0 min-w-[200px] text-left rounded-2xl p-4 border-2 transition ${sel === c.id ? 'bg-navy text-white border-navy shadow-lift' : 'bg-white border-line hover:border-brand/30'}`}>
                <div className="font-bold">{c.name}</div>
                <div className={`text-xs mt-1 ${sel === c.id ? 'text-blue-200' : 'text-ink-3'}`}>{c.grade || '—'} · {c.student_count} оқушы</div>
              </button>
            ))}
          </div>
          {current && (
            <Card className="p-5 md:p-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-5">
                <div>
                  <h2 className="text-xl font-bold text-ink">{current.name}</h2>
                  {current.description && <p className="text-sm text-ink-3">{current.description}</p>}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="soft" icon={<UserPlus size={16} />} onClick={() => setAddStudent(true)}>Оқушы қосу</Button>
                  <Button variant="secondary" icon={<Pencil size={16} />} onClick={() => setForm(current)}>Өңдеу</Button>
                  <Button variant="ghost" icon={<Trash2 size={16} />} onClick={() => setDel(current)} className="text-danger">Жою</Button>
                </div>
              </div>
              {students.loading ? <div className="h-40 animate-pulse bg-page rounded-2xl" /> : students.data!.length === 0 ? (
                <EmptyState art="🧒" title="Бұл сыныпта оқушы жоқ" action={<Button onClick={() => setAddStudent(true)}>Оқушы қосу</Button>} />
              ) : (
                <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
                  {students.data!.map((s, i) => (
                    <motion.div key={s.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                      <Card hover className="p-4">
                        <Link to={`/students/${s.id}`} className="flex items-center gap-3">
                          <Avatar s={s} size={52} />
                          <div className="min-w-0"><div className="font-bold text-ink truncate">{s.full_name}</div><div className="text-xs text-ink-3 truncate">{s.preferences || 'Артықшылықтар көрсетілмеген'}</div></div>
                        </Link>
                        <div className="flex flex-wrap gap-1 mt-3 min-h-[24px]">
                          {s.needs.length ? s.needs.map((n) => <Badge key={n} color="blue">{categoryById(n)?.short}</Badge>) : <span className="text-xs text-ink-4">Қажеттіліктер таңдалмаған</span>}
                        </div>
                        <div className="flex gap-2 mt-3">
                          <Button size="sm" variant="soft" className="flex-1" onClick={() => nav(`/generator?student=${s.id}`)}>Материал</Button>
                          <Button size="sm" variant="secondary" className="flex-1" icon={<PlayCircle size={14} />} onClick={() => nav(`/lessons?student=${s.id}`)}>Сабақ</Button>
                        </div>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              )}
            </Card>
          )}
        </>
      )}
      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? 'Сыныпты өңдеу' : 'Жаңа сынып'}>
        <form onSubmit={save} className="space-y-4">
          <Field label="Сынып атауы *"><Input value={form?.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Мысалы: 3 «Ә» сыныбы" autoFocus /></Field>
          <Field label="Параллель"><Input value={form?.grade || ''} onChange={(e) => setForm({ ...form, grade: e.target.value })} placeholder="3-сынып" /></Field>
          <Field label="Сипаттама"><Textarea rows={3} value={form?.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setForm(null)}>Болдырмау</Button><Button type="submit" loading={busy}>Сақтау</Button></div>
        </form>
      </Modal>
      <Confirm open={!!del} title="Сыныпты жою" text={`«${del?.name}» сыныбын жоясыз ба? Оқушы профильдері өшірілмейді, тек сыныпсыз қалады.`} onCancel={() => setDel(null)} onConfirm={remove} loading={busy} />
      <StudentForm open={addStudent} onClose={() => setAddStudent(false)} classes={classes.data || []} defaultClass={sel} onSaved={() => { students.reload(); classes.reload(); }} />
    </div>
  );
}
