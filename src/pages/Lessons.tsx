import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CalendarDays, Plus, PlayCircle, Trash2, CheckCircle2, Pencil, MonitorPlay, Clock, School, Search } from 'lucide-react';
import { R, Lesson, Student } from '../lib/api';
import { useData, useToast } from '../lib/app';
import { Button, Card, PageHeader, PageSkeleton, ErrorState, EmptyState, Modal, Confirm, Badge, IconButton, Tabs, Input, fmtDate } from '../components/ui';
import { Avatar } from '../components/Learning';

const STATUS: Record<string, [string, any]> = { planned: ['Жоспарланған', 'blue'], active: ['Өтіп жатыр', 'amber'], done: ['Аяқталған', 'green'] };

export default function Lessons() {
  const toast = useToast();
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const ls = useData(() => R.list<Lesson>('lessons'));
  const st = useData(() => R.list<Student>('students'));
  const [start, setStart] = useState<Lesson | null>(null);
  const [del, setDel] = useState<Lesson | null>(null);
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const preStudent = sp.get('student');

  useEffect(() => { if (sp.get('new')) nav('/lessons/new', { replace: true }); }, [sp]); // eslint-disable-line

  const list = useMemo(() => (ls.data || []).filter((l) => (filter === 'all' || l.status === filter) && (!q || l.title.toLowerCase().includes(q.toLowerCase()))), [ls.data, filter, q]);
  const setStatus = async (l: Lesson, status: string) => { try { await R.update('lessons', l.id, { status }); ls.reload(); toast('success', 'Сабақ аяқталды деп белгіленді'); } catch (e: any) { toast('error', e.message); } };
  const remove = async () => { if (!del) return; setBusy(true); try { await R.remove('lessons', del.id); setDel(null); ls.reload(); toast('success', 'Сабақ жойылды'); } catch (e: any) { toast('error', e.message); } finally { setBusy(false); } };

  if (ls.loading) return <PageSkeleton />;
  if (ls.error) return <ErrorState text={ls.error} onRetry={ls.reload} />;
  const studentsFor = (l: Lesson) => (st.data || []).filter((s) => !l.class_id || s.class_id === l.class_id);
  const count = (s: string) => (ls.data || []).filter((l) => l.status === s).length;

  return (
    <div>
      <PageHeader icon={<CalendarDays />} title="Сабақтар" subtitle="Сабақ құрып, оны әр оқушының жеке қажеттілігіне сай өткізіңіз" actions={<Button icon={<Plus size={17} />} onClick={() => nav('/lessons/new')}>Жаңа сабақ құру</Button>} />
      {preStudent && <div className="mb-4 rounded-xl bg-brand-25 border border-brand-100 px-4 py-3 text-sm text-brand-800">Оқушы таңдалды: <b>{st.data?.find((s) => String(s.id) === preStudent)?.full_name}</b>. Сабақты таңдап, «Бастау» батырмасын басыңыз.</div>}
      <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between mb-5">
        <Tabs value={filter} onChange={setFilter} tabs={[{ id: 'all', label: 'Барлығы', count: ls.data!.length }, { id: 'planned', label: 'Жоспарланған', count: count('planned') }, { id: 'active', label: 'Өтіп жатыр', count: count('active') }, { id: 'done', label: 'Аяқталған', count: count('done') }]} />
        <div className="relative md:w-72"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-4" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Сабақты іздеу…" className="pl-9" aria-label="Сабақты іздеу" /></div>
      </div>
      {list.length === 0 ? <Card><EmptyState illustration="lessons" art="📅" title={ls.data!.length ? 'Сүзгіге сай сабақ жоқ' : 'Сабақ жоқ'} text={ls.data!.length ? undefined : '«Әке мен бала» дайын үлгісімен алғашқы сабақты құрыңыз.'} action={!ls.data!.length && <Button icon={<Plus size={16} />} onClick={() => nav('/lessons/new')}>Сабақ құру</Button>} /></Card> : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {list.map((l, i) => (
            <motion.div key={l.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
              <Card hover className="overflow-hidden h-full flex flex-col">
                <div className={`h-24 relative ${l.story_id ? 'bg-gradient-to-br from-brand via-brand-500 to-lavender' : 'bg-gradient-to-br from-navy to-brand-700'}`}>
                  <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-white/10" />
                  <span className="absolute left-4 bottom-3 text-[34px] leading-none">{l.story_id ? '👨‍👦' : '📘'}</span>
                  <span className="absolute right-3 top-3"><Badge color={STATUS[l.status]?.[1]} className="!bg-white/95">{STATUS[l.status]?.[0]}</Badge></span>
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <h3 className="font-semibold text-ink leading-snug line-clamp-2">{l.title}</h3>
                  <p className="text-xs text-ink-3 mt-1">{l.subject} · {l.grade}</p>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 mt-3 text-2xs text-ink-3">
                    <span className="inline-flex items-center gap-1"><Clock size={12} /> {l.scheduled_at ? fmtDate(l.scheduled_at) : 'Күні жоқ'}</span>
                    <span className="inline-flex items-center gap-1"><School size={12} /> {l.class_name || 'Сыныпсыз'}</span>
                    {!!l.video_count && <span className="inline-flex items-center gap-1 text-lavender-700"><MonitorPlay size={12} /> {l.video_count} видео</span>}
                  </div>
                  <div className="flex-1" />
                  <div className="flex items-center gap-1 mt-4 pt-3 border-t border-line-soft">
                    <Button size="sm" icon={<PlayCircle size={15} />} onClick={() => (preStudent ? nav(`/lessons/${l.id}/run?student=${preStudent}`) : setStart(l))}>Бастау</Button>
                    <span className="flex-1" />
                    <IconButton label="Өңдеу" onClick={() => nav(`/lessons/${l.id}/edit`)}><Pencil size={16} /></IconButton>
                    {l.status !== 'done' && <IconButton label="Аяқталды деп белгілеу" tone="brand" onClick={() => setStatus(l, 'done')}><CheckCircle2 size={16} /></IconButton>}
                    <IconButton label="Жою" tone="danger" onClick={() => setDel(l)}><Trash2 size={16} /></IconButton>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      <Modal open={!!start} onClose={() => setStart(null)} title="Қай оқушымен бастаймыз?" subtitle={start?.title}>
        {start && (studentsFor(start).length === 0 ? <EmptyState compact art="🧒" title="Оқушы жоқ" text="Алдымен «Менің сыныбым» бөлімінде оқушы қосыңыз." action={<Button onClick={() => nav('/class')}>Оқушы қосу</Button>} /> : (
          <div className="grid gap-2">
            {studentsFor(start).map((s) => (
              <button key={s.id} onClick={() => nav(`/lessons/${start.id}/run?student=${s.id}`)} className="flex items-center gap-3 rounded-2xl border border-line p-3 hover:border-brand hover:bg-brand-25 text-left transition">
                <Avatar s={s} /><div className="flex-1"><div className="font-semibold text-ink text-sm">{s.full_name}</div><div className="text-2xs text-ink-3">{s.needs.length} қолдау бағыты</div></div><PlayCircle className="text-brand" size={20} />
              </button>
            ))}
          </div>
        ))}
      </Modal>
      <Confirm open={!!del} title="Сабақты жою" text={`«${del?.title}» сабағын жоясыз ба? Жазылған нәтижелер сақталады, видеолар кітапханада қалады.`} onCancel={() => setDel(null)} onConfirm={remove} loading={busy} />
    </div>
  );
}
