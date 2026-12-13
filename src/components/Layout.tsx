import { useEffect, useRef, useState, ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LayoutDashboard, School, Users, CalendarDays, Sparkles, Clapperboard, Gamepad2, ClipboardList, MonitorPlay,
  MessageCircleHeart, BarChart3, Settings, LogOut, Menu, X, Volume2, VolumeX, Volume1, Plus,
} from 'lucide-react';
import { Logo } from './Illustrations';
import { useAuth } from '../lib/app';
import { getSound, setSound, subscribeSound, sound } from '../lib/sound';
import { DEMO_MODE } from '../lib/api';

export const NAV_GROUPS = [
  { title: 'Негізгі', items: [
    { to: '/', label: 'Басты бет', icon: LayoutDashboard },
    { to: '/class', label: 'Менің сыныбым', icon: School },
    { to: '/students', label: 'Оқушылар профилі', icon: Users },
  ] },
  { title: 'Оқыту', items: [
    { to: '/lessons', label: 'Сабақтар', icon: CalendarDays },
    { to: '/generator', label: 'AI материал генераторы', icon: Sparkles, badge: 'AI' },
    { to: '/videos', label: 'Бейнесабақтар', icon: MonitorPlay, badge: 'Жаңа' },
    { to: '/cartoons', label: 'Мультфильмдер', icon: Clapperboard },
    { to: '/games', label: 'Интерактивті ойындар', icon: Gamepad2 },
    { to: '/work', label: 'Өзіндік жұмыстар', icon: ClipboardList },
  ] },
  { title: 'Бақылау', items: [
    { to: '/feedback', label: 'Кері байланыс', icon: MessageCircleHeart },
    { to: '/analytics', label: 'Нәтижелер мен мониторинг', icon: BarChart3 },
  ] },
];
export const NAV = [...NAV_GROUPS.flatMap((g) => g.items), { to: '/settings', label: 'Жеке баптаулар', icon: Settings }];

function Item({ to, label, icon: Icon, badge, onNavigate }: any) {
  return (
    <NavLink to={to} end={to === '/'} onClick={onNavigate}
      className={({ isActive }) => `group relative flex items-center gap-3 h-10 px-3 rounded-xl text-[13.5px] font-medium transition-colors ${isActive ? 'bg-white/[.09] text-white' : 'text-blue-100/70 hover:bg-white/[.05] hover:text-white'}`}>
      {({ isActive }) => (
        <>
          {isActive && <motion.span layoutId="nav-active" className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-lavender-400" transition={{ type: 'spring', damping: 30, stiffness: 400 }} />}
          <Icon size={18} strokeWidth={isActive ? 2.2 : 1.8} className={isActive ? 'text-lavender-200' : 'text-blue-200/60 group-hover:text-white'} />
          <span className="flex-1 truncate">{label}</span>
          {badge && <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${badge === 'AI' ? 'bg-lavender-500/25 text-lavender-200' : 'bg-gold/20 text-gold-400'}`}>{badge}</span>}
        </>
      )}
    </NavLink>
  );
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  return (
    <div className="h-full flex flex-col bg-night text-white">
      <div className="px-5 h-16 flex items-center"><Logo light small /></div>
      <nav className="flex-1 overflow-y-auto no-scrollbar px-3 pb-3 space-y-5" aria-label="Негізгі мәзір">
        {NAV_GROUPS.map((g) => (
          <div key={g.title}>
            <div className="px-3 mb-1.5 text-[10.5px] font-semibold uppercase tracking-[.08em] text-blue-200/40">{g.title}</div>
            <div className="space-y-0.5">{g.items.map((it) => <Item key={it.to} {...it} onNavigate={onNavigate} />)}</div>
          </div>
        ))}
      </nav>
      <div className="p-3 space-y-2 border-t border-white/[.06]">
        <Item to="/settings" label="Жеке баптаулар" icon={Settings} onNavigate={onNavigate} />
        <div className="rounded-xl bg-white/[.06] p-2.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-gold text-navy-900 grid place-items-center font-bold text-sm">{user?.full_name?.[0] || 'М'}</div>
          <div className="flex-1 min-w-0">
            <div className="text-[13px] font-semibold truncate">{user?.full_name}</div>
            <div className="text-[11px] text-blue-200/60 truncate">{user?.role === 'admin' ? 'Әкімші' : 'Мұғалім'}{user?.school ? ` · ${user.school}` : ''}</div>
          </div>
          <button onClick={async () => { await logout(); nav('/login'); }} aria-label="Шығу" title="Шығу" className="grid place-items-center w-8 h-8 rounded-lg hover:bg-white/10 text-blue-100/80"><LogOut size={16} /></button>
        </div>
      </div>
    </div>
  );
}

/** Тақырыптағы дыбыс басқару панелі: қосу/өшіру + дыбыс деңгейі */
function SoundControl() {
  const [s, setS] = useState(getSound());
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => subscribeSound(setS), []);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [open]);
  const Icon = !s.sound || s.volume === 0 ? VolumeX : s.volume < 0.5 ? Volume1 : Volume2;
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Дыбыс баптаулары" title="Дыбыс"
        className={`grid place-items-center w-10 h-10 rounded-xl border transition ${s.sound ? 'bg-white border-line text-brand hover:border-brand-200' : 'bg-line-soft border-transparent text-ink-4'}`}><Icon size={18} /></button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6 }} className="absolute right-0 top-12 w-64 bg-white rounded-2xl border border-line shadow-lift p-4 z-40">
            <button role="switch" aria-checked={s.sound} onClick={() => setSound({ sound: !s.sound })} className="flex items-center justify-between w-full">
              <span className="text-sm font-semibold text-ink">Интерфейс дыбыстары</span>
              <span className={`relative w-10 h-6 rounded-full transition ${s.sound ? 'bg-brand' : 'bg-line'}`}><span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${s.sound ? 'left-[18px]' : 'left-0.5'}`} /></span>
            </button>
            <label className="block mt-4">
              <span className="flex justify-between text-xs text-ink-3 mb-1.5"><span>Дыбыс деңгейі</span><b className="text-ink">{Math.round(s.volume * 100)}%</b></span>
              <input type="range" min={0} max={1} step={0.05} value={s.volume} disabled={!s.sound} onChange={(e) => setSound({ volume: Number(e.target.value) })} onPointerUp={() => sound('success')} className="w-full accent-brand" aria-label="Дыбыс деңгейі" />
            </label>
            <p className="text-2xs text-ink-4 mt-3">Баптау осы құрылғыда сақталады. Толығырақ — «Жеке баптаулар».</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();
  const loc = useLocation();
  const nav = useNavigate();
  const current = NAV.find((n) => (n.to === '/' ? loc.pathname === '/' : loc.pathname.startsWith(n.to)));
  const group = NAV_GROUPS.find((g) => g.items.some((i) => i === current))?.title;
  useEffect(() => { setOpen(false); }, [loc.pathname]);
  return (
    <div className="min-h-screen bg-page">
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-[260px] z-30"><Sidebar /></aside>
      <AnimatePresence>
        {open && (
          <motion.div className="lg:hidden fixed inset-0 z-40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-navy-950/55" onClick={() => setOpen(false)} />
            <motion.aside className="absolute inset-y-0 left-0 w-[280px] max-w-[85vw]" initial={{ x: -300 }} animate={{ x: 0 }} exit={{ x: -300 }} transition={{ type: 'spring', damping: 30, stiffness: 300 }}>
              <Sidebar onNavigate={() => setOpen(false)} />
              <button onClick={() => setOpen(false)} aria-label="Мәзірді жабу" className="absolute top-3 right-3 grid place-items-center w-9 h-9 rounded-lg bg-white/10 text-white"><X size={18} /></button>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="lg:pl-[260px]">
        <header className="sticky top-0 z-20 bg-page/80 backdrop-blur-md border-b border-line/70">
          <div className="flex items-center gap-2.5 px-4 md:px-8 h-16 max-w-[1440px]">
            <button className="lg:hidden grid place-items-center w-10 h-10 -ml-1 rounded-xl hover:bg-white" onClick={() => setOpen(true)} aria-label="Мәзірді ашу"><Menu size={20} /></button>
            <div className="lg:hidden"><Logo small /></div>
            <div className="hidden lg:flex items-center gap-2 text-sm">
              {group && <span className="text-ink-4">{group}</span>}
              {group && <span className="text-ink-4">/</span>}
              <span className="font-semibold text-ink">{current?.label}</span>
            </div>
            <div className="flex-1" />
            {DEMO_MODE && <span className="hidden md:inline text-2xs font-semibold px-2.5 py-1 rounded-md bg-gold-50 text-gold-600 border border-gold-100">Жергілікті демо режим</span>}
            <SoundControl />
            <button onClick={() => nav('/lessons/new')} className="hidden sm:inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-brand text-white text-[13.5px] font-semibold shadow-glow hover:bg-brand-700 transition"><Plus size={16} /> Жаңа сабақ құру</button>
            <button onClick={() => nav('/settings')} aria-label="Профиль" className="hidden md:grid place-items-center w-10 h-10 rounded-xl bg-gold text-navy-900 font-bold">{user?.full_name?.[0] || 'М'}</button>
          </div>
        </header>
        <motion.main key={loc.pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, ease: 'easeOut' }} className="px-4 md:px-8 py-6 md:py-7 max-w-[1440px]">
          {children}
        </motion.main>
        {!loc.pathname.startsWith('/lessons') && <button onClick={() => nav('/lessons/new')} aria-label="Жаңа сабақ құру" className="sm:hidden fixed right-4 bottom-5 z-20 grid place-items-center w-14 h-14 rounded-2xl bg-brand text-white shadow-glow"><Plus size={24} /></button>}
      </div>
    </div>
  );
}
