import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Sparkles, Save, Wand2, Star, BarChart3, Coffee } from 'lucide-react';
import { R, post, Lesson, Student, MaterialContent, Task, Video, LessonVideo } from '../lib/api';
import { useData, useToast } from '../lib/app';
import { LESSON_STAGES, TEACHER_LINES, STORY_META, VOCABULARY, PRAISE } from '@shared/story.js';
import { presentationFor, describePresentation } from '@shared/needs.js';
import { Button, Card, PageSkeleton, ErrorState, Badge, SourceBadge, Textarea } from '../components/ui';
import { AITeacher } from '../components/AITeacher';
import { StoryPlayer, modesFromPresentation } from '../components/StoryPlayer';
import { Avatar, NeedsSelector, MaterialView, AssignmentRunner, EmotionPicker, EMOTIONS } from '../components/Learning';
import { GAMES } from '../games/games';
import { GameShell, Confetti } from '../games/GameShell';
import { YouTubePlayer } from '../components/YouTubePlayer';
import { sound } from '../lib/sound';
import { VIDEO_STAGES } from '@shared/youtube.js';
import { MonitorPlay, Plus } from 'lucide-react';
import { EmptyState } from '../components/ui';

export function recommendGames(p: any) {
  const ids: string[] = [];
  if (p.oneAtATime || p.stepByStep) ids.push('magic-chest');
  if (p.pictures) ids.push('pictures-talk', 'odd-one');
  if (p.yesNo) ids.push('save-hero', 'treasure');
  if (p.noDrag || p.largeButtons) ids.push('time-travel');
  if (p.syllables || p.keywords) ids.push('hidden-word');
  ids.push('time-travel', 'match-world', 'detective', 'magic-chest');
  return [...new Set(ids)].slice(0, 3).map((id) => GAMES.find((g) => g.id === id)!);
}

export default function LessonPlayer() {
  const { id } = useParams();
  const [sp, setSp] = useSearchParams();
  const nav = useNavigate();
  const toast = useToast();
  const lesson = useData(() => R.one<Lesson>('lessons', id!), [id]);
  const students = useData(() => R.list<Student>('students'));
  const lvids = useData(() => Promise.all([R.list<LessonVideo>('lesson_videos', { lesson_id: id }), R.list<Video>('videos')]), [id]);
  const [attachOpen, setAttachOpen] = useState(false);
  const [stage, setStage] = useState(0);
  const studentId = Number(sp.get('student')) || null;
  const student = students.data?.find((s) => s.id === studentId) || null;
  const [needs, setNeeds] = useState<string[]>([]);
  const [supports, setSupports] = useState<string[]>([]);
  const p = useMemo(() => presentationFor(supports, needs), [supports, needs]);
  const [session, setSession] = useState({ correct: 0, total: 0, games: [] as string[], work: null as null | { correct: number; total: number }, emotion: '' });

  useEffect(() => { if (student) { setNeeds(student.needs); setSupports(student.supports); } }, [student?.id]); // eslint-disable-line
  useEffect(() => { if (lesson.data && lesson.data.status === 'planned' && student) R.update('lessons', lesson.data.id, { status: 'active' }).catch(() => {}); }, [lesson.data?.id, student?.id]); // eslint-disable-line

  if (lesson.loading || students.loading) return <PageSkeleton />;
  if (lesson.error || !lesson.data) return <ErrorState text={lesson.error || 'Сабақ табылмады'} onRetry={lesson.reload} />;
  const L = lesson.data;
  const st = LESSON_STAGES[stage];
  const isStory = Boolean(L.story_id) || /әке мен бала/i.test(L.topic || '');
  const go = (d: number) => { setStage((s) => Math.max(0, Math.min(LESSON_STAGES.length - 1, s + d))); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const addScore = (c: number, t: number, extra: Partial<typeof session> = {}) => setSession((s) => ({ ...s, correct: s.correct + c, total: s.total + t, ...extra }));

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center justify-between gap-3 mb-4">
        <Link to="/lessons" className="inline-flex items-center gap-1 text-sm text-ink-3 hover:text-ink"><ArrowLeft size={16} /> Сабақтар</Link>
        {student && <div className="flex items-center gap-2 text-sm"><Avatar s={student} size={32} /><b className="text-ink">{student.full_name}</b></div>}
      </div>
      <Card className="p-4 mb-5">
        <div className="flex items-center justify-between mb-3"><h1 className="font-bold text-ink text-lg md:text-xl">{L.title}</h1><span className="text-sm text-ink-3">{stage + 1}/{LESSON_STAGES.length}</span></div>
        <ol className="flex gap-1.5 overflow-x-auto scrollbar-thin pb-1">
          {LESSON_STAGES.map((s, i) => (
            <li key={s.id} className="flex-1 min-w-[72px]">
              <button onClick={() => setStage(i)} disabled={!student && i > 2} className="w-full text-left group disabled:opacity-40">
                <div className={`h-2 rounded-full transition ${i < stage ? 'bg-success' : i === stage ? 'bg-brand' : 'bg-line'}`} />
                <div className={`text-[11px] mt-1.5 leading-tight ${i === stage ? 'text-ink font-bold' : 'text-ink-4'}`}>{s.title}</div>
              </button>
            </li>
          ))}
        </ol>
      </Card>

      <AnimatePresence mode="wait">
        <motion.div key={st.id} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.25 }}>
          {st.id !== 'results' && (
            <Card className="p-4 md:p-5 mb-5 bg-gradient-to-r from-white to-brand-50/60">
              <AITeacher line={st.id === 'intro' ? TEACHER_LINES.greet : (TEACHER_LINES as any)[st.id] || ''} compact={st.id !== 'intro'} />
            </Card>
          )}

          {(() => {
            const [links, all] = lvids.data || [[], []];
            const here = (links as LessonVideo[]).filter((l) => l.stage === st.id).map((l) => (all as Video[]).find((v) => v.id === l.video_id)).filter(Boolean) as Video[];
            if (st.id === 'video' && !here.length) return (
              <Card className="mb-5"><EmptyState art="🎬" title="Бұл сабаққа бейнесабақ тіркелмеген" text="Кітапханадағы YouTube видеосын осы сабаққа қосуға болады. Кезең міндетті емес — келесі кезеңге өтуге болады." action={<Button variant="soft" icon={<Plus size={16} />} onClick={() => setAttachOpen(true)}>Видео тіркеу</Button>} /></Card>
            );
            return here.map((v) => (
              <Card key={v.id} className="p-4 md:p-5 mb-5">
                <div className="flex items-center gap-2 mb-3"><MonitorPlay size={16} className="text-lavender-600" /><span className="text-sm font-semibold">{v.title}</span><Badge color="violet">{VIDEO_STAGES.find((x) => x.id === st.id)?.label}</Badge></div>
                <YouTubePlayer video={v} hearing={needs.includes('hearing')} attention={needs.includes('focus')} />
              </Card>
            ));
          })()}

          {st.id === 'intro' && (
            <Card className="p-6">
              <h2 className="font-bold text-ink text-lg mb-3">Бүгінгі сабақ жоспары</h2>
              <ol className="grid sm:grid-cols-3 gap-2">{LESSON_STAGES.map((s, i) => <li key={s.id} className="rounded-xl bg-page px-3 py-2 text-sm"><b className="text-brand">{i + 1}.</b> {s.title}</li>)}</ol>
              {p.schedulePreview && <p className="text-xs text-success mt-3">✓ Сабақ құрылымы алдын ала көрсетілді (болжамды құрылым қолдауы)</p>}
            </Card>
          )}

          {st.id === 'topic' && (
            <Card className="p-6 grid md:grid-cols-[1fr_280px] gap-6">
              <div>
                <Badge>{L.subject} · {L.grade}</Badge>
                <h2 className="text-2xl font-bold text-ink mt-3">{isStory ? `«${STORY_META.title}»` : L.topic}</h2>
                {isStory && <p className="text-ink-3">Автор: {STORY_META.author}</p>}
                <p className="mt-4 text-ink-2"><b>Сабақ мақсаты:</b> {L.objective || STORY_META.objective}</p>
                {isStory && <p className="mt-2 text-ink-2"><b>Негізгі ой:</b> {STORY_META.mainIdea}</p>}
              </div>
              {isStory && <div className="rounded-2xl bg-brand-50 p-4"><div className="font-bold text-ink mb-2">Жаңа сөздер</div><ul className="space-y-1.5 text-sm">{VOCABULARY.slice(0, 5).map((v) => <li key={v.word}><b className="text-brand">{v.word}</b> — {v.meaning}</li>)}</ul></div>}
            </Card>
          )}

          {st.id === 'needs' && (
            <Card className="p-6">
              {!student ? (
                <div>
                  <h2 className="font-bold text-ink text-lg mb-3">Оқушыны таңдаңыз</h2>
                  <div className="grid sm:grid-cols-2 gap-2">{(students.data || []).filter((s) => !L.class_id || s.class_id === L.class_id).map((s) => (
                    <button key={s.id} onClick={() => { sp.set('student', String(s.id)); setSp(sp, { replace: true }); }} className="flex items-center gap-3 rounded-2xl border-2 border-line p-3 hover:border-brand text-left"><Avatar s={s} /><span className="font-semibold text-ink">{s.full_name}</span></button>
                  ))}</div>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
                    <div><h2 className="font-bold text-ink text-lg">{student.full_name} — оқу қажеттіліктері</h2><p className="text-sm text-ink-3">Осы сабаққа арналған бейімдеулер. Өзгерістерді профильге де сақтауға болады.</p></div>
                    <Button variant="secondary" size="sm" icon={<Save size={15} />} onClick={async () => { try { await R.update('students', student.id, { needs, supports }); toast('success', 'Профильге сақталды'); students.reload(); } catch (e: any) { toast('error', e.message); } }}>Профильге сақтау</Button>
                  </div>
                  <NeedsSelector needs={needs} supports={supports} onChange={(n, s) => { setNeeds(n); setSupports(s); }} />
                </>
              )}
            </Card>
          )}

          {st.id === 'adapt' && student && <AdaptStage lesson={L} student={student} needs={needs} supports={supports} p={p} />}

          {st.id === 'story' && (
            isStory ? <Card className="p-4 md:p-6"><StoryPlayer initialModes={modesFromPresentation(p)} silent={p.silent} /></Card>
              : <Card className="p-6 text-ink-3">Бұл сабақта анимациялық әңгіме жоқ. Анимация «Әке мен бала» сабағына арналған. Келесі кезеңге өтіңіз.</Card>
          )}

          {st.id === 'games' && student && <GamesStage p={p} student={student} lessonId={L.id} onResult={(g, r) => addScore(r.correct, r.total, { games: [...session.games, g] })} done={session.games} />}

          {st.id === 'work' && student && <WorkStage lesson={L} student={student} needs={needs} supports={supports} p={p} onDone={(r) => addScore(r.correct, r.total, { work: r })} done={session.work} />}

          {st.id === 'feedback' && student && <FeedbackStage student={student} lessonId={L.id} p={p} onDone={(e) => setSession((s) => ({ ...s, emotion: e }))} done={session.emotion} />}

          {st.id === 'results' && student && <ResultsStage lesson={L} student={student} session={session} p={p} />}
        </motion.div>
      </AnimatePresence>

      <AttachModalWrap open={attachOpen} onClose={() => setAttachOpen(false)} lessonId={L.id} onChange={lvids.reload} />
      {p.breaks && stage > 2 && stage < 8 && <div className="mt-4 rounded-2xl bg-success-50 text-success text-sm px-4 py-3 flex items-center gap-2"><Coffee size={16} /> Қысқа үзіліс уақыты: орныңнан тұрып, 1 минут демал.</div>}
      <div className="flex justify-between mt-6">
        <Button variant="secondary" icon={<ArrowLeft size={16} />} disabled={stage === 0} onClick={() => go(-1)}>Артқа</Button>
        {stage < LESSON_STAGES.length - 1 ? (
          <Button icon={<ArrowRight size={16} />} disabled={!student && stage >= 2} onClick={() => go(1)}>{LESSON_STAGES[stage + 1].title}</Button>
        ) : <Button variant="success" icon={<BarChart3 size={16} />} onClick={() => nav(`/analytics?student=${student?.id}`)}>Аналитиканы көру</Button>}
      </div>
    </div>
  );
}

function AdaptStage({ lesson, student, needs, supports, p }: { lesson: Lesson; student: Student; needs: string[]; supports: string[]; p: any }) {
  const toast = useToast();
  const [gen, setGen] = useState<{ content: MaterialContent; source: string; model?: string; generation_id?: string; notice?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<number | null>(null);
  const existing = useData(() => R.list('materials', { student_id: student.id, lesson_id: lesson.id }), [student.id]);
  useEffect(() => { const m = existing.data?.[0]; if (m && !gen) { setGen({ content: m.content, source: m.source, model: m.model }); setSaved(m.id); } }, [existing.data]); // eslint-disable-line
  const generate = async () => {
    setBusy(true);
    try {
      const r = await post('/api/ai/adapt', { student_id: student.id, lesson_id: lesson.id, topic: lesson.topic, subject: lesson.subject, grade: lesson.grade, needs, supports, formats: ['adapted', 'syllables', 'vocabulary', 'questions', 'visual'] });
      setGen(r); setSaved(null);
      if (r.notice) toast('info', r.notice);
    } catch (e: any) { toast('error', e.message); } finally { setBusy(false); }
  };
  const save = async () => {
    if (!gen) return;
    try {
      const m = await R.create('materials', { student_id: student.id, lesson_id: lesson.id, title: `${lesson.topic} — ${student.full_name}`, subject: lesson.subject, grade: lesson.grade, topic: lesson.topic, needs, supports, formats: [], content: gen.content, assigned: 1, generation_id: gen.generation_id });
      setSaved(m.id); toast('success', 'Материал сақталып, оқушыға тағайындалды');
    } catch (e: any) { toast('error', e.message); }
  };
  return (
    <Card className="p-5 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="font-bold text-ink text-lg">Жеке бейімделген мәтін</h2>
          <div className="flex flex-wrap gap-1 mt-1">{describePresentation(p).slice(0, 6).map((d: string) => <Badge key={d}>{d}</Badge>)}</div>
        </div>
        <div className="flex gap-2">
          {gen && <SourceBadge source={gen.source} model={gen.model} />}
          <Button icon={<Wand2 size={16} />} loading={busy} variant={gen ? 'secondary' : 'primary'} onClick={generate}>{gen ? 'Қайта генерациялау' : 'AI арқылы генерациялау'}</Button>
          {gen && <Button variant={saved ? 'soft' : 'success'} icon={saved ? <Check size={16} /> : <Save size={16} />} disabled={!!saved} onClick={save}>{saved ? 'Сақталды' : 'Сақтау'}</Button>}
        </div>
      </div>
      {busy && <div className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="h-24 rounded-2xl bg-line-soft animate-pulse" />)}</div>}
      {!busy && !gen && <div className="text-center py-10 text-ink-3"><Sparkles className="mx-auto text-brand mb-2" size={36} />Оқушының профилі мен таңдалған бейімдеулер AI-ға жіберіледі.</div>}
      {!busy && gen && <MaterialView content={gen.content} presentation={p} />}
    </Card>
  );
}

function GamesStage({ p, student, lessonId, onResult, done }: { p: any; student: Student; lessonId: number; onResult: (g: string, r: { correct: number; total: number }) => void; done: string[] }) {
  const games = recommendGames(p);
  const [cur, setCur] = useState(games[0].id);
  const g = games.find((x) => x.id === cur)!;
  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-4">
        {games.map((x) => (
          <button key={x.id} onClick={() => setCur(x.id)} className={`flex items-center gap-2 rounded-2xl px-4 py-2.5 border-2 font-semibold text-sm ${cur === x.id ? 'border-brand bg-brand-50 text-ink' : 'border-line bg-white text-ink-2'}`}>
            <span className="text-xl">{x.emoji}</span>{x.title}{done.includes(x.id) && <Check size={16} className="text-success" />}
          </button>
        ))}
      </div>
      <p className="text-xs text-ink-3 mb-3">Ойындар {student.full_name} қажеттіліктеріне сай таңдалды және бейімделді.</p>
      <GameShell key={g.id} game={g} p={p} student={student} lessonId={lessonId} embedded onDone={(r) => onResult(g.id, r)} />
    </div>
  );
}

function WorkStage({ lesson, student, needs, supports, p, onDone, done }: { lesson: Lesson; student: Student; needs: string[]; supports: string[]; p: any; onDone: (r: { correct: number; total: number }) => void; done: any }) {
  const toast = useToast();
  const [a, setA] = useState<{ tasks: Task[]; objective: string; source: string; model?: string; generation_id?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<any>(done);
  const make = async () => {
    setBusy(true);
    try { const r = await post('/api/ai/assignment', { student_id: student.id, lesson_id: lesson.id, topic: lesson.topic, objective: lesson.objective, difficulty: 'орташа', needs, supports }); setA(r); if (r.notice) toast('info', r.notice); }
    catch (e: any) { toast('error', e.message); } finally { setBusy(false); }
  };
  const complete = async (r: { correct: number; total: number; answers: any }) => {
    try {
      await R.create('assignments', { student_id: student.id, lesson_id: lesson.id, objective: a!.objective, difficulty: 'орташа', tasks: a!.tasks, status: 'completed', answers: r.answers, score: Math.round((r.correct / Math.max(1, r.total)) * 100), generation_id: a!.generation_id });
      await R.create('results', { student_id: student.id, lesson_id: lesson.id, activity_type: 'assignment', activity_key: 'Өзіндік жұмыс', correct: r.correct, total: r.total, attempts: 1, stars: r.correct / Math.max(1, r.total) >= 0.8 ? 3 : 2, adaptations: describePresentation(p), objective_met: r.correct / Math.max(1, r.total) >= 0.7 ? 1 : 0 });
      setResult(r); onDone(r); toast('success', 'Өзіндік жұмыс сақталды');
    } catch (e: any) { toast('error', e.message); }
  };
  if (result) return <Card className="p-8 text-center"><div className="text-5xl mb-2">📝</div><h3 className="text-xl font-bold text-ink">Өзіндік жұмыс аяқталды!</h3><p className="text-ink-2 mt-1">Дұрыс: {result.correct}/{result.total}</p><p className="text-success font-semibold mt-2">{PRAISE[2]}</p></Card>;
  return (
    <Card className="p-5 md:p-6">
      {!a ? (
        <div className="text-center py-8">
          <h2 className="font-bold text-ink text-lg mb-2">Жеке өзіндік жұмыс</h2>
          <p className="text-sm text-ink-3 mb-4">Бір оқу мақсаты — {student.full_name} үшін ыңғайлы формат.</p>
          <Button icon={<Wand2 size={16} />} loading={busy} onClick={make}>Тапсырма құрастыру</Button>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4"><div className="text-sm text-ink-2">🎯 {a.objective}</div><SourceBadge source={a.source} model={a.model} /></div>
          <AssignmentRunner tasks={a.tasks} presentation={p} onComplete={complete} />
        </>
      )}
    </Card>
  );
}

function FeedbackStage({ student, lessonId, p, onDone, done }: { student: Student; lessonId: number; p: any; onDone: (e: string) => void; done: string }) {
  const toast = useToast();
  const [emo, setEmo] = useState(done || '');
  const [stars, setStars] = useState(3);
  const [msg, setMsg] = useState('');
  const [saved, setSaved] = useState(Boolean(done));
  const save = async () => {
    if (!emo) return toast('error', 'Көңіл-күй картасын таңда');
    try {
      await R.create('feedback', { student_id: student.id, lesson_id: lessonId, emotion: emo, stars, message: msg.trim() || null, badge: stars === 3 ? '🏅 Белсенді оқырман' : '🌱 Талапты үйренуші' });
      setSaved(true); onDone(emo); toast('success', 'Кері байланыс сақталды');
    } catch (e: any) { toast('error', e.message); }
  };
  return (
    <Card className="p-6">
      <h2 className="font-bold text-ink text-lg mb-4">Сабақтан кейін көңіл-күйің қандай?</h2>
      <EmotionPicker value={emo} onChange={setEmo} big={p.emotionCards || p.largeButtons} />
      <div className="mt-6">
        <div className="font-semibold text-ink mb-2">Сабақ саған ұнады ма?</div>
        <div className="flex gap-2">{[1, 2, 3].map((s) => <button key={s} onClick={() => setStars(s)} aria-label={`${s} жұлдыз`}><Star size={40} className={s <= stars ? 'fill-accent text-accent' : 'text-slate-200'} /></button>)}</div>
      </div>
      {!p.yesNo && <div className="mt-5"><Textarea placeholder="Қаласаң, бір сөйлем жаз (міндетті емес)" value={msg} onChange={(e) => setMsg(e.target.value)} rows={2} /></div>}
      <div className="mt-5 flex justify-end"><Button variant={saved ? 'soft' : 'primary'} disabled={saved} icon={saved ? <Check size={16} /> : undefined} onClick={save}>{saved ? 'Сақталды' : 'Жіберу'}</Button></div>
    </Card>
  );
}

function ResultsStage({ lesson, student, session, p }: { lesson: Lesson; student: Student; session: any; p: any }) {
  const toast = useToast();
  const [saved, setSaved] = useState(false);
  const once = useRef(false);
  const [rec, setRec] = useState<{ text: string; source: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const pct = session.total ? Math.round((session.correct / session.total) * 100) : 0;
  useEffect(() => {
    if (once.current) return;
    once.current = true;
    (async () => {
      try {
        if (session.total > 0) await R.create('results', { student_id: student.id, lesson_id: lesson.id, activity_type: 'lesson', activity_key: 'Сабақ толық өтілді', correct: session.correct, total: session.total, attempts: 1, stars: pct >= 80 ? 3 : pct >= 50 ? 2 : 1, adaptations: describePresentation(p), objective_met: pct >= 70 ? 1 : 0 });
        await R.update('lessons', lesson.id, { status: 'done' });
        sound('complete');
        setSaved(true);
      } catch (e: any) { toast('error', `Нәтиже сақталмады: ${e.message}`); }
    })();
  }, []); // eslint-disable-line
  const recommend = async () => { setBusy(true); try { setRec(await post('/api/ai/recommendation', { student_id: student.id })); } catch (e: any) { toast('error', e.message); } finally { setBusy(false); } };
  const emo = EMOTIONS.find((e) => e.id === session.emotion);
  return (
    <div className="space-y-5">
      <Card className="relative overflow-hidden p-8 text-center">
        <Confetti />
        <div className="text-6xl mb-3">🏆</div>
        <h2 className="text-2xl md:text-3xl font-bold text-ink">Жарайсың, {student.full_name.split(' ')[0]}!</h2>
        <p className="text-ink-3 mt-1">«{lesson.title}» сабағы аяқталды</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6 max-w-2xl mx-auto">
          <div className="rounded-2xl bg-brand-50 p-4"><div className="text-2xl font-bold text-ink">{pct}%</div><div className="text-xs text-ink-3">дұрыс жауап</div></div>
          <div className="rounded-2xl bg-gold-50 p-4"><div className="text-2xl font-bold text-ink">{session.games.length}</div><div className="text-xs text-ink-3">ойын</div></div>
          <div className="rounded-2xl bg-success-50 p-4"><div className="text-2xl font-bold text-ink">{session.work ? '✓' : '—'}</div><div className="text-xs text-ink-3">өзіндік жұмыс</div></div>
          <div className="rounded-2xl bg-lavender-50 p-4"><div className="text-2xl">{emo?.icon || '—'}</div><div className="text-xs text-ink-3">көңіл-күй</div></div>
        </div>
        {saved && <p className="text-xs text-success mt-4">{session.total > 0 ? 'Сабақ нәтижесі сақталды, сабақ «Аяқталған» деп белгіленді.' : 'Бұл сабақта бағаланатын әрекет орындалмады, сондықтан нәтиже жазылмады. Сабақ «Аяқталған» деп белгіленді.'}</p>}
      </Card>
      <Card className="p-5"><AITeacher line={TEACHER_LINES.results} compact /></Card>
      <Card className="p-5">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div><h3 className="font-bold text-ink">Келесі сабаққа ұсыныс</h3><p className="text-xs text-ink-3">Тек жазылған нақты нәтижелерге негізделеді</p></div>
          <Button icon={<Sparkles size={16} />} loading={busy} onClick={recommend}>Ұсыныс алу</Button>
        </div>
        {rec && <div className="mt-4 rounded-2xl bg-lavender-50/60 border border-lavender-100 p-4"><SourceBadge source={rec.source} /><p className="mt-2 text-ink-2">{rec.text}</p></div>}
      </Card>
    </div>
  );
}

/** Сабақ ішінен кітапханадағы видеоны тіркеу */
function AttachModalWrap({ open, onClose, lessonId, onChange }: { open: boolean; onClose: () => void; lessonId: number; onChange: () => void }) {
  const nav = useNavigate();
  const vs = useData(() => (open ? R.list<Video>('videos') : Promise.resolve([] as Video[])), [open]);
  const toast = useToast();
  const [busy, setBusy] = useState<number | null>(null);
  if (!open) return null;
  return (
    <AttachPicker videos={vs.data || []} busy={busy} onClose={onClose} onAddNew={() => nav(`/videos?tab=add&lesson=${lessonId}`)}
      onPick={async (v) => { setBusy(v.id); try { await R.create('lesson_videos', { lesson_id: lessonId, video_id: v.id, stage: 'video' }); toast('success', 'Видео сабаққа тіркелді'); onChange(); onClose(); } catch (e: any) { toast('error', e.message); } finally { setBusy(null); } }} />
  );
}
function AttachPicker({ videos, busy, onClose, onPick, onAddNew }: { videos: Video[]; busy: number | null; onClose: () => void; onPick: (v: Video) => void; onAddNew: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6">
      <div className="absolute inset-0 bg-navy-950/45" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label="Видео тіркеу" className="relative w-full sm:max-w-lg max-h-[85vh] overflow-auto bg-white rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4"><h2 className="text-lg font-semibold">Видео тіркеу</h2><Button size="sm" variant="ghost" onClick={onClose}>Жабу</Button></div>
        {videos.length === 0 ? <EmptyState compact art="🎬" title="Кітапхана бос" action={<Button icon={<Plus size={15} />} onClick={onAddNew}>Жаңа видео қосу</Button>} /> : (
          <ul className="space-y-2">{videos.map((v) => (
            <li key={v.id}><button onClick={() => onPick(v)} disabled={busy !== null} className="w-full flex items-center gap-3 p-2.5 rounded-xl border border-line hover:border-brand hover:bg-brand-25 text-left disabled:opacity-60">
              <MonitorPlay size={18} className="text-lavender-600 shrink-0" /><span className="flex-1 text-sm font-medium truncate">{v.title}</span><Plus size={16} className="text-brand" />
            </button></li>
          ))}</ul>
        )}
        {videos.length > 0 && <Button variant="secondary" className="w-full mt-4" icon={<Plus size={15} />} onClick={onAddNew}>Жаңа YouTube видеосы</Button>}
      </div>
    </div>
  );
}
