import { ButtonHTMLAttributes, ReactNode, InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes, useEffect, forwardRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Loader2, X, AlertTriangle, Sparkles, FlaskConical, Check, ChevronDown, PenLine } from 'lucide-react';
import { Art } from './Art';

// ---------- Батырмалар ----------
type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success' | 'soft' | 'dark' | 'gold';
const VARIANTS: Record<Variant, string> = {
  primary: 'bg-brand text-white shadow-glow hover:bg-brand-700 active:bg-brand-800',
  secondary: 'bg-white text-ink border border-line shadow-xs hover:border-brand-200 hover:bg-brand-25',
  ghost: 'text-ink-2 hover:bg-line-soft hover:text-ink',
  danger: 'bg-danger text-white hover:brightness-95',
  success: 'bg-success text-white hover:brightness-95 shadow-[0_8px_20px_-10px_rgba(18,165,124,.8)]',
  soft: 'bg-brand-50 text-brand-700 hover:bg-brand-100',
  dark: 'bg-navy text-white hover:bg-navy-700',
  gold: 'bg-gold text-navy-900 hover:brightness-105 shadow-[0_8px_20px_-10px_rgba(232,178,58,.9)]',
};
const SIZES = { xs: 'h-8 px-2.5 text-xs gap-1.5 rounded-lg', sm: 'h-9 px-3 text-[13px] gap-1.5 rounded-xl', md: 'h-10 px-4 text-[13.5px] gap-2 rounded-xl', lg: 'h-12 px-5 text-[15px] gap-2 rounded-xl' };

export function Button({ variant = 'primary', loading, icon, iconRight, children, className = '', size = 'md', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; loading?: boolean; icon?: ReactNode; iconRight?: ReactNode; size?: keyof typeof SIZES }) {
  return (
    <button {...p} disabled={p.disabled || loading}
      className={`inline-flex items-center justify-center font-semibold whitespace-nowrap select-none transition-all duration-150 active:scale-[.98] disabled:opacity-50 disabled:pointer-events-none ${SIZES[size]} ${VARIANTS[variant]} ${className}`}>
      {loading ? <Loader2 size={16} className="animate-spin" /> : icon}
      {children}
      {iconRight}
    </button>
  );
}

export function IconButton({ label, children, className = '', tone = 'default', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; tone?: 'default' | 'danger' | 'brand' }) {
  const t = tone === 'danger' ? 'text-ink-3 hover:text-danger hover:bg-danger-50' : tone === 'brand' ? 'text-brand hover:bg-brand-25' : 'text-ink-3 hover:text-ink hover:bg-line-soft';
  return <button {...p} aria-label={label} title={label} className={`grid place-items-center w-9 h-9 rounded-xl transition ${t} ${className}`}>{children}</button>;
}

// ---------- Карталар мен құрылым ----------
export function Card({ children, className = '', hover = false, padded = false, ...p }: { children: ReactNode; className?: string; hover?: boolean; padded?: boolean } & React.HTMLAttributes<HTMLDivElement>) {
  return <div {...p} className={`bg-white rounded-2xl border border-line shadow-card ${padded ? 'p-5' : ''} ${hover ? 'transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lift hover:border-brand-100' : ''} ${className}`}>{children}</div>;
}

export function SectionHeader({ title, subtitle, action, icon }: { title: string; subtitle?: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 mb-4">
      <div className="flex items-center gap-2.5 min-w-0">
        {icon && <span className="grid place-items-center w-8 h-8 rounded-lg bg-brand-50 text-brand shrink-0">{icon}</span>}
        <div className="min-w-0">
          <h2 className="card-title truncate">{title}</h2>
          {subtitle && <p className="text-xs text-ink-3 mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

export function PageHeader({ title, subtitle, actions, icon, eyebrow }: { title: string; subtitle?: string; actions?: ReactNode; icon?: ReactNode; eyebrow?: string }) {
  return (
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
      <div className="flex items-start gap-3.5 min-w-0">
        {icon && <div className="hidden sm:grid place-items-center w-11 h-11 rounded-xl bg-white border border-line shadow-xs text-brand shrink-0 [&>svg]:w-5 [&>svg]:h-5">{icon}</div>}
        <div className="min-w-0">
          {eyebrow && <div className="eyebrow mb-0.5">{eyebrow}</div>}
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          {subtitle && <p className="text-ink-3 mt-1 text-sm max-w-2xl">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap gap-2 md:justify-end">{actions}</div>}
    </div>
  );
}

// ---------- Форма ----------
export function Field({ label, error, hint, children, required }: { label: string; error?: string; hint?: string; children: ReactNode; required?: boolean }) {
  return (
    <label className="block">
      <span className="block text-[13px] font-semibold text-ink-2 mb-1.5">{label}{required && <span className="text-danger ml-0.5">*</span>}</span>
      {children}
      {hint && !error && <span className="block text-xs text-ink-4 mt-1.5">{hint}</span>}
      {error && <span role="alert" className="block text-xs text-danger mt-1.5">{error}</span>}
    </label>
  );
}
const inputCls = 'w-full rounded-xl border border-line bg-white px-3.5 h-10 text-[14px] text-ink placeholder:text-ink-4 shadow-xs transition hover:border-brand-200 focus:outline-none focus:ring-4 focus:ring-brand/12 focus:border-brand disabled:bg-line-soft disabled:text-ink-3';
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>((p, ref) => <input ref={ref} {...p} className={`${inputCls} ${p.className || ''}`} />);
export const Textarea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} className={`${inputCls} h-auto py-2.5 min-h-[92px] leading-relaxed ${p.className || ''}`} />;
export const Select = ({ className = '', ...p }: SelectHTMLAttributes<HTMLSelectElement>) => (
  <div className="relative">
    <select {...p} className={`${inputCls} appearance-none pr-9 cursor-pointer ${className}`} />
    <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-4 pointer-events-none" />
  </div>
);

/** Таңдау чиптері: бір немесе бірнеше мән */
export function ChipGroup({ options, value, onChange, multi }: { options: { id: string; label: string; icon?: ReactNode }[]; value: string[] | string; onChange: (v: any) => void; multi?: boolean }) {
  const sel = (id: string) => (multi ? (value as string[]).includes(id) : value === id);
  return (
    <div className="flex flex-wrap gap-1.5" role={multi ? 'group' : 'radiogroup'}>
      {options.map((o) => (
        <button key={o.id} type="button" role={multi ? 'checkbox' : 'radio'} aria-checked={sel(o.id)}
          onClick={() => onChange(multi ? (sel(o.id) ? (value as string[]).filter((x) => x !== o.id) : [...(value as string[]), o.id]) : o.id)}
          className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[13px] font-medium border transition ${sel(o.id) ? 'bg-navy text-white border-navy' : 'bg-white text-ink-2 border-line hover:border-brand-200'}`}>
          {sel(o.id) && multi && <Check size={13} />}{o.icon}{o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ on, onChange, label, description }: { on: boolean; onChange: (v: boolean) => void; label: string; description?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex items-center justify-between gap-4 w-full py-3 text-left">
      <span><span className="block text-sm font-medium text-ink">{label}</span>{description && <span className="block text-xs text-ink-3 mt-0.5">{description}</span>}</span>
      <span className={`relative shrink-0 w-10 h-6 rounded-full transition ${on ? 'bg-brand' : 'bg-line'}`}><span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${on ? 'left-[18px]' : 'left-0.5'}`} /></span>
    </button>
  );
}

// ---------- Белгілер ----------
type BadgeColor = 'blue' | 'green' | 'amber' | 'rose' | 'slate' | 'violet' | 'gold';
const BADGE: Record<BadgeColor, string> = {
  blue: 'bg-brand-50 text-brand-700', green: 'bg-success-50 text-success', amber: 'bg-gold-50 text-gold-600', rose: 'bg-danger-50 text-danger',
  slate: 'bg-line-soft text-ink-2', violet: 'bg-lavender-50 text-lavender-700', gold: 'bg-gold-50 text-gold-600',
};
export function Badge({ children, color = 'blue', className = '' }: { children: ReactNode; color?: BadgeColor; className?: string }) {
  return <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-2xs font-semibold ${BADGE[color]} ${className}`}>{children}</span>;
}

export function SourceBadge({ source, model }: { source: string; model?: string | null }) {
  if (source === 'ai') return <Badge color="violet"><Sparkles size={11} /> AI генерациясы{model ? ` · ${model}` : ''}</Badge>;
  if (source === 'demo' || source === 'rule') return <Badge color="amber"><FlaskConical size={11} /> Демо: ереже негізінде (AI емес)</Badge>;
  return <Badge color="slate"><PenLine size={11} /> Мұғалім құрастырған</Badge>;
}

// ---------- Күйлер ----------
export function Skeleton({ className = '' }: { className?: string }) { return <div className={`skeleton rounded-xl ${className}`} />; }
export function PageSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Жүктелуде">
      <Skeleton className="h-9 w-64" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[104px]" />)}</div>
      <div className="grid lg:grid-cols-3 gap-4"><Skeleton className="h-72 lg:col-span-2" /><Skeleton className="h-72" /></div>
    </div>
  );
}

export function EmptyState({ title, text, action, art = '📚', compact, illustration }: { title: string; text?: string; action?: ReactNode; art?: ReactNode; compact?: boolean; illustration?: string }) {
  const box = (
    <div className="mx-auto mb-4 relative w-16 h-16">
      <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-brand-50 to-lavender-50 rotate-6" />
      <div className="absolute inset-0 rounded-2xl bg-white border border-line shadow-card grid place-items-center text-3xl">{art}</div>
    </div>
  );
  return (
    <div className={`text-center ${compact ? 'py-7' : 'py-12'} px-6`}>
      {illustration && !compact ? <Art name={[`empty/${illustration}.webp`, `empty/${illustration}.png`]} alt="" className="mx-auto mb-4 w-48 aspect-[4/3]" imgClassName="object-contain" fallback={box} /> : box}
      <h3 className="font-semibold text-ink">{title}</h3>
      {text && <p className="text-ink-3 text-sm mt-1 max-w-sm mx-auto">{text}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

export function ErrorState({ text, onRetry }: { text: string; onRetry?: () => void }) {
  return (
    <Card className="p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4 border-danger/20">
      <span className="grid place-items-center w-10 h-10 rounded-xl bg-danger-50 text-danger"><AlertTriangle size={18} /></span>
      <p className="text-sm text-ink-2 flex-1">{text}</p>
      {onRetry && <Button variant="secondary" size="sm" onClick={onRetry}>Қайталау</Button>}
    </Card>
  );
}

export function Notice({ tone = 'info', title, children, icon }: { tone?: 'info' | 'warn' | 'success'; title?: string; children: ReactNode; icon?: ReactNode }) {
  const c = tone === 'warn' ? 'bg-gold-50 border-gold-100 text-[#7A5A10]' : tone === 'success' ? 'bg-success-50 border-success/20 text-[#0B6B50]' : 'bg-brand-25 border-brand-100 text-brand-800';
  return (
    <div className={`flex gap-3 rounded-xl border px-4 py-3 text-sm ${c}`}>
      <span className="shrink-0 mt-0.5">{icon || <AlertTriangle size={16} />}</span>
      <div>{title && <b className="block font-semibold">{title}</b>}{children}</div>
    </div>
  );
}

// ---------- Модаль ----------
export function Modal({ open, onClose, title, subtitle, children, wide, footer }: { open: boolean; onClose: () => void; title: string; subtitle?: string; children: ReactNode; wide?: boolean | 'xl'; footer?: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', h); document.body.style.overflow = ''; };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-navy-950/45 backdrop-blur-[2px]" onClick={onClose} />
          <motion.div role="dialog" aria-modal="true" aria-label={title} initial={{ y: 30, opacity: 0, scale: 0.98 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 20, opacity: 0 }} transition={{ type: 'spring', damping: 28, stiffness: 340 }}
            className={`relative w-full ${wide === 'xl' ? 'sm:max-w-5xl' : wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'} max-h-[92vh] flex flex-col bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl`}>
            <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-line-soft">
              <div><h2 className="text-lg font-semibold">{title}</h2>{subtitle && <p className="text-xs text-ink-3 mt-0.5">{subtitle}</p>}</div>
              <IconButton label="Жабу" onClick={onClose} className="-mr-2 -mt-1"><X size={18} /></IconButton>
            </div>
            <div className="p-6 overflow-y-auto scrollbar-thin">{children}</div>
            {footer && <div className="px-6 py-4 border-t border-line-soft flex justify-end gap-2 bg-page/60 rounded-b-3xl">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Confirm({ open, title, text, onCancel, onConfirm, loading, confirmText = 'Жою' }: { open: boolean; title: string; text: string; onCancel: () => void; onConfirm: () => void; loading?: boolean; confirmText?: string }) {
  return (
    <Modal open={open} onClose={onCancel} title={title} footer={<><Button variant="secondary" onClick={onCancel}>Болдырмау</Button><Button variant="danger" loading={loading} onClick={onConfirm}>{confirmText}</Button></>}>
      <p className="text-ink-2 text-sm">{text}</p>
    </Modal>
  );
}

// ---------- Прогресс ----------
export function ProgressRing({ value, size = 88, stroke = 8, color = '#2F5BEA', track = '#EEF3FF', label, children }: { value: number; size?: number; stroke?: number; color?: string; track?: string; label?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative inline-grid place-items-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <motion.circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c - (c * Math.min(100, Math.max(0, value))) / 100 }} transition={{ duration: 1, ease: 'easeOut' }} />
      </svg>
      <div className="absolute text-center leading-none">
        {children ?? <><div className="font-bold text-ink" style={{ fontSize: Math.max(12, size / 4.6) }}>{value}%</div>{label && <div className="text-[10px] text-ink-3 mt-1">{label}</div>}</>}
      </div>
    </div>
  );
}

export function ProgressBar({ value, color = 'bg-brand', className = '' }: { value: number; color?: string; className?: string }) {
  return (
    <div className={`h-2 rounded-full bg-brand-50 overflow-hidden ${className}`} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <motion.div className={`h-full rounded-full ${color}`} initial={{ width: 0 }} animate={{ width: `${Math.min(100, value)}%` }} transition={{ duration: 0.6 }} />
    </div>
  );
}

/** Қадамдық көрсеткіш (шебер, сабақ кезеңдері) */
export function Stepper({ steps, current, onStep, canGo }: { steps: { id: string; title: string; hint?: string }[]; current: number; onStep?: (i: number) => void; canGo?: (i: number) => boolean }) {
  return (
    <ol className="flex items-start gap-1 overflow-x-auto no-scrollbar" aria-label="Қадамдар">
      {steps.map((s, i) => {
        const done = i < current, active = i === current, enabled = onStep && (canGo ? canGo(i) : true);
        return (
          <li key={s.id} className="flex-1 min-w-[88px]">
            <button type="button" disabled={!enabled} onClick={() => onStep?.(i)} aria-current={active ? 'step' : undefined} className="w-full text-left group disabled:cursor-default">
              <div className="flex items-center gap-2">
                <span className={`grid place-items-center w-7 h-7 rounded-full text-xs font-bold shrink-0 transition ${done ? 'bg-success text-white' : active ? 'bg-brand text-white ring-4 ring-brand-100' : 'bg-line-soft text-ink-3'}`}>{done ? <Check size={14} /> : i + 1}</span>
                {i < steps.length - 1 && <span className={`h-0.5 flex-1 rounded-full ${done ? 'bg-success' : 'bg-line'}`} />}
              </div>
              <div className={`text-xs mt-2 pr-2 leading-tight ${active ? 'text-ink font-semibold' : 'text-ink-3'}`}>{s.title}</div>
              {s.hint && <div className="text-2xs text-ink-4 pr-2 hidden md:block">{s.hint}</div>}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

export function Tabs({ tabs, value, onChange }: { tabs: { id: string; label: string; count?: number }[]; value: string; onChange: (id: string) => void }) {
  return (
    <div className="inline-flex max-w-full overflow-x-auto no-scrollbar gap-0.5 p-1 bg-white rounded-xl border border-line shadow-xs" role="tablist">
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={value === t.id} onClick={() => onChange(t.id)}
          className={`relative shrink-0 px-3.5 h-8 text-[13px] font-semibold rounded-lg transition ${value === t.id ? 'text-white' : 'text-ink-3 hover:text-ink'}`}>
          {value === t.id && <motion.span layoutId={`tab-${tabs.map((x) => x.id).join('')}`} className="absolute inset-0 rounded-lg bg-navy" transition={{ type: 'spring', damping: 30, stiffness: 380 }} />}
          <span className="relative">{t.label}{t.count !== undefined && <span className={`ml-1.5 text-2xs ${value === t.id ? 'text-white/70' : 'text-ink-4'}`}>{t.count}</span>}</span>
        </button>
      ))}
    </div>
  );
}

/** **қалың** белгілерін ерекшеленген сөзге айналдырады */
export function RichText({ text, className = '' }: { text: string; className?: string }) {
  const paras = String(text || '').split(/\n{2,}/);
  return (
    <div className={className}>
      {paras.map((p, i) => (
        <p key={i} className="mb-3 last:mb-0 whitespace-pre-line">
          {p.split(/(\*\*[^*]+\*\*)/g).map((seg, j) => (seg.startsWith('**') ? <mark key={j} className="bg-gold-100 text-ink rounded px-1 font-semibold">{seg.slice(2, -2)}</mark> : <span key={j}>{seg}</span>))}
        </p>
      ))}
    </div>
  );
}

export const fmtDate = (s?: string | null) => {
  if (!s) return '—';
  const d = new Date(s.includes('T') ? s : s.replace(' ', 'T') + 'Z'); // SQLite уақыты — UTC
  if (isNaN(+d)) return s;
  const M = ['қаң', 'ақп', 'нау', 'сәу', 'мам', 'мау', 'шіл', 'там', 'қыр', 'қаз', 'қар', 'жел'];
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getDate()} ${M[d.getMonth()]}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
export const relTime = (s?: string | null) => {
  if (!s) return '';
  const d = new Date(s.includes('T') ? s : s.replace(' ', 'T') + 'Z');
  const m = Math.round((Date.now() - +d) / 60000);
  if (m < 1) return 'жаңа ғана';
  if (m < 60) return `${m} мин бұрын`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} сағ бұрын`;
  return fmtDate(s);
};
