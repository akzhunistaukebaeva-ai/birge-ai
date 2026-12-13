import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Users, CalendarDays, FileText, CheckCircle2, Plus, Sparkles, Gamepad2, ArrowRight, Clock, MonitorPlay, Star, Award, TrendingUp, PlayCircle, UserPlus, MessageCircleHeart } from 'lucide-react';
import { ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { get } from '../lib/api';
import { useAuth, useData } from '../lib/app';
import { categoryById } from '@shared/needs.js';
import { Card, PageSkeleton, ErrorState, EmptyState, ProgressRing, Button, SectionHeader, fmtDate, relTime } from '../components/ui';
import { ClassroomScene } from '../components/Illustrations';
import { Art, useArt, artUrl } from '../components/Art';
import { Avatar } from '../components/Learning';

const KIND: Record<string, { icon: any; tone: string; text: (r: any) => string }> = {
  result: { icon: Gamepad2, tone: 'bg-brand-50 text-brand', text: (r) => `${r.who || 'Оқушы'} «${r.what}» орындады · ${r.correct}/${r.total}` },
  material: { icon: Sparkles, tone: 'bg-lavender-50 text-lavender-600', text: (r) => `Материал дайындалды${r.who ? ` — ${r.who}` : ''}` },
  feedback: { icon: MessageCircleHeart, tone: 'bg-gold-50 text-gold-600', text: (r) => `${r.who || 'Оқушы'} кері байланыс қалдырды` },
  student: { icon: UserPlus, tone: 'bg-success-50 text-success', text: (r) => `Жаңа оқушы профилі: ${r.who}` },
};
const DAYS_KK = ['жексенбі', 'дүйсенбі', 'сейсенбі', 'сәрсенбі', 'бейсенбі', 'жұма', 'сенбі'];
const MONTHS_KK = ['қаңтар', 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым', 'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан'];

function ChartTip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl bg-navy text-white px-3 py-2 text-xs shadow-lift">
      <div className="font-semibold mb-1">{label}</div>
      {payload.map((p: any) => <div key={p.dataKey} className="flex items-center gap-2"><span className="w-2 h-2 rounded-full" style={{ background: p.color }} />{p.dataKey === 'activities' ? 'Әрекет' : 'Прогресс'}: <b>{p.value}{p.dataKey === 'progress' ? '%' : ''}</b></div>)}
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const nav = useNavigate();
  const { data, error, loading, reload } = useData(() => get('/api/stats/dashboard'));
  const heroImg = useArt('hero.webp', 'hero.png', 'hero.jpg');
  if (loading) return <PageSkeleton />;
  if (error || !data) return <ErrorState text={error || 'Қате'} onRetry={reload} />;
  const c = data.counts;
  const now = new Date();
  const hour = now.getHours();
  const greet = hour < 12 ? 'Қайырлы таң' : hour < 18 ? 'Қайырлы күн' : 'Қайырлы кеш';
  const first = user?.full_name?.split(' ')[0] || '';
  const hasActivity = c.completedActivities > 0;
  const stats = [
    { label: 'Оқушылар', value: c.students, sub: `${c.classes} сынып`, icon: Users, tone: 'bg-brand-50 text-brand', to: '/students' },
    { label: 'Белсенді сабақтар', value: c.activeLessons, sub: `${c.doneLessons ?? 0} аяқталған`, icon: CalendarDays, tone: 'bg-lavender-50 text-lavender-600', to: '/lessons' },
    { label: 'Дайын материалдар', value: c.materials, sub: `${c.videos ?? 0} бейнесабақ`, icon: FileText, tone: 'bg-sky-50 text-sky-600', to: '/generator' },
    { label: 'Орындалған әрекеттер', value: c.completedActivities, sub: `${c.assignmentsDone} өзіндік жұмыс`, icon: CheckCircle2, tone: 'bg-success-50 text-success', to: '/analytics' },
  ];
  const quick = [
    { label: 'Жаңа сабақ', icon: Plus, to: '/lessons/new', primary: true },
    { label: 'AI материал', icon: Sparkles, to: '/generator' },
    { label: 'Видео қосу', icon: MonitorPlay, to: '/videos?tab=add' },
    { label: 'Ойын бастау', icon: Gamepad2, to: '/games' },
  ];

  return (
    <div className="space-y-5">
      {/* Сәлемдесу */}
      {heroImg ? (
        <Card className="relative overflow-hidden border-line">
          <img src={artUrl(heroImg)} alt="Мұғалім түрлі қажеттілігі бар оқушылармен бірге сабақта" className="md:absolute md:inset-y-0 md:right-0 md:h-full w-full md:w-[68%] aspect-[16/9] md:aspect-auto object-cover object-right" />
          <div className="hidden md:block absolute inset-y-0 left-0 w-[62%] bg-gradient-to-r from-[#F5F8FE] via-[#F5F8FE]/95 to-transparent" />
          <div className="relative p-5 md:p-8 md:max-w-[52%] md:min-h-[300px] flex flex-col justify-center">
            <div className="text-[12.5px] text-ink-3">{DAYS_KK[now.getDay()]}, {now.getDate()} {MONTHS_KK[now.getMonth()]}</div>
            <h1 className="text-2xl md:text-[30px] font-bold mt-1 tracking-tight leading-tight">{greet}, {first}!</h1>
            <p className="text-ink-2 mt-2 text-[14.5px]">
              {c.students ? <>Сыныбыңызда <b className="text-ink">{c.students} оқушы</b>, жоспарда <b className="text-ink">{c.activeLessons} сабақ</b>. Бүгін әр балаға жеке мүмкіндік сыйлайық.</> : 'Бастау үшін сынып құрып, оқушы профилдерін қосыңыз.'}
            </p>
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 mt-5">
              {quick.map((q) => (
                <button key={q.label} onClick={() => nav(q.to)} className={`inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl text-[13.5px] font-semibold transition ${q.primary ? 'bg-brand text-white shadow-glow hover:bg-brand-700' : 'bg-white text-ink border border-line hover:border-brand-200 hover:bg-brand-25'}`}>
                  <q.icon size={16} /> {q.label}
                </button>
              ))}
            </div>
          </div>
        </Card>
      ) : (
      <Card className="relative overflow-hidden border-0 bg-night text-white">
        <div className="absolute -right-20 -top-24 w-80 h-80 rounded-full bg-lavender/25 blur-3xl" />
        <div className="absolute left-1/3 -bottom-28 w-72 h-72 rounded-full bg-brand/30 blur-3xl" />
        <div className="relative grid md:grid-cols-[1fr_300px] gap-4 items-center p-5 md:p-7">
          <div>
            <div className="text-[12.5px] text-blue-200/80">{DAYS_KK[now.getDay()]}, {now.getDate()} {MONTHS_KK[now.getMonth()]}</div>
            <h1 className="text-2xl md:text-[28px] font-bold text-white mt-1 tracking-tight">{greet}, {first}!</h1>
            <p className="text-blue-100/80 mt-2 max-w-lg text-[14.5px]">
              {c.students ? <>Сыныбыңызда <b className="text-white">{c.students} оқушы</b>, жоспарда <b className="text-white">{c.activeLessons} сабақ</b>. Бүгін әр балаға жеке мүмкіндік сыйлайық.</> : 'Бастау үшін сынып құрып, оқушы профилдерін қосыңыз.'}
            </p>
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 mt-5">
              {quick.map((q) => (
                <button key={q.label} onClick={() => nav(q.to)} className={`inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl text-[13.5px] font-semibold transition ${q.primary ? 'bg-gold text-navy-900 hover:brightness-105' : 'bg-white/10 text-white hover:bg-white/15 border border-white/10'}`}>
                  <q.icon size={16} /> {q.label}
                </button>
              ))}
            </div>
          </div>
          <Art name={['hero.webp', 'hero.png', 'hero.jpg']} alt="Мұғалім түрлі қажеттілігі бар оқушылармен бірге сабақта" className="hidden md:block w-full aspect-[16/10] rounded-2xl overflow-hidden ring-1 ring-white/10" imgClassName="object-cover" fallback={<ClassroomScene className="hidden md:block w-full" />} />
        </div>
      </Card>
      )}

      {/* Көрсеткіштер */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 md:gap-4">
        {stats.map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Link to={s.to} className="block h-full">
              <Card hover className="p-4 md:p-5 h-full">
                <div className="flex items-start justify-between">
                  <span className={`grid place-items-center w-10 h-10 rounded-xl ${s.tone}`}><s.icon size={19} /></span>
                  <ArrowRight size={15} className="text-ink-4" />
                </div>
                <div className="text-[28px] font-bold text-ink mt-3 leading-none tracking-tight">{s.value}</div>
                <div className="text-[13px] font-medium text-ink-2 mt-1.5">{s.label}</div>
                <div className="text-2xs text-ink-4 mt-0.5">{s.sub}</div>
              </Card>
            </Link>
          </motion.div>
        ))}
      </div>

      <div className="grid xl:grid-cols-3 gap-4 md:gap-5">
        {/* Оқушылар прогресі */}
        <Card className="p-5 xl:col-span-2">
          <SectionHeader title="Оқушылардың жеке прогресі" subtitle="Әр оқушы өз нәтижесімен ғана өлшенеді — салыстыру жоқ" action={<Link to="/analytics" className="text-[13px] text-brand font-semibold whitespace-nowrap">Толығырақ</Link>} />
          {data.perStudent.length === 0 ? <EmptyState compact art="🧒" title="Оқушылар әлі жоқ" action={<Button size="sm" onClick={() => nav('/class')}>Сынып құру</Button>} /> : (
            <ul className="divide-y divide-line-soft -mx-1">
              {data.perStudent.slice(0, 6).map((s: any) => (
                <li key={s.id}><Link to={`/analytics?student=${s.id}`} className="flex items-center gap-3 px-1 py-2.5 rounded-xl hover:bg-page transition">
                  <Avatar s={{ full_name: s.name, avatar: s.avatar }} size={38} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2"><span className="text-sm font-semibold text-ink truncate">{s.name}</span>
                      <span className="hidden sm:flex gap-1">{(s.needs || []).slice(0, 2).map((n: string) => <span key={n} className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-line-soft text-ink-3">{categoryById(n)?.short}</span>)}</span></div>
                    <div className="flex items-center gap-2 mt-1.5">
                      <div className="flex-1 h-1.5 rounded-full bg-brand-50 overflow-hidden"><motion.div className="h-full rounded-full bg-gradient-to-r from-brand to-lavender" initial={{ width: 0 }} animate={{ width: `${s.progress}%` }} transition={{ duration: 0.8 }} /></div>
                      <span className="text-2xs text-ink-3 w-24 text-right">{s.activities ? `${s.activities} әрекет` : 'нәтиже жоқ'}</span>
                    </div>
                  </div>
                  <div className="hidden sm:flex items-center gap-1 text-xs font-semibold text-gold-600 w-12 justify-end"><Star size={13} className="fill-gold text-gold" />{s.stars}</div>
                  <ProgressRing value={s.progress} size={42} stroke={5} />
                </Link></li>
              ))}
            </ul>
          )}
        </Card>

        {/* Сабақтар */}
        <Card className="p-5">
          <SectionHeader title="Алдағы сабақтар" action={<Link to="/lessons" className="text-[13px] text-brand font-semibold">Барлығы</Link>} />
          {data.upcoming.length === 0 ? <EmptyState compact art="🗓️" title="Жоспарланған сабақ жоқ" action={<Button size="sm" icon={<Plus size={15} />} onClick={() => nav('/lessons/new')}>Сабақ құру</Button>} /> : (
            <ul className="space-y-2">
              {data.upcoming.map((l: any) => (
                <li key={l.id}><Link to={`/lessons/${l.id}/run`} className="group flex items-center gap-3 rounded-xl p-2.5 border border-line hover:border-brand-200 hover:bg-brand-25 transition">
                  <div className="w-11 text-center shrink-0 rounded-lg bg-brand-50 py-1.5">
                    {l.scheduled_at ? <><div className="text-[15px] font-bold text-brand leading-none">{new Date(l.scheduled_at).getDate()}</div><div className="text-[10px] text-brand-700 mt-0.5">{MONTHS_KK[new Date(l.scheduled_at).getMonth()].slice(0, 3)}</div></> : <CalendarDays size={18} className="mx-auto text-brand" />}
                  </div>
                  <div className="flex-1 min-w-0"><div className="font-semibold text-ink text-[13.5px] truncate">{l.title}</div><div className="text-2xs text-ink-3 flex items-center gap-1 mt-0.5"><Clock size={11} /> {l.scheduled_at ? fmtDate(l.scheduled_at) : 'Күні белгіленбеген'}</div></div>
                  <PlayCircle size={20} className="text-brand opacity-60 group-hover:opacity-100 transition" />
                </Link></li>
              ))}
            </ul>
          )}
          <div className="grid grid-cols-2 gap-2 mt-4">
            <div className="rounded-xl bg-gold-50 p-3"><Star size={16} className="fill-gold text-gold mb-1" /><div className="text-lg font-bold text-ink leading-none">{c.stars ?? 0}</div><div className="text-2xs text-ink-3 mt-1">жиналған жұлдыз</div></div>
            <div className="rounded-xl bg-lavender-50 p-3"><Award size={16} className="text-lavender-600 mb-1" /><div className="text-lg font-bold text-ink leading-none">{c.badges ?? 0}</div><div className="text-2xs text-ink-3 mt-1">жеке марапат</div></div>
          </div>
        </Card>
      </div>

      <div className="grid xl:grid-cols-3 gap-4 md:gap-5">
        <Card className="p-5 xl:col-span-2">
          <SectionHeader title="Соңғы 7 күндегі белсенділік" subtitle="Бағандар — әрекет саны, сызық — дұрыс жауап үлесі"
            action={<div className="flex items-center gap-3"><ProgressRing value={c.avgProgress} size={44} stroke={5} color="#8B7CF6" track="#F4F2FF" /><div className="hidden sm:block text-2xs text-ink-3 leading-tight">орташа<br />прогресс</div></div>} />
          {!hasActivity ? <EmptyState compact art="📊" title="Нәтижелер әлі жазылмаған" text="Оқушы ойын немесе өзіндік жұмыс орындағанда, диаграмма нақты деректермен толады." action={<Button size="sm" variant="soft" icon={<Gamepad2 size={15} />} onClick={() => nav('/games')}>Ойын бастау</Button>} /> : (
            <div className="h-60 -ml-3">
              <ResponsiveContainer>
                <ComposedChart data={data.days}>
                  <defs><linearGradient id="bar" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#2F5BEA" /><stop offset="1" stopColor="#5C82F3" /></linearGradient></defs>
                  <CartesianGrid vertical={false} stroke="#EFF2F9" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#6B7690' }} axisLine={false} tickLine={false} />
                  <YAxis yAxisId="a" allowDecimals={false} tick={{ fontSize: 11, fill: '#98A1B5' }} axisLine={false} tickLine={false} width={32} />
                  <YAxis yAxisId="p" orientation="right" domain={[0, 100]} hide />
                  <Tooltip content={<ChartTip />} cursor={{ fill: '#F5F7FC' }} />
                  <Bar yAxisId="a" dataKey="activities" fill="url(#bar)" radius={[6, 6, 0, 0]} maxBarSize={34} />
                  <Line yAxisId="p" type="monotone" dataKey="progress" stroke="#8B7CF6" strokeWidth={2.5} dot={{ r: 3, fill: '#8B7CF6' }} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card className="p-5">
          <SectionHeader title="Белсенділік тізбегі" action={<TrendingUp size={16} className="text-ink-4" />} />
          {data.recent.length === 0 ? <p className="text-sm text-ink-3">Әзірге әрекет жоқ.</p> : (
            <ol className="relative">
              <span className="absolute left-[15px] top-2 bottom-2 w-px bg-line" aria-hidden />
              {data.recent.map((r: any, i: number) => {
                const k = KIND[r.kind] || KIND.result;
                return (
                  <li key={i} className="relative flex gap-3 pb-3.5 last:pb-0">
                    <span className={`relative z-[1] grid place-items-center w-8 h-8 rounded-lg ring-4 ring-white shrink-0 ${k.tone}`}><k.icon size={15} /></span>
                    <div className="min-w-0 pt-0.5"><p className="text-[13px] text-ink-2 leading-snug">{k.text(r)}</p><p className="text-2xs text-ink-4 mt-0.5">{relTime(r.created_at)}</p></div>
                  </li>
                );
              })}
            </ol>
          )}
        </Card>
      </div>
    </div>
  );
}
