import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BarChart3, Sparkles, Printer, Target, Repeat, Star, CheckCircle2 } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, LineChart, Line, Cell } from 'recharts';
import { R, get, post, Student } from '../lib/api';
import { useData, useToast } from '../lib/app';
import { Button, Card, PageHeader, PageSkeleton, EmptyState, ErrorState, ProgressRing, Badge, SourceBadge, fmtDate } from '../components/ui';
import { StudentPicker } from '../components/StudentPicker';
import { EMOTIONS } from '../components/Learning';

const COLORS = ['#2563EB', '#16A085', '#F5C451', '#8B5CF6', '#EC4899', '#0891B2', '#EA580C'];

export default function Analytics() {
  const toast = useToast();
  const [sp, setSp] = useSearchParams();
  const st = useData(() => R.list<Student>('students'));
  const sid = Number(sp.get('student')) || null;
  const a = useData(() => (sid ? get(`/api/stats/student/${sid}`) : Promise.resolve(null)), [sid]);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (!sid && st.data?.length) { sp.set('student', String(st.data[0].id)); setSp(sp, { replace: true }); } }, [st.data]); // eslint-disable-line
  const pick = (id: number | null) => { if (id) { sp.set('student', String(id)); setSp(sp, { replace: true }); } };
  const recommend = async () => { setBusy(true); try { const r = await post('/api/ai/recommendation', { student_id: sid }); toast('success', r.source === 'ai' ? 'AI ұсынысы дайын' : 'Ұсыныс дайын (ереже негізінде)'); a.reload(); } catch (e: any) { toast('error', e.message); } finally { setBusy(false); } };

  if (st.loading) return <PageSkeleton />;
  if (!st.data?.length) return <><PageHeader icon={<BarChart3 />} title="Нәтижелер мен мониторинг" /><Card><EmptyState title="Оқушы жоқ" text="Мониторинг үшін алдымен оқушы қосыңыз." /></Card></>;
  const d = a.data;
  const byType = d ? Object.entries(d.byType).map(([k, v]: any) => ({ name: k, pct: v.pct, count: v.count })) : [];
  const adapt = d ? Object.entries(d.adaptations).map(([k, v]) => ({ name: k, count: v as number })).sort((x, y) => y.count - x.count).slice(0, 8) : [];
  const emo = d ? EMOTIONS.map((e) => ({ name: e.label, icon: e.icon, count: d.emotions[e.id] || 0, color: e.color })) : [];

  return (
    <div>
      <PageHeader icon={<BarChart3 />} title="Нәтижелер мен мониторинг" subtitle="Барлық көрсеткіштер базадағы нақты жазбалардан есептеледі. Оқушылар бір-бірімен салыстырылмайды." actions={d && <Button variant="secondary" icon={<Printer size={16} />} onClick={() => window.print()}>Есепті басып шығару</Button>} />
      <Card className="p-4 mb-5 print:hidden"><StudentPicker students={st.data} value={sid} onChange={pick} /></Card>
      {a.loading ? <PageSkeleton /> : a.error ? <ErrorState text={a.error} onRetry={a.reload} /> : d && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <Card className="p-5 col-span-2 lg:col-span-1 flex items-center justify-center"><ProgressRing value={d.totals.pct} size={110} label="дұрыс жауап" /></Card>
            {[[CheckCircle2, 'Орындалған әрекет', d.totals.activities, 'text-brand'], [Target, 'Мақсатқа жеткен', d.totals.objectivesMet, 'text-success'], [Repeat, 'Барлық әрекет саны', d.totals.attempts, 'text-lavender-600'], [Star, 'Жұлдыздар', d.totals.stars, 'text-amber-500']].map(([I, l, v, c]: any) => (
              <Card key={l} className="p-5"><I className={c} /><div className="text-3xl font-bold text-ink mt-2">{v}</div><div className="text-sm text-ink-3">{l}</div></Card>
            ))}
          </div>
          {d.totals.activities === 0 ? <Card><EmptyState illustration="results" art="📈" title={`${d.student.full_name} бойынша әлі нәтиже жоқ`} text="Ойын ойнаған, өзіндік жұмыс орындаған немесе сабақ өткен сайын нәтижелер осында жиналады." /></Card> : (
            <div className="grid xl:grid-cols-2 gap-6">
              <Card className="p-5"><h2 className="font-bold text-ink mb-4">Әрекеттер бойынша нәтиже</h2>
                <div className="h-64"><ResponsiveContainer><BarChart data={byType} layout="vertical" margin={{ left: 30 }}><CartesianGrid horizontal={false} stroke="#EEF2F7" /><XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} /><YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 11 }} /><Tooltip formatter={(v: any) => [`${v}%`, 'Дұрыс']} /><Bar dataKey="pct" radius={[0, 8, 8, 0]}>{byType.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Bar></BarChart></ResponsiveContainer></div>
              </Card>
              <Card className="p-5"><h2 className="font-bold text-ink mb-4">Жеке прогресс уақыт бойынша</h2>
                <div className="h-64"><ResponsiveContainer><LineChart data={d.timeline} margin={{ left: -20 }}><CartesianGrid vertical={false} stroke="#EEF2F7" /><XAxis dataKey="date" tick={{ fontSize: 11 }} /><YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} /><Tooltip formatter={(v: any, n: any) => [n === 'progress' ? `${v}%` : v, n === 'progress' ? 'Прогресс' : 'Әрекет']} /><Line type="monotone" dataKey="progress" stroke="#2563EB" strokeWidth={3} dot={{ r: 5 }} /><Line type="monotone" dataKey="activities" stroke="#F5C451" strokeWidth={2} /></LineChart></ResponsiveContainer></div>
              </Card>
              <Card className="p-5"><h2 className="font-bold text-ink mb-3">Қолданылған бейімдеулер</h2>
                {adapt.length ? <ul className="space-y-2">{adapt.map((x) => <li key={x.name} className="flex items-center gap-3"><span className="text-sm flex-1">{x.name}</span><div className="w-40 h-2 rounded-full bg-brand-50"><div className="h-full rounded-full bg-brand" style={{ width: `${(x.count / adapt[0].count) * 100}%` }} /></div><b className="text-sm text-ink w-6 text-right">{x.count}</b></li>)}</ul> : <p className="text-sm text-ink-4">Жоқ</p>}
              </Card>
              <Card className="p-5"><h2 className="font-bold text-ink mb-3">Көңіл-күй карталары</h2>
                <div className="grid grid-cols-5 gap-2">{emo.map((e) => <div key={e.name} className="rounded-2xl p-3 text-center" style={{ background: e.color }}><div className="text-2xl">{e.icon}</div><div className="text-xl font-bold text-ink">{e.count}</div><div className="text-[10px] text-ink/70">{e.name}</div></div>)}</div>
              </Card>
            </div>
          )}
          <div className="grid xl:grid-cols-2 gap-6">
            <Card className="p-5">
              <div className="flex items-center justify-between mb-3 gap-2"><div><h2 className="font-bold text-ink">Келесі сабаққа ұсыныстар</h2><p className="text-xs text-ink-3">Жазылған нәтижелерге негізделеді</p></div><Button size="sm" icon={<Sparkles size={15} />} loading={busy} onClick={recommend} className="print:hidden">Жаңа ұсыныс</Button></div>
              {d.recommendations.length ? <ul className="space-y-3">{d.recommendations.map((r: any) => <li key={r.id} className="rounded-2xl bg-lavender-50/50 border border-lavender-100 p-3"><div className="flex items-center justify-between"><SourceBadge source={r.source} model={r.model} /><span className="text-[11px] text-ink-4">{fmtDate(r.created_at)}</span></div><p className="text-sm text-ink-2 mt-2">{r.text}</p></li>)}</ul> : <p className="text-sm text-ink-4">Әлі ұсыныс жасалмаған.</p>}
            </Card>
            <Card className="p-5">
              <h2 className="font-bold text-ink mb-3">Мұғалім бақылаулары</h2>
              {d.observations.length ? <ul className="space-y-2">{d.observations.map((o: any) => <li key={o.id} className="rounded-xl bg-page p-3"><Badge color="slate">Мұғалім жазбасы</Badge><p className="text-sm text-ink-2 mt-1">{o.text}</p><p className="text-[11px] text-ink-4">{fmtDate(o.created_at)}</p></li>)}</ul> : <p className="text-sm text-ink-4">Бақылау жоқ. Оларды оқушы профилінде қосуға болады.</p>}
            </Card>
          </div>
          {d.results.length > 0 && (
            <Card className="p-5"><h2 className="font-bold text-ink mb-4">Белсенділік хронологиясы</h2>
              <ol className="relative border-l-2 border-brand-100 ml-2 space-y-4">{d.results.map((r: any) => (
                <li key={r.id} className="ml-5"><span className="absolute -left-[9px] w-4 h-4 rounded-full bg-brand border-4 border-white" /><div className="flex flex-wrap items-center gap-2"><b className="text-ink text-sm">{r.activity_key}</b><Badge color={r.objective_met ? 'green' : 'slate'}>{r.correct}/{r.total}</Badge><span className="text-xs text-ink-4">{fmtDate(r.created_at)} · {r.attempts} әрекет</span></div>{r.adaptations?.length > 0 && <p className="text-xs text-ink-3 mt-1">Бейімдеу: {r.adaptations.join(', ')}</p>}</li>
              ))}</ol>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
