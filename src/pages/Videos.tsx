import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MonitorPlay, Search, Plus, Pencil, Trash2, Link as LinkIcon, PlayCircle, BookOpen, X, Captions, Scissors, MessageSquareText, AlertTriangle } from 'lucide-react';
import { R, Video, Lesson, LessonVideo } from '../lib/api';
import { useData, useToast } from '../lib/app';
import { VIDEO_STAGES, fmtTime } from '@shared/youtube.js';
import { Button, Card, PageHeader, PageSkeleton, ErrorState, EmptyState, Input, Select, Modal, Confirm, Badge, Tabs, IconButton, fmtDate } from '../components/ui';
import { VideoForm, SUBJECTS, GRADES } from '../components/VideoForm';
import { YouTubePlayer, VideoThumb } from '../components/YouTubePlayer';

const STATUS: Record<string, [string, any]> = { ok: ['Тексерілген', 'green'], unverified: ['Тексерілмеген', 'slate'], embed_disabled: ['Ендіруге тыйым', 'amber'], unavailable: ['Қолжетімсіз', 'rose'] };
const stageLabel = (id: string) => VIDEO_STAGES.find((s) => s.id === id)?.label || id;

export default function Videos() {
  const toast = useToast();
  const nav = useNavigate();
  const [sp, setSp] = useSearchParams();
  const vs = useData(() => R.list<Video>('videos'));
  const ls = useData(() => R.list<Lesson>('lessons'));
  const links = useData(() => R.list<LessonVideo>('lesson_videos'));
  const tab = sp.get('tab') === 'add' ? 'add' : 'library';
  const setTab = (t: string) => { sp.set('tab', t); setSp(sp, { replace: true }); };
  const [q, setQ] = useState('');
  const [subj, setSubj] = useState('');
  const [grade, setGrade] = useState('');
  const [open, setOpen] = useState<Video | null>(null);
  const [edit, setEdit] = useState<Video | null>(null);
  const [del, setDel] = useState<Video | null>(null);
  const [attach, setAttach] = useState<Video | null>(null);
  const [busy, setBusy] = useState(false);

  const list = useMemo(() => (vs.data || []).filter((v) =>
    (!q || [v.title, v.topic, v.description].join(' ').toLowerCase().includes(q.toLowerCase())) && (!subj || v.subject === subj) && (!grade || v.grade === grade)), [vs.data, q, subj, grade]);
  const reloadAll = () => { vs.reload(); links.reload(); ls.reload(); };
  const linksOf = (v: Video) => (links.data || []).filter((l) => l.video_id === v.id);
  const updateStatus = async (v: Video, status: string) => { if (status !== v.status && ['ok', 'embed_disabled', 'unavailable'].includes(status)) { try { await R.update('videos', v.id, { status }); vs.reload(); } catch { /* */ } } };

  if (vs.loading) return <PageSkeleton />;
  if (vs.error) return <ErrorState text={vs.error} onRetry={vs.reload} />;
  const usedSubjects = [...new Set([...(vs.data || []).map((v) => v.subject).filter(Boolean) as string[]])];

  return (
    <div>
      <PageHeader icon={<MonitorPlay />} eyebrow="Бейнесабақтар" title={tab === 'add' ? 'Видео қосу' : 'Менің видеоларым'} subtitle="YouTube бейнелерін сабаққа қосып, платформаның ішінде оқушы қажеттілігіне сай көрсетіңіз"
        actions={<Tabs value={tab} onChange={setTab} tabs={[{ id: 'library', label: 'Менің видеоларым', count: vs.data?.length }, { id: 'add', label: 'Видео қосу' }]} />} />

      {tab === 'add' ? (
        <Card className="p-5 md:p-6"><VideoForm lessons={ls.data || []} defaultLesson={Number(sp.get('lesson')) || null} onSaved={() => { reloadAll(); setTab('library'); }} /></Card>
      ) : (
        <>
          <Card className="p-3 mb-5 grid md:grid-cols-[1fr_200px_160px_auto] gap-2.5">
            <div className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-4" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Атауы, тақырыбы бойынша іздеу…" className="pl-9" aria-label="Іздеу" /></div>
            <Select value={subj} onChange={(e) => setSubj(e.target.value)} aria-label="Пән бойынша сүзу"><option value="">Барлық пән</option>{[...new Set([...SUBJECTS, ...usedSubjects])].map((s) => <option key={s}>{s}</option>)}</Select>
            <Select value={grade} onChange={(e) => setGrade(e.target.value)} aria-label="Сынып бойынша сүзу"><option value="">Барлық сынып</option>{GRADES.map((s) => <option key={s}>{s}</option>)}</Select>
            <Button icon={<Plus size={16} />} onClick={() => setTab('add')}>Видео қосу</Button>
          </Card>
          {list.length === 0 ? (
            <Card><EmptyState illustration="videos" art="🎬" title={vs.data!.length ? 'Сүзгіге сай видео табылмады' : 'Кітапхана әзірге бос'} text={vs.data!.length ? undefined : 'Сабаққа сай YouTube видеосының сілтемесін қосыңыз. Платформа видеоларды өзі іздемейді.'} action={!vs.data!.length && <Button icon={<Plus size={16} />} onClick={() => setTab('add')}>Алғашқы видеоны қосу</Button>} /></Card>
          ) : (
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {list.map((v, i) => {
                const st = STATUS[v.status] || STATUS.unverified;
                const lk = linksOf(v);
                return (
                  <motion.div key={v.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                    <Card hover className="overflow-hidden h-full flex flex-col">
                      <button onClick={() => setOpen(v)} className="block text-left" aria-label={`«${v.title}» ашу`}><VideoThumb id={v.video_id} title={v.title} /></button>
                      <div className="p-4 flex-1 flex flex-col">
                        <div className="flex flex-wrap gap-1 mb-2">{v.subject && <Badge>{v.subject}</Badge>}{v.grade && <Badge color="slate">{v.grade}</Badge>}<Badge color={st[1]}>{st[0]}</Badge></div>
                        <button onClick={() => setOpen(v)} className="text-left font-semibold text-ink leading-snug line-clamp-2 hover:text-brand">{v.title}</button>
                        {v.topic && <p className="text-xs text-ink-3 mt-1 truncate">{v.topic}</p>}
                        <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2 text-2xs text-ink-3">
                          {v.settings.subtitles && <span className="inline-flex items-center gap-1"><Captions size={12} /> Субтитр</span>}
                          {v.settings.segments?.length > 0 && <span className="inline-flex items-center gap-1"><Scissors size={12} /> {v.settings.segments.length} үзіліс</span>}
                          {v.settings.questions?.length > 0 && <span className="inline-flex items-center gap-1"><MessageSquareText size={12} /> {v.settings.questions.length} сұрақ</span>}
                        </div>
                        <div className="mt-3 flex flex-wrap gap-1">
                          {lk.length ? lk.map((l) => <span key={l.id} className="inline-flex items-center gap-1 text-2xs font-medium px-2 py-1 rounded-md bg-lavender-50 text-lavender-700"><BookOpen size={11} /> {l.lesson_title}</span>) : <span className="text-2xs text-ink-4">Сабаққа тіркелмеген</span>}
                        </div>
                        <div className="flex-1" />
                        <div className="flex items-center gap-1 mt-4 pt-3 border-t border-line-soft">
                          <Button size="sm" variant="soft" icon={<LinkIcon size={14} />} onClick={() => setAttach(v)}>Сабаққа қосу</Button>
                          <span className="flex-1" />
                          <IconButton label="Ашу" tone="brand" onClick={() => setOpen(v)}><PlayCircle size={17} /></IconButton>
                          <IconButton label="Өңдеу" onClick={() => setEdit(v)}><Pencil size={16} /></IconButton>
                          <IconButton label="Жою" tone="danger" onClick={() => setDel(v)}><Trash2 size={16} /></IconButton>
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          )}
        </>
      )}

      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.title || ''} subtitle={[open?.subject, open?.grade, open?.topic].filter(Boolean).join(' · ')} wide>
        {open && (
          <div className="space-y-5">
            <YouTubePlayer video={open} onStatus={(s) => updateStatus(open, s)} />
            <div>
              <div className="eyebrow mb-2">Байланысты сабақтар</div>
              {linksOf(open).length ? (
                <ul className="space-y-2">{linksOf(open).map((l) => (
                  <li key={l.id} className="flex items-center gap-3 rounded-xl border border-line p-3">
                    <BookOpen size={16} className="text-lavender-600" /><div className="flex-1 min-w-0"><div className="text-sm font-semibold truncate">{l.lesson_title}</div><div className="text-2xs text-ink-3">{stageLabel(l.stage)}</div></div>
                    <Button size="sm" variant="secondary" onClick={() => nav(`/lessons/${l.lesson_id}/run`)}>Сабақты ашу</Button>
                  </li>
                ))}</ul>
              ) : <p className="text-sm text-ink-3">Әзірге ешбір сабаққа тіркелмеген. <button className="text-brand font-semibold" onClick={() => { setAttach(open); setOpen(null); }}>Сабаққа қосу</button></p>}
            </div>
            <p className="text-2xs text-ink-4">Қосылған: {fmtDate(open.created_at)} · {open.settings.start || open.settings.end ? `Көрсетілетін бөлік: ${fmtTime(open.settings.start)}–${open.settings.end ? fmtTime(open.settings.end) : 'соңы'}` : 'Толық видео'}</p>
          </div>
        )}
      </Modal>

      <Modal open={!!edit} onClose={() => setEdit(null)} title="Видеоны өңдеу" wide="xl">
        {edit && <VideoForm video={edit} lessons={ls.data || []} onCancel={() => setEdit(null)} onSaved={() => { setEdit(null); reloadAll(); }} />}
      </Modal>

      <AttachModal video={attach} lessons={ls.data || []} links={links.data || []} onClose={() => setAttach(null)} onChange={reloadAll} />

      <Confirm open={!!del} title="Видеоны жою" text={`«${del?.title}» кітапханадан және ${del ? linksOf(del).length : 0} сабақтан алынып тасталады. YouTube-тағы видеоға әсер етпейді.`} loading={busy}
        onCancel={() => setDel(null)} onConfirm={async () => { setBusy(true); try { await R.remove('videos', del!.id); toast('success', 'Видео жойылды'); setDel(null); reloadAll(); } catch (e: any) { toast('error', e.message); } finally { setBusy(false); } }} />
    </div>
  );
}

export function AttachModal({ video, lessons, links, onClose, onChange }: { video: Video | null; lessons: Lesson[]; links: LessonVideo[]; onClose: () => void; onChange: () => void }) {
  const toast = useToast();
  const [stage, setStage] = useState<Record<number, string>>({});
  const mine = links.filter((l) => l.video_id === video?.id);
  const add = async (lessonId: number) => {
    try { await R.create('lesson_videos', { lesson_id: lessonId, video_id: video!.id, stage: stage[lessonId] || 'video' }); toast('success', 'Видео сабаққа қосылды'); onChange(); }
    catch (e: any) { toast('error', e.message); }
  };
  const remove = async (id: number) => { try { await R.remove('lesson_videos', id); toast('success', 'Сабақтан алынды'); onChange(); } catch (e: any) { toast('error', e.message); } };
  const move = async (l: LessonVideo, s: string) => { try { await R.update('lesson_videos', l.id, { stage: s }); onChange(); } catch (e: any) { toast('error', e.message); } };
  return (
    <Modal open={!!video} onClose={onClose} title="Сабаққа қосу" subtitle={video?.title} wide>
      {video && (lessons.length === 0 ? <EmptyState compact art="📅" title="Сабақ жоқ" text="Алдымен сабақ құрыңыз." /> : (
        <ul className="space-y-2">
          {lessons.map((l) => {
            const link = mine.find((m) => m.lesson_id === l.id);
            return (
              <li key={l.id} className={`flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border p-3 ${link ? 'border-brand-200 bg-brand-25' : 'border-line'}`}>
                <div className="flex-1 min-w-0"><div className="text-sm font-semibold truncate">{l.title}</div><div className="text-2xs text-ink-3">{l.subject} · {l.grade}</div></div>
                <div className="w-full sm:w-60"><Select value={link ? link.stage : stage[l.id] || 'video'} onChange={(e) => (link ? move(link, e.target.value) : setStage({ ...stage, [l.id]: e.target.value }))} aria-label="Кезең">{VIDEO_STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</Select></div>
                {link ? <Button size="sm" variant="secondary" icon={<X size={14} />} onClick={() => remove(link.id)}>Алып тастау</Button> : <Button size="sm" icon={<Plus size={14} />} onClick={() => add(l.id)}>Қосу</Button>}
              </li>
            );
          })}
        </ul>
      ))}
      {video?.status === 'embed_disabled' && <p className="mt-4 text-xs text-gold-600 flex gap-1.5"><AlertTriangle size={14} /> Бұл видеоны платформада ойнатуға тыйым салынған — сабақта тек YouTube сілтемесі көрсетіледі.</p>}
    </Modal>
  );
}
