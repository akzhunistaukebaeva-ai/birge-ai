import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { MessageCircleHeart, Star, Send } from 'lucide-react';
import { R, Student } from '../lib/api';
import { useData, useToast } from '../lib/app';
import { presentationFor } from '@shared/needs.js';
import { PRAISE, RETRY } from '@shared/story.js';
import { Button, Card, PageHeader, PageSkeleton, Textarea, EmptyState, fmtDate } from '../components/ui';
import { StudentPicker } from '../components/StudentPicker';
import { EmotionPicker, EMOTIONS } from '../components/Learning';

const BADGES = ['🏅 Белсенді оқырман', '🌱 Талапты үйренуші', '🔍 Зерек детектив', '🤝 Жақсы дос', '🎨 Шығармашыл ой'];
const MESSAGES = [...PRAISE, RETRY];

export default function Feedback() {
  const toast = useToast();
  const st = useData(() => R.list<Student>('students'));
  const [sid, setSid] = useState<number | null>(null);
  const fb = useData(() => (sid ? R.list('feedback', { student_id: sid }) : Promise.resolve([])), [sid]);
  const [emo, setEmo] = useState('');
  const [stars, setStars] = useState(3);
  const [badge, setBadge] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (!sid && st.data?.length) setSid(st.data[0].id); }, [st.data]); // eslint-disable-line
  const s = st.data?.find((x) => x.id === sid);
  const p: any = s ? presentationFor(s.supports, s.needs) : {};

  const save = async () => {
    if (!sid) return toast('error', 'Оқушыны таңдаңыз');
    if (!emo) return toast('error', 'Көңіл-күй картасын таңдаңыз');
    setBusy(true);
    try { await R.create('feedback', { student_id: sid, emotion: emo, stars, badge: badge || null, message: msg.trim() || null }); toast('success', 'Кері байланыс сақталды'); setEmo(''); setMsg(''); setBadge(''); fb.reload(); }
    catch (e: any) { toast('error', e.message); } finally { setBusy(false); }
  };
  if (st.loading) return <PageSkeleton />;
  const list: any[] = fb.data || [];
  const totalStars = list.reduce((a, f) => a + (f.stars || 0), 0);
  const badges = list.map((f) => f.badge).filter(Boolean);
  return (
    <div>
      <PageHeader icon={<MessageCircleHeart />} title="Кері байланыс" subtitle="Оқушы көңіл-күйін карталар арқылы білдіреді, жұлдыз бен жеке марапат жинайды" />
      <Card className="p-4 mb-5"><StudentPicker students={st.data || []} value={sid} onChange={(v) => setSid(v)} /></Card>
      {!s ? <Card><EmptyState title="Оқушы жоқ" /></Card> : (
        <div className="grid xl:grid-cols-[1fr_380px] gap-6 items-start">
          <Card className="p-6">
            <h2 className="font-bold text-ink text-lg mb-1">{s.full_name}, бүгін көңіл-күйің қандай?</h2>
            <p className="text-sm text-ink-3 mb-4">Картаны басып таңда</p>
            <EmotionPicker value={emo} onChange={setEmo} big={p.emotionCards || p.largeButtons} />
            <div className="mt-6"><div className="font-semibold text-ink mb-2">Жұлдыз беру</div><div className="flex gap-2">{[1, 2, 3].map((x) => <motion.button whileTap={{ scale: 0.85 }} key={x} onClick={() => setStars(x)} aria-label={`${x} жұлдыз`}><Star size={44} className={x <= stars ? 'fill-accent text-accent' : 'text-slate-200'} /></motion.button>)}</div></div>
            <div className="mt-6"><div className="font-semibold text-ink mb-2">Жеке марапат</div><div className="flex flex-wrap gap-2">{BADGES.map((b) => <button key={b} onClick={() => setBadge(badge === b ? '' : b)} aria-pressed={badge === b} className={`px-3 py-2 rounded-xl border-2 text-sm font-semibold ${badge === b ? 'border-accent bg-gold-50 text-ink' : 'border-line text-ink-2'}`}>{b}</button>)}</div></div>
            <div className="mt-6"><div className="font-semibold text-ink mb-2">Мадақтау сөзі</div>
              <div className="flex flex-wrap gap-2 mb-2">{MESSAGES.map((m) => <button key={m} onClick={() => setMsg(m)} className="px-3 py-1.5 rounded-full bg-brand-50 text-brand text-sm font-semibold hover:bg-brand-100">{m}</button>)}</div>
              <Textarea rows={2} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Мадақтау сөзін таңдаңыз немесе жазыңыз" />
            </div>
            <div className="flex justify-end mt-5"><Button icon={<Send size={16} />} loading={busy} onClick={save}>Сақтау</Button></div>
          </Card>
          <div className="space-y-4">
            <Card className="p-5 bg-gradient-to-br from-amber-50 to-white">
              <h3 className="font-bold text-ink mb-3">{s.full_name.split(' ')[0]} жетістіктері</h3>
              <div className="flex items-center gap-3 mb-3"><Star className="fill-accent text-accent" size={36} /><div><div className="text-3xl font-bold text-ink">{totalStars}</div><div className="text-xs text-ink-3">жиналған жұлдыз</div></div></div>
              <div className="flex flex-wrap gap-1.5">{badges.length ? badges.map((b, i) => <span key={i} className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white border border-gold-100">{b}</span>) : <span className="text-sm text-ink-4">Марапат әлі жоқ</span>}</div>
              <p className="text-[11px] text-ink-4 mt-3">Тек жеке прогресс көрсетіледі. Оқушылар бір-бірімен салыстырылмайды, рейтинг жоқ.</p>
            </Card>
            <Card className="p-5">
              <h3 className="font-bold text-ink mb-3">Кері байланыс тарихы</h3>
              {list.length === 0 ? <p className="text-sm text-ink-4">Әлі жазба жоқ.</p> : (
                <ul className="space-y-2 max-h-96 overflow-auto scrollbar-thin">{list.map((f) => { const e = EMOTIONS.find((x) => x.id === f.emotion); return (
                  <li key={f.id} className="flex items-center gap-3 rounded-xl bg-page p-2.5"><span className="text-2xl">{e?.icon || '•'}</span><div className="flex-1 min-w-0"><div className="text-sm font-semibold text-ink">{e?.label} {'⭐'.repeat(f.stars || 0)}</div><div className="text-xs text-ink-3 truncate">{f.message || f.badge || ''}</div></div><span className="text-[11px] text-ink-4">{fmtDate(f.created_at)}</span></li>
                ); })}</ul>
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
