import { FormEvent, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Eye, EyeOff, LogIn, KeyRound, ArrowLeft, ShieldCheck, Sparkles, Gamepad2 } from 'lucide-react';
import { KidsIllustration, Logo } from '../components/Illustrations';
import { Art } from '../components/Art';
import { Button, Field, Input } from '../components/ui';
import { useAuth } from '../lib/app';
import { post, DEMO_MODE } from '../lib/api';
import { DEMO_LOGIN } from '../lib/localBackend';

export default function Login() {
  const { user, login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation() as any;
  const [mode, setMode] = useState<'login' | 'recover'>('login');
  const [l, setL] = useState(DEMO_MODE ? DEMO_LOGIN.login : '');
  const [p, setP] = useState(DEMO_MODE ? DEMO_LOGIN.password : '');
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to={loc.state?.from || '/'} replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (l.trim().length < 3) return setErr('Логин немесе email енгізіңіз');
    if (mode === 'login' && p.length < 6) return setErr('Құпиясөз кемінде 6 таңба');
    setBusy(true);
    try {
      if (mode === 'login') { await login(l.trim(), p, remember); nav(loc.state?.from || '/', { replace: true }); }
      else { const r = await post<{ message: string }>('/api/auth/recover', { login: l.trim() }); setInfo(r.message); }
    } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-[1.1fr_1fr] bg-page">
      <div className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-night p-12 text-white">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-brand/30 blur-3xl" />
        <div className="absolute bottom-0 -left-20 w-80 h-80 rounded-full bg-lavender/25 blur-3xl" />
        <Logo light />
        <div className="relative">
          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-4xl xl:text-[44px] font-bold leading-[1.1] tracking-tight">
            Бір сабақ.<br />Әр түрлі қажеттілік.<br /><span className="text-lavender-200">Әр балаға — мүмкіндік.</span>
          </motion.h1>
          <p className="mt-5 text-blue-100 max-w-md">Бастауыш сынып мұғалімдеріне арналған инклюзивті платформа: жасанды интеллект оқу материалын әр оқушының қажеттілігіне бейімдейді.</p>
          <div className="mt-8 grid grid-cols-3 gap-3 max-w-lg">
            {[[Sparkles, 'AI бейімдеу'], [Gamepad2, '12 бейімделгіш ойын'], [ShieldCheck, 'Оқушыға тіркелгі қажет емес']].map(([I, t]: any) => (
              <div key={t} className="rounded-2xl bg-white/10 backdrop-blur p-3 text-sm"><I size={20} className="text-accent mb-2" />{t}</div>
            ))}
          </div>
        </div>
        <Art name={['login.webp', 'login.png', 'hero.webp', 'hero.png']} alt="Бірге оқитын түрлі мүмкіндігі бар балалар" className="relative w-full max-w-xl aspect-[16/10] rounded-3xl overflow-hidden" imgClassName="object-cover" eager fallback={<KidsIllustration className="relative w-full max-w-xl" />} />
      </div>

      <div className="flex items-center justify-center p-5 md:p-10">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
          <div className="lg:hidden mb-8 flex flex-col items-center gap-4"><Logo /><KidsIllustration className="w-64" /></div>
          <div className="bg-white rounded-3xl shadow-lift border border-line p-6 md:p-8">
            {mode === 'recover' && <button onClick={() => { setMode('login'); setInfo(null); setErr(null); }} className="inline-flex items-center gap-1 text-sm text-ink-3 hover:text-ink mb-4"><ArrowLeft size={16} /> Кіруге оралу</button>}
            <h2 className="text-2xl font-bold text-ink">{mode === 'login' ? 'Қош келдіңіз!' : 'Құпиясөзді қалпына келтіру'}</h2>
            <p className="text-sm text-ink-3 mt-1 mb-6">{mode === 'login' ? 'Мұғалім тіркелгісіне кіріңіз' : 'Логиніңізді енгізіңіз — сұрау мектеп әкімшісіне жіберіледі.'}</p>
            <form onSubmit={submit} className="space-y-4" noValidate>
              <Field label="Логин немесе email"><Input autoComplete="username" value={l} onChange={(e) => setL(e.target.value)} placeholder="мысалы: admin" autoFocus /></Field>
              {mode === 'login' && (
                <Field label="Құпиясөз">
                  <div className="relative">
                    <Input type={show ? 'text' : 'password'} autoComplete="current-password" value={p} onChange={(e) => setP(e.target.value)} placeholder="••••••••" className="pr-11" />
                    <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Құпиясөзді жасыру' : 'Құпиясөзді көрсету'} className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-ink-4 hover:text-ink">{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
                  </div>
                </Field>
              )}
              {mode === 'login' && (
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 text-sm text-ink-2 cursor-pointer"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="w-4 h-4 accent-brand rounded" /> Мені есте сақта</label>
                  <button type="button" onClick={() => { setMode('recover'); setErr(null); }} className="text-sm font-semibold text-brand hover:underline">Құпиясөзді ұмыттыңыз ба?</button>
                </div>
              )}
              {err && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} role="alert" className="text-sm text-danger bg-danger-50 rounded-xl px-3 py-2">{err}</motion.p>}
              {info && <p className="text-sm text-success bg-success-50 rounded-xl px-3 py-2">{info}</p>}
              <Button type="submit" size="lg" loading={busy} className="w-full" icon={mode === 'login' ? <LogIn size={18} /> : <KeyRound size={18} />}>{mode === 'login' ? 'Кіру' : 'Сұрау жіберу'}</Button>
            </form>
            {DEMO_MODE && <p className="mt-5 text-xs text-gold-600 bg-gold-50 rounded-xl p-3">Жергілікті демо режим: деректер осы браузерде ғана сақталады. Демо кіру: <b>{DEMO_LOGIN.login}</b> / <b>{DEMO_LOGIN.password}</b></p>}
          </div>
          <p className="text-center text-xs text-ink-4 mt-6">Оқушыларға жеке тіркелгі қажет емес — платформаны тек мұғалім басқарады.</p>
        </motion.div>
      </div>
    </div>
  );
}
