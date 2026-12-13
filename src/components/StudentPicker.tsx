import { Student } from '../lib/api';
import { Avatar } from './Learning';

/** Оқушыны таңдау жолағы — бейімдеу бірден осы оқушыға ауысады */
export function StudentPicker({ students, value, onChange, allowNone, noneLabel = 'Жаттығу (оқушысыз)' }: { students: Student[]; value: number | null; onChange: (id: number | null) => void; allowNone?: boolean; noneLabel?: string }) {
  return (
    <div className="flex gap-2 overflow-x-auto scrollbar-thin pb-1" role="radiogroup" aria-label="Оқушыны таңдау">
      {allowNone && (
        <button role="radio" aria-checked={value === null} onClick={() => onChange(null)} className={`shrink-0 flex items-center gap-2 rounded-2xl border-2 px-3 py-2 text-sm font-semibold ${value === null ? 'border-navy bg-navy text-white' : 'border-line bg-white text-ink-2'}`}>🎯 {noneLabel}</button>
      )}
      {students.map((s) => (
        <button key={s.id} role="radio" aria-checked={value === s.id} onClick={() => onChange(s.id)} className={`shrink-0 flex items-center gap-2 rounded-2xl border-2 pl-1.5 pr-3 py-1.5 text-sm font-semibold transition ${value === s.id ? 'border-brand bg-brand-50 text-ink shadow-card' : 'border-line bg-white text-ink-2 hover:border-brand/30'}`}>
          <Avatar s={s} size={32} />{s.full_name}
        </button>
      ))}
    </div>
  );
}
