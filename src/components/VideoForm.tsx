import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Link2, CheckCircle2, AlertTriangle, Loader2, Plus, Trash2, Captions, Scissors, MessageSquareText, Image as ImageIcon, Clapperboard as Youtube, HelpCircle } from 'lucide-react';
import { get, R, Video, VideoSettings, Lesson, VideoQuestion } from '../lib/api';
import { useToast } from '../lib/app';
import { parseYouTube, fmtTime, parseTime, DEFAULT_VIDEO_SETTINGS, VIDEO_STAGES } from '@shared/youtube.js';
import { Button, Field, Input, Select, Textarea, Toggle, Card } from './ui';
import { VideoThumb } from './YouTubePlayer';

export const SUBJECTS = ['Әдебиеттік оқу', 'Қазақ тілі', 'Математика', 'Жаратылыстану', 'Дүниетану', 'Ағылшын тілі', 'Орыс тілі', 'Музыка', 'Көркем еңбек', 'Цифрлық сауаттылық'];
export const GRADES = ['1-сынып', '2-сынып', '3-сынып', '4-сынып'];

type Check = { status: string; message: string; title?: string; author?: string } | null;

export function VideoForm({ video, lessons, onSaved, onCancel, defaultLesson }: { video?: Video | null; lessons: Lesson[]; onSaved: (v: Video) => void; onCancel?: () => void; defaultLesson?: number | null }) {
  const toast = useToast();
  const [f, setF] = useState({ title: '', url: '', subject: 'Әдебиеттік оқу', grade: '3-сынып', topic: '', description: '' });
  const [st, setSt] = useState<VideoSettings>({ ...(DEFAULT_VIDEO_SETTINGS as VideoSettings) });
  const [range, setRange] = useState({ start: '', end: '' });
  const [segInput, setSegInput] = useState('');
  const [lessonId, setLessonId] = useState<number | ''>(defaultLesson ?? '');
  const [stage, setStage] = useState('video');
  const [check, setCheck] = useState<Check>(null);
  const [checking, setChecking] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (video) {
      setF({ title: video.title, url: video.url, subject: video.subject || '', grade: video.grade || '', topic: video.topic || '', description: video.description || '' });
      setSt({ ...(DEFAULT_VIDEO_SETTINGS as VideoSettings), ...video.settings });
      setRange({ start: video.settings.start ? fmtTime(video.settings.start) : '', end: video.settings.end ? fmtTime(video.settings.end) : '' });
      setCheck(video.status !== 'unverified' ? { status: video.status, message: '' } : null);
    }
  }, [video?.id]); // eslint-disable-line

  const parsed = useMemo(() => (f.url ? parseYouTube(f.url) : null), [f.url]);
  const id = parsed && parsed.ok ? parsed.id : null;

  const runCheck = async () => {
    if (!parsed?.ok) return;
    setChecking(true);
    try {
      const r = await get(`/api/videos/check?url=${encodeURIComponent(f.url)}`);
      setCheck(r);
      if (r.title && !f.title.trim()) setF((x) => ({ ...x, title: r.title }));
      if (r.start && !range.start) setRange((x) => ({ ...x, start: fmtTime(r.start) }));
    } catch (e: any) { setCheck({ status: 'error', message: e.message }); } finally { setChecking(false); }
  };
  // Сілтеме енгізілгенде автоматты тексеру
  useEffect(() => { setCheck(null); if (!id) return; const t = setTimeout(runCheck, 500); return () => clearTimeout(t); }, [id]); // eslint-disable-line

  const addSegment = () => {
    const t = parseTime(segInput);
    if (!t) return toast('error', 'Уақытты 1:30 түрінде енгізіңіз');
    if (!st.segments.includes(t)) setSt({ ...st, segments: [...st.segments, t].sort((a, b) => a - b) });
    setSegInput('');
  };
  const setQ = (i: number, patch: Partial<VideoQuestion>) => setSt({ ...st, questions: st.questions.map((q, k) => (k === i ? { ...q, ...patch } : q)) });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (!parsed?.ok) er.url = parsed ? (parsed as any).error : 'YouTube сілтемесін енгізіңіз';
    if (f.title.trim().length < 2) er.title = 'Видео атауын енгізіңіз';
    const start = parseTime(range.start), end = parseTime(range.end);
    if (range.end && end <= start) er.end = 'Аяқталу уақыты басталудан кейін болуы керек';
    const badQ = st.questions.findIndex((q) => !q.q.trim());
    if (badQ >= 0) er.questions = `${badQ + 1}-сұрақтың мәтіні бос`;
    setErrors(er);
    if (Object.keys(er).length) return toast('error', 'Форманы тексеріңіз');
    setBusy(true);
    try {
      const body = { ...f, settings: { ...st, start, end }, status: check && ['ok', 'embed_disabled', 'unavailable'].includes(check.status) ? check.status : 'unverified' };
      const v = video ? await R.update<Video>('videos', video.id, body) : await R.create<Video>('videos', body);
      if (!video && lessonId) {
        try { await R.create('lesson_videos', { lesson_id: lessonId, video_id: v.id, stage }); } catch (e: any) { toast('error', e.message); }
      }
      toast('success', video ? 'Видео жаңартылды' : lessonId ? 'Видео қосылып, сабаққа тіркелді' : 'Видео кітапханаға қосылды');
      onSaved(v);
    } catch (e: any) { toast('error', e.message); } finally { setBusy(false); }
  };

  const statusView = () => {
    if (!f.url) return null;
    if (!parsed?.ok) return <p className="flex items-center gap-1.5 text-xs text-danger mt-1.5"><AlertTriangle size={13} /> {(parsed as any)?.error}</p>;
    if (checking) return <p className="flex items-center gap-1.5 text-xs text-ink-3 mt-1.5"><Loader2 size={13} className="animate-spin" /> YouTube-та тексеріліп жатыр…</p>;
    if (!check) return <p className="flex items-center gap-1.5 text-xs text-success mt-1.5"><CheckCircle2 size={13} /> Видео ID: {id}</p>;
    const ok = check.status === 'ok', warn = check.status === 'unverified';
    return (
      <p className={`flex items-start gap-1.5 text-xs mt-1.5 ${ok ? 'text-success' : warn ? 'text-gold-600' : 'text-danger'}`}>
        {ok ? <CheckCircle2 size={13} className="mt-0.5 shrink-0" /> : <AlertTriangle size={13} className="mt-0.5 shrink-0" />}
        <span>{ok ? `Қолжетімді${check.author ? ` · ${check.author}` : ''}` : check.message} {!ok && <span className="text-ink-4">(ID: {id})</span>}</span>
      </p>
    );
  };

  return (
    <form onSubmit={submit} className="grid lg:grid-cols-[1fr_320px] gap-6" noValidate>
      <div className="space-y-6">
        <section className="space-y-4">
          <h3 className="eyebrow flex items-center gap-1.5"><Youtube size={14} /> Видео туралы</h3>
          <Field label="YouTube сілтемесі" required error={errors.url}>
            <div className="relative">
              <Link2 size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-4" />
              <Input value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} placeholder="https://www.youtube.com/watch?v=…" className="pl-9" inputMode="url" autoComplete="off" />
            </div>
            {statusView()}
          </Field>
          <Field label="Видео атауы" required error={errors.title}><Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Мысалы: «Әке мен бала» әңгімесі бойынша бейнесабақ" /></Field>
          <div className="grid sm:grid-cols-3 gap-3">
            <Field label="Пән"><Select value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })}><option value="">—</option>{SUBJECTS.map((s) => <option key={s}>{s}</option>)}</Select></Field>
            <Field label="Сынып"><Select value={f.grade} onChange={(e) => setF({ ...f, grade: e.target.value })}><option value="">—</option>{GRADES.map((s) => <option key={s}>{s}</option>)}</Select></Field>
            <Field label="Сабақ тақырыбы"><Input value={f.topic} onChange={(e) => setF({ ...f, topic: e.target.value })} placeholder="«Әке мен бала»" /></Field>
          </div>
          <Field label="Сипаттама"><Textarea rows={3} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} placeholder="Видеода не көрсетіледі, сабақта қалай қолданылады" /></Field>
        </section>

        <section className="space-y-2">
          <h3 className="eyebrow flex items-center gap-1.5"><Captions size={14} /> Жеке қажеттілікке бейімдеу</h3>
          <Card className="px-4 divide-y divide-line-soft shadow-none">
            <Toggle on={st.subtitles} onChange={(v) => setSt({ ...st, subtitles: v })} label="Субтитрді қосу" description="YouTube-тан қазақша (болмаса бар тілдегі) субтитрді сұрайды" />
            <Toggle on={st.subtitlesVerified} onChange={(v) => setSt({ ...st, subtitlesVerified: v })} label="Видеода субтитр бар екенін тексердім" description="Белгіленбесе, есту қолдауы бар оқушыға ескерту көрсетіледі" />
            <Toggle on={st.showText} onChange={(v) => setSt({ ...st, showText: v })} label="Видео астында мәтіндік түсіндірме" description="Есту қолдауы бар оқушыға әрқашан көрсетіледі" />
            <Toggle on={st.showPreview} onChange={(v) => setSt({ ...st, showPreview: v })} label="Алдымен көрнекі превью көрсету" />
          </Card>
          <div className="grid sm:grid-cols-2 gap-3 pt-2">
            <Field label="Қысқа сипаттама (оқушыға)"><Input value={st.shortDescription} onChange={(e) => setSt({ ...st, shortDescription: e.target.value })} placeholder="Бір сөйлеммен" /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Басталуы" hint="мм:сс"><Input value={range.start} onChange={(e) => setRange({ ...range, start: e.target.value })} placeholder="0:00" /></Field>
              <Field label="Аяқталуы" hint="бос — соңына дейін" error={errors.end}><Input value={range.end} onChange={(e) => setRange({ ...range, end: e.target.value })} placeholder="3:20" /></Field>
            </div>
          </div>
          <Field label="Мәтіндік түсіндірме" hint="Видеоның мазмұнын қарапайым сөйлемдермен жазыңыз (есту қолдауы үшін маңызды)">
            <Textarea rows={4} value={st.textExplanation} onChange={(e) => setSt({ ...st, textExplanation: e.target.value })} />
          </Field>
        </section>

        <section className="space-y-3">
          <h3 className="eyebrow flex items-center gap-1.5"><Scissors size={14} /> Бөліктер (зейін қолдауы)</h3>
          <p className="text-xs text-ink-3 -mt-1">Видео осы уақыттарда тоқтап, үзіліс немесе сұрақ көрсетеді.</p>
          <div className="flex gap-2">
            <Input value={segInput} onChange={(e) => setSegInput(e.target.value)} placeholder="1:30" className="max-w-[140px]" onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSegment())} />
            <Button type="button" variant="secondary" icon={<Plus size={15} />} onClick={addSegment}>Үзіліс қосу</Button>
          </div>
          {st.segments.length > 0 && (
            <div className="flex flex-wrap gap-1.5">{st.segments.map((s) => (
              <span key={s} className="inline-flex items-center gap-1 h-8 pl-3 pr-1 rounded-lg bg-lavender-50 text-lavender-700 text-sm font-semibold">{fmtTime(s)}
                <button type="button" aria-label="Үзілісті алып тастау" onClick={() => setSt({ ...st, segments: st.segments.filter((x) => x !== s), questions: st.questions.map((q) => (q.at === s ? { ...q, at: null } : q)) })} className="grid place-items-center w-6 h-6 rounded hover:bg-lavender-100"><Trash2 size={12} /></button>
              </span>
            ))}</div>
          )}
        </section>

        <section className="space-y-3">
          <div className="flex items-center justify-between"><h3 className="eyebrow flex items-center gap-1.5"><MessageSquareText size={14} /> Видеоға сұрақтар</h3>
            <Button type="button" size="sm" variant="soft" icon={<Plus size={14} />} onClick={() => setSt({ ...st, questions: [...st.questions, { q: '', options: [], answer: '', at: null }] })}>Сұрақ қосу</Button></div>
          {errors.questions && <p className="text-xs text-danger">{errors.questions}</p>}
          {st.questions.length === 0 && <p className="text-xs text-ink-4">Сұрақтар міндетті емес. Нұсқасыз сұрақ ауызша талқылауға арналады.</p>}
          {st.questions.map((q, i) => (
            <Card key={i} className="p-3.5 shadow-none space-y-2.5">
              <div className="flex gap-2"><span className="grid place-items-center w-7 h-7 rounded-lg bg-brand-50 text-brand text-xs font-bold shrink-0 mt-1.5">{i + 1}</span>
                <Input value={q.q} onChange={(e) => setQ(i, { q: e.target.value })} placeholder="Сұрақ мәтіні" />
                <button type="button" aria-label="Сұрақты жою" onClick={() => setSt({ ...st, questions: st.questions.filter((_, k) => k !== i) })} className="grid place-items-center w-10 h-10 rounded-xl text-ink-4 hover:text-danger hover:bg-danger-50 shrink-0"><Trash2 size={15} /></button></div>
              <div className="grid sm:grid-cols-3 gap-2 pl-9">
                <Input value={(q.options || []).join(', ')} onChange={(e) => setQ(i, { options: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) })} placeholder="Нұсқалар: таға, шие, доп" className="sm:col-span-2" />
                <Select value={q.answer || ''} onChange={(e) => setQ(i, { answer: e.target.value })} aria-label="Дұрыс жауап"><option value="">Дұрыс жауап —</option>{(q.options || []).map((o) => <option key={o}>{o}</option>)}</Select>
                <Select value={q.at ?? ''} onChange={(e) => setQ(i, { at: e.target.value === '' ? null : Number(e.target.value) })} aria-label="Қашан көрсетіледі" className="sm:col-span-3"><option value="">Видео соңында</option>{st.segments.map((s) => <option key={s} value={s}>{fmtTime(s)} үзілісінде</option>)}</Select>
              </div>
            </Card>
          ))}
        </section>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-20 self-start">
        <Card className="overflow-hidden">
          {id ? <VideoThumb id={id} title={f.title || 'Видео'} /> : <div className="aspect-video grid place-items-center bg-line-soft text-ink-4"><ImageIcon size={28} /></div>}
          <div className="p-4"><div className="font-semibold text-ink text-sm line-clamp-2">{f.title || 'Видео атауы'}</div><div className="text-xs text-ink-3 mt-1">{[f.subject, f.grade].filter(Boolean).join(' · ') || 'Пән мен сынып'}</div></div>
        </Card>
        {!video && (
          <Card className="p-4 space-y-3">
            <div className="text-sm font-semibold text-ink">Сабаққа тіркеу <span className="text-ink-4 font-normal">(міндетті емес)</span></div>
            <Select value={lessonId} onChange={(e) => setLessonId(e.target.value ? Number(e.target.value) : '')} aria-label="Сабақ"><option value="">Тек кітапханаға сақтау</option>{lessons.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}</Select>
            {lessonId && <Select value={stage} onChange={(e) => setStage(e.target.value)} aria-label="Сабақ кезеңі">{VIDEO_STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</Select>}
          </Card>
        )}
        <div className="flex gap-2">
          {onCancel && <Button type="button" variant="secondary" onClick={onCancel} className="flex-1">Болдырмау</Button>}
          <Button type="submit" loading={busy} size="lg" className="flex-1" icon={<Plus size={17} />}>{video ? 'Сақтау' : 'Видеоны қосу'}</Button>
        </div>
        <p className="text-2xs text-ink-4 flex gap-1.5"><HelpCircle size={13} className="shrink-0" /> Тек өзіңіз енгізген сілтемелер сақталады. Платформа видеоны автоматты түрде іздемейді және қоспайды.</p>
      </aside>
    </form>
  );
}
