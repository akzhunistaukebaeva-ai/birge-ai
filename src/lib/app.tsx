import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';
import { get, post, setUnauthorizedHandler, Teacher } from './api';
import { sound, setSound, subscribeSound } from './sound';
import { put } from './api';
import { loadServerTTS } from './speech';

// ---------- Toast ----------
type ToastKind = 'success' | 'error' | 'info';
interface ToastItem { id: number; kind: ToastKind; text: string }
const ToastCtx = createContext<(kind: ToastKind, text: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const push = useCallback((kind: ToastKind, text: string) => {
    const id = Date.now() + Math.random();
    setItems((x) => [...x.slice(-3), { id, kind, text }]);
    sound(kind === 'success' ? 'success' : 'notify');
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), kind === 'error' ? 6000 : 3800);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="fixed z-[100] bottom-4 right-4 left-4 sm:left-auto flex flex-col gap-2 items-end pointer-events-none" aria-live="polite">
        <AnimatePresence>
          {items.map((t) => (
            <motion.div key={t.id} initial={{ opacity: 0, y: 16, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, x: 40 }}
              className="pointer-events-auto flex items-start gap-3 rounded-xl pl-3 pr-3 py-3 shadow-lift bg-white border border-line max-w-sm w-full sm:w-[360px]">
              <span className={`grid place-items-center w-8 h-8 rounded-lg shrink-0 ${t.kind === 'success' ? 'bg-success-50 text-success' : t.kind === 'error' ? 'bg-danger-50 text-danger' : 'bg-brand-50 text-brand'}`}>{t.kind === 'success' ? <CheckCircle2 size={17} /> : t.kind === 'error' ? <AlertTriangle size={17} /> : <Info size={17} />}</span>
              <p className="text-[13.5px] text-ink-2 flex-1 pt-1.5">{t.text}</p>
              <button aria-label="Жабу" data-sound="none" onClick={() => setItems((x) => x.filter((i) => i.id !== t.id))} className="text-ink-4 hover:text-ink pt-1.5"><X size={16} /></button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}

// ---------- Auth ----------
interface AuthState { user: Teacher | null; loading: boolean; login: (l: string, p: string, r: boolean) => Promise<void>; logout: () => Promise<void>; refresh: () => Promise<void>; setUser: (u: Teacher) => void }
const AuthCtx = createContext<AuthState>(null as any);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Teacher | null>(null);
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(async () => {
    try { const r = await get<{ user: Teacher }>('/api/auth/me'); setUser(r.user); } catch { setUser(null); } finally { setLoading(false); }
  }, []);
  useEffect(() => { setUnauthorizedHandler(() => setUser(null)); refresh(); }, [refresh]);
  // Дыбыс баптауы: осы құрылғыдағы таңдау басым; жаңа құрылғыда тіркелгідегі баптау қолданылады
  useEffect(() => {
    if (!user) return;
    loadServerTTS(true);
    let hasLocal = false;
    try { hasLocal = Boolean(localStorage.getItem('birge_sound')); } catch { /* */ }
    if (!hasLocal && user.settings && Object.keys(user.settings).length) setSound(user.settings as any);
    let t: number | undefined;
    const unsub = subscribeSound((s) => { clearTimeout(t); t = window.setTimeout(() => put('/api/me', { settings: s }).catch(() => {}), 800); });
    return () => { clearTimeout(t); unsub(); };
  }, [user?.id]); // eslint-disable-line
  const login = async (l: string, p: string, r: boolean) => {
    const res = await post<{ user: Teacher }>('/api/auth/login', { login: l, password: p, remember: r });
    setUser(res.user);
  };
  const logout = async () => { await post('/api/auth/logout').catch(() => {}); setUser(null); };
  return <AuthCtx.Provider value={{ user, loading, login, logout, refresh, setUser }}>{children}</AuthCtx.Provider>;
}

// ---------- Деректерді жүктеу ----------
export function useData<T>(fn: () => Promise<T>, deps: any[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true);
    try { setData(await fn()); setError(null); } catch (e: any) { setError(e.message); } finally { setLoading(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => { load(); }, [load]);
  return { data, error, loading, reload: load, setData };
}
