import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, BookOpen, PenSquare, Check, Plus, Save, PlayCircle, School, CalendarClock, Target, MonitorPlay, Link2, Sparkles, Gamepad2, Clapperboard, Users } from 'lucide-react';
import { R, get, Lesson, ClassRow, Video, LessonVideo } from '../lib/api';
import { useData, useToast } from '../lib/app';
import { STORY_META, STORY_SOURCE_TEXT } from '@shared/story.js';
import { VIDEO_STAGES, parseYouTube } from '@shared/youtube.js';
import { Button, Card, Field, Input, Select, Textarea, Stepper, PageSkeleton, ChipGroup, Badge, EmptyState, Notice } from '../components/ui';
import { VideoThumb } from '../components/YouTubePlayer';
import { SUBJECTS, GRADES } from '../components/VideoForm';

const STEPS = [
  { id: 'template', title: 'Үлгі', hint: 'Дайын немесе өз тақырыбыңыз' },
  { id: 'content', title: 'Мазмұн', hint: 'Тақырып, мақсат, мәтін' },
  { id: 'class', title: 'Сынып пен уақыт', hint: 'Кімге, қашан' },
  { id: 'videos', title: 'Бейнесабақтар', hint: 'YouTube видео тіркеу' },
  { id: 'review', title: 'Тексеру', hint: 'Сақтау және бастау' },
];

type Form = { template: 'story' | 'custom'; title: string; subject: string; grade: string; topic: string; story_id: string | null; source_text: string; objective: string; class_id: number | ''; scheduled_at: string };
const storyForm = (): Form => ({ template: 'story', title: `${STORY_META.author} — «${STORY_META.title}»`, subject: STORY_META.subject, grade: STORY_META.grade, topic: `${STORY_META.author} — «${STORY_META.title}»`, story_id: STORY_META.id, source_text: STORY_SOURCE_TEXT, objective: STORY_META.objective, class_id: '', scheduled_at: '' });
const customForm = (): Form => ({ template: 'custom', title: '', subject: 'Әдебиеттік оқу', grade: '3-сынып', topic: '', story_id: null, source_text: '', objective: '', class_id: '', scheduled_at: '' });

export default function LessonWizard() {
  const { id } = useParams();
  const editing = Boolean(id);
  const nav = useNavigate();
  const toast = useToast();
  const classes = useData(() => R.list<ClassRow>('classes'));
  const videos = useData(() => R.list<Video>('videos'));
  const [step, setStep] = useState(editing ? 1 : 0);
  const [f, setF] = useState<Form>(storyForm());
  const [sel, setSel] = useState<Record<number, string>>({}); // video id → stage
  const [orig, setOrig] = useState<LessonVideo[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(!editing);
  const [quick, setQuick] = useState({ url: '', title: '' });
  const [quickBusy, setQuickBusy] = useState(false);

  useEffect(() => {
    if (!editing) return;
    (async () => {
      try {
        const l = await R.one<Lesson>('lessons', id!);
        const lv = await R.list<LessonVideo>('lesson_videos', { lesson_id: id });
        setF({ template: l.story_id ? 'story' : 'custom', title: l.title, subject: l.subject || '', grade: l.grade || '', topic: l.topic || '', story_id: l.story_id || null, source_text: l.source_text || '', objective: l.objective || '', class_id: l.class_id || '', scheduled_at: l.scheduled_at || '' });
        setOrig(lv); setSel(Object.fromEntries(lv.map((x) => [x.video_id, x.stage])));
        setLoaded(true);
      } catch (e: any) { toast('error', e.message); nav('/lessons'); }
    })();
  }, [id]); // eslint-disable-line

  const validate = (s: number) => {
    const er: Record<string, string> = {};
    if (s === 1) {
      if (f.title.trim().length < 3) er.title = 'Сабақ атауын енгізіңіз';
      if (f.topic.trim().length < 2) er.topic = 'Тақырыпты енгізіңіз';
      if (f.template === 'custom' && f.source_text.trim().length < 20) er.source_text = 'AI бейімдеуі үшін мәтін қажет (кемінде 20 таңба)';
    }
    setErrors(er);
    return !Object.keys(er).length;
  };
  const go = (to: number) => { if (to > step && !validate(step)) return; setStep(to); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  const quickAdd = async () => {
    const y: any = parseYouTube(quick.url);
    if (!y.ok) return toast('error', y.error);
    if (quick.title.trim().length < 2) return toast('error', 'Видео атауын енгізіңіз');
    setQuickBusy(true);
    try {
      let status = 'unverified';
      try { status = (await get(`/api/videos/check?url=${encodeURIComponent(quick.url)}`)).status; } catch { /* */ }
      const v = await R.create<Video>('videos', { title: quick.title.trim(), url: quick.url, subject: f.subject, grade: f.grade, topic: f.topic, status, settings: { subtitles: true, showPreview: true } });
      setSel((s) => ({ ...s, [v.id]: 'video' })); setQuick({ url: '', title: '' }); videos.reload();
      toast('success', 'Видео кітапханаға қосылып, сабаққа таңдалды');
    } catch (e: any) { toast('error', e.message); } finally { setQuickBusy(false); }
  };

  const save = async (start: boolean) => {
    if (!validate(1)) { setStep(1); return; }
    setBusy(true);
    try {
      const { template, ...rest } = f;
      const body = { ...rest, class_id: f.class_id || null, scheduled_at: f.scheduled_at || null };
      const l = editing ? await R.update<Lesson>('lessons', Number(id), body) : await R.create<Lesson>('lessons', { ...body, status: 'planned' });
      // Видео байланыстарын синхрондау
      for (const o of orig) if (!(o.video_id in sel)) await R.remove('lesson_videos', o.id);
      let pos = 0;
      for (const [vid, stage] of Object.entries(sel)) {
        const o = orig.find((x) => x.video_id === Number(vid));
        if (!o) await R.create('lesson_videos', { lesson_id: l.id, video_id: Number(vid), stage, position: pos });
        else if (o.stage !== stage) await R.update('lesson_videos', o.id, { stage });
        pos++;
      }
      toast('success', editing ? 'Сабақ жаңартылды' : 'Сабақ құрылды');
      nav(start ? `/lessons/${l.id}/run` : '/lessons');
    } catch (e: any) { toast('error', e.message); } finally { setBusy(false); }
  };

  const cls = classes.data?.find((c) => c.id === f.class_id);
  const selectedVideos = useMemo(() => (videos.data || []).filter((v) => v.id in sel), [videos.data, sel]);
  if (!loaded || classes.loading) return <PageSkeleton />;

  return (
    <div className="max-w-5xl">
      <button onClick={() => nav('/lessons')} className="inline-flex items-center gap-1 text-sm text-ink-3 hover:text-ink mb-4"><ArrowLeft size={16} /> Сабақтар</button>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 mb-6">
        <div><div className="eyebrow">{editing ? 'Сабақты өңдеу' : 'Жаңа сабақ'}</div><h1 className="text-2xl font-bold tracking-tight">{f.title || 'Сабақ құру шебері'}</h1></div>
        <div className="text-sm text-ink-3">{step + 1}-қадам / {STEPS.length}</div>
      </div>
      <Card className="p-4 md:p-5 mb-5"><Stepper steps={STEPS} current={step} onStep={(i) => (i < step || validate(step)) && setStep(i)} /></Card>

      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.2 }}>
          {step === 0 && (
            <div className="grid md:grid-cols-2 gap-4">
              {[
                { t: 'story' as const, title: '«Әке мен бала» дайын сабағы', text: 'Ыбырай Алтынсарин әңгімесі: анимация, 12 ойын, AI мұғалім және өзіндік жұмыс дайын.', icon: BookOpen, feats: [[Clapperboard, 'Анимация'], [Gamepad2, '12 ойын'], [Sparkles, 'AI бейімдеу']], grad: 'from-brand to-lavender' },
                { t: 'custom' as const, title: 'Өз тақырыбым', text: 'Кез келген пән бойынша мәтінді өзіңіз енгізесіз, AI оны әр оқушыға бейімдейді.', icon: PenSquare, feats: [[Sparkles, 'AI бейімдеу'], [MonitorPlay, 'Бейнесабақ'], [Target, 'Өзіндік жұмыс']], grad: 'from-navy to-brand' },
              ].map((o) => {
                const on = f.template === o.t;
                return (
                  <motion.button key={o.t} type="button" whileHover={{ y: -3 }} onClick={() => setF(o.t === 'story' ? storyForm() : customForm())} aria-pressed={on}
                    className={`relative text-left rounded-3xl overflow-hidden border-2 bg-white transition ${on ? 'border-brand shadow-lift' : 'border-line hover:border-brand-200'}`}>
                    <div className={`h-28 bg-gradient-to-br ${o.grad} relative`}>
                      <div className="absolute -right-6 -bottom-10 w-40 h-40 rounded-full bg-white/10" />
                      <span className="absolute left-5 bottom-4 grid place-items-center w-12 h-12 rounded-2xl bg-white/15 text-white backdrop-blur"><o.icon size={24} /></span>
                      <span className={`absolute right-4 top-4 grid place-items-center w-7 h-7 rounded-full border-2 ${on ? 'bg-white border-white text-brand' : 'border-white/60'}`}>{on && <Check size={15} strokeWidth={3} />}</span>
                    </div>
                    <div className="p-5">
                      <div className="font-semibold text-ink text-[16px]">{o.title}</div>
                      <p className="text-sm text-ink-3 mt-1">{o.text}</p>
                      <div className="flex flex-wrap gap-1.5 mt-4">{o.feats.map(([I, t]: any) => <span key={t} className="inline-flex items-center gap-1 text-2xs font-semibold px-2 py-1 rounded-md bg-brand-25 text-brand-700"><I size={12} /> {t}</span>)}</div>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          )}

          {step === 1 && (
            <Card className="p-5 md:p-6 space-y-5">
              <div className="grid md:grid-cols-2 gap-4">
                <Field label="Сабақ атауы" required error={errors.title}><Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Мысалы: Табиғаттағы су айналымы" /></Field>
                <Field label="Тақырып" required error={errors.topic}><Input value={f.topic} onChange={(e) => setF({ ...f, topic: e.target.value })} /></Field>
              </div>
              <Field label="Пән"><ChipGroup options={SUBJECTS.slice(0, 6).map((s) => ({ id: s, label: s }))} value={f.subject} onChange={(v) => setF({ ...f, subject: v })} /></Field>
              <Field label="Сынып деңгейі"><ChipGroup options={GRADES.map((s) => ({ id: s, label: s }))} value={f.grade} onChange={(v) => setF({ ...f, grade: v })} /></Field>
              <Field label="Оқу мақсаты" hint="Оқушы сабақ соңында не істей алуы керек?"><Input value={f.objective} onChange={(e) => setF({ ...f, objective: e.target.value })} /></Field>
              <Field label="Түпнұсқа мәтін" required={f.template === 'custom'} error={errors.source_text} hint={f.template === 'story' ? 'Әдепкі бойынша бейімделген баяндау тұр. Оқулықтағы түпнұсқа мәтінді қойсаңыз, AI соған сүйенеді.' : 'AI тек осы мәтінге сүйеніп бейімдейді, фактілерді ойдан қоспайды.'}>
                <Textarea rows={7} value={f.source_text} onChange={(e) => setF({ ...f, source_text: e.target.value })} />
              </Field>
            </Card>
          )}

          {step === 2 && (
            <Card className="p-5 md:p-6 space-y-5">
              <div>
                <div className="text-[13px] font-semibold text-ink-2 mb-2">Сынып</div>
                {classes.data!.length === 0 ? <Notice title="Сынып жоқ">Сабақты сыныпсыз сақтауға болады. Сынып құру үшін «Менің сыныбым» бөліміне өтіңіз.</Notice> : (
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {[{ id: '' as const, name: 'Сыныпсыз', grade: 'Кез келген оқушымен', student_count: undefined }, ...classes.data!].map((c: any) => {
                      const on = f.class_id === c.id;
                      return (
                        <button key={c.id || 'none'} type="button" onClick={() => setF({ ...f, class_id: c.id })} aria-pressed={on}
                          className={`flex items-center gap-3 p-3.5 rounded-2xl border-2 text-left transition ${on ? 'border-brand bg-brand-25' : 'border-line bg-white hover:border-brand-200'}`}>
                          <span className={`grid place-items-center w-10 h-10 rounded-xl ${on ? 'bg-brand text-white' : 'bg-line-soft text-ink-3'}`}>{c.id ? <School size={18} /> : <Users size={18} />}</span>
                          <span className="min-w-0"><span className="block text-sm font-semibold text-ink truncate">{c.name}</span><span className="block text-2xs text-ink-3">{c.grade}{c.student_count !== undefined ? ` · ${c.student_count} оқушы` : ''}</span></span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              <Field label="Күні мен уақыты" hint="Басты беттегі «Алдағы сабақтар» тізімінде көрсетіледі"><div className="relative max-w-xs"><CalendarClock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-4" /><Input type="datetime-local" value={f.scheduled_at || ''} onChange={(e) => setF({ ...f, scheduled_at: e.target.value })} className="pl-9" /></div></Field>
            </Card>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <Card className="p-5">
                <div className="flex items-center gap-2 mb-3"><Link2 size={16} className="text-brand" /><span className="text-sm font-semibold">Жаңа YouTube видеосын қосу</span></div>
                <div className="grid md:grid-cols-[1.4fr_1fr_auto] gap-2.5">
                  <Input value={quick.url} onChange={(e) => setQuick({ ...quick, url: e.target.value })} placeholder="https://youtu.be/…" aria-label="YouTube сілтемесі" />
                  <Input value={quick.title} onChange={(e) => setQuick({ ...quick, title: e.target.value })} placeholder="Видео атауы" aria-label="Видео атауы" />
                  <Button icon={<Plus size={16} />} loading={quickBusy} onClick={quickAdd}>Видеоны қосу</Button>
                </div>
                {quick.url && !(parseYouTube(quick.url) as any).ok && <p className="text-xs text-danger mt-1.5">{(parseYouTube(quick.url) as any).error}</p>}
                <p className="text-2xs text-ink-4 mt-2">Субтитр, үзілістер мен сұрақтарды кейін «Бейнесабақтар» бөлімінде баптауға болады.</p>
              </Card>
              <Card className="p-5">
                <div className="flex items-center justify-between mb-3"><span className="text-sm font-semibold">Кітапханадан таңдау</span><Badge color="violet">{Object.keys(sel).length} таңдалды</Badge></div>
                {videos.data?.length ? (
                  <div className="grid sm:grid-cols-2 gap-3">
                    {videos.data.map((v) => {
                      const on = v.id in sel;
                      return (
                        <div key={v.id} className={`flex gap-3 p-2.5 rounded-2xl border-2 transition ${on ? 'border-brand bg-brand-25' : 'border-line'}`}>
                          <button type="button" onClick={() => setSel((s) => { const n = { ...s }; if (on) delete n[v.id]; else n[v.id] = 'video'; return n; })} aria-pressed={on} className="relative w-32 shrink-0 rounded-xl overflow-hidden">
                            <VideoThumb id={v.video_id} title={v.title} />
                            {on && <span className="absolute top-1.5 right-1.5 grid place-items-center w-6 h-6 rounded-full bg-brand text-white"><Check size={13} strokeWidth={3} /></span>}
                          </button>
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-semibold line-clamp-2">{v.title}</div>
                            <div className="text-2xs text-ink-3 mt-0.5">{[v.subject, v.grade].filter(Boolean).join(' · ')}</div>
                            {on ? <div className="mt-2"><Select value={sel[v.id]} onChange={(e) => setSel({ ...sel, [v.id]: e.target.value })} aria-label="Сабақ кезеңі" className="!h-9 !text-xs">{VIDEO_STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</Select></div>
                              : <button type="button" onClick={() => setSel({ ...sel, [v.id]: 'video' })} className="mt-2 text-xs font-semibold text-brand">+ Сабаққа таңдау</button>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : <EmptyState compact art="🎬" title="Кітапхана бос" text="Жоғарыда сілтеме енгізіп, видео қосыңыз. Видео міндетті емес." />}
              </Card>
            </div>
          )}

          {step === 4 && (
            <div className="grid lg:grid-cols-[1fr_320px] gap-4">
              <Card className="p-5 md:p-6">
                <Badge color={f.template === 'story' ? 'violet' : 'blue'}>{f.template === 'story' ? 'Дайын сабақ үлгісі' : 'Өз тақырыбы'}</Badge>
                <h2 className="text-xl font-bold mt-3">{f.title}</h2>
                <p className="text-sm text-ink-3">{f.subject} · {f.grade} · {cls?.name || 'Сыныпсыз'}</p>
                {f.objective && <p className="mt-4 text-sm text-ink-2 flex gap-2"><Target size={16} className="text-brand shrink-0 mt-0.5" /> {f.objective}</p>}
                <div className="eyebrow mt-6 mb-2">Сабақ құрылымы</div>
                <ol className="grid sm:grid-cols-2 gap-1.5 text-sm">
                  {['AI мұғалім сәлемдесуі', 'Жеке бейімделген мәтін', `Бейнесабақ${selectedVideos.length ? ` (${selectedVideos.length})` : ' — видео жоқ'}`, f.template === 'story' ? 'Анимациялық әңгіме' : 'Анимация — тек «Әке мен бала»', 'Интерактивті жаттығулар', 'Өзіндік жұмыс', 'Кері байланыс және нәтиже'].map((t, i) => (
                    <li key={t} className="flex items-center gap-2 rounded-xl bg-page px-3 py-2"><span className="grid place-items-center w-6 h-6 rounded-md bg-white text-brand text-xs font-bold">{i + 1}</span>{t}</li>
                  ))}
                </ol>
              </Card>
              <div className="space-y-3">
                <Card className="p-4">
                  <div className="text-sm font-semibold mb-2">Тіркелген видеолар</div>
                  {selectedVideos.length ? <ul className="space-y-2">{selectedVideos.map((v) => <li key={v.id} className="flex items-center gap-2 text-xs"><MonitorPlay size={14} className="text-lavender-600 shrink-0" /><span className="flex-1 truncate">{v.title}</span><span className="text-ink-4">{VIDEO_STAGES.find((s) => s.id === sel[v.id])?.label.split(' ')[0]}</span></li>)}</ul> : <p className="text-xs text-ink-4">Жоқ</p>}
                </Card>
                <Button size="lg" className="w-full" icon={<PlayCircle size={18} />} loading={busy} onClick={() => save(true)}>Сақтап, сабақты бастау</Button>
                <Button size="lg" variant="secondary" className="w-full" icon={<Save size={17} />} disabled={busy} onClick={() => save(false)}>{editing ? 'Өзгерістерді сақтау' : 'Тек сақтау'}</Button>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {step < 4 && (
        <div className="flex justify-between mt-6">
          <Button variant="secondary" icon={<ArrowLeft size={16} />} disabled={step === 0} onClick={() => go(step - 1)}>Артқа</Button>
          <Button iconRight={<ArrowRight size={16} />} onClick={() => go(step + 1)}>Келесі: {STEPS[step + 1].title}</Button>
        </div>
      )}
    </div>
  );
}
