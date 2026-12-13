import { FormEvent, useEffect, useState } from 'react';
import { R, Student, ClassRow } from '../lib/api';
import { useToast } from '../lib/app';
import { Button, Field, Input, Modal, Select, Textarea } from './ui';
import { NeedsSelector, Avatar } from './Learning';
import { useArtList } from './Art';

const AVATARS = ['🦊', '🐻', '🐼', '🦁', '🐯', '🐨', '🐰', '🦉', '🐬', '🦋', '🌟', '🚀', '📖', '🎨', '⚽', '🎵'];

export function StudentForm({ open, onClose, student, classes, defaultClass, onSaved }: { open: boolean; onClose: () => void; student?: Student | null; classes: ClassRow[]; defaultClass?: number | null; onSaved: (s: Student) => void }) {
  const toast = useToast();
  const [f, setF] = useState<any>({});
  const [err, setErr] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const imgAvatars = useArtList('avatars/').map((f) => `img:${f}`);
  useEffect(() => {
    if (open) setF(student ? { ...student } : { full_name: '', class_id: defaultClass ?? classes[0]?.id ?? '', avatar: AVATARS[Math.floor(Math.random() * AVATARS.length)], preferences: '', notes: '', needs: [], supports: [] });
    setErr({});
  }, [open, student]); // eslint-disable-line

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (!f.full_name || f.full_name.trim().length < 2) er.full_name = 'Аты-жөнін енгізіңіз (кемінде 2 таңба)';
    setErr(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try {
      const body = { full_name: f.full_name.trim(), class_id: f.class_id || null, avatar: f.avatar, preferences: f.preferences, notes: f.notes, needs: f.needs, supports: f.supports };
      const s = student ? await R.update<Student>('students', student.id, body) : await R.create<Student>('students', body);
      toast('success', student ? 'Профиль жаңартылды' : 'Оқушы қосылды');
      onSaved(s);
      onClose();
    } catch (e: any) { toast('error', e.message); } finally { setBusy(false); }
  };

  return (
    <Modal open={open} onClose={onClose} title={student ? 'Оқушы профилін өңдеу' : 'Жаңа оқушы қосу'} wide>
      <form onSubmit={submit} className="space-y-5" noValidate>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Аты-жөні *" error={err.full_name}><Input value={f.full_name || ''} onChange={(e) => setF({ ...f, full_name: e.target.value })} placeholder="Мысалы: Әлия Серікқызы" /></Field>
          <Field label="Сынып">
            <Select value={f.class_id ?? ''} onChange={(e) => setF({ ...f, class_id: e.target.value ? Number(e.target.value) : null })}>
              <option value="">— Сыныпсыз —</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </Field>
        </div>
        <Field label="Аватар">
          <div className="flex flex-wrap gap-2">{[...imgAvatars, ...AVATARS].map((a) => <button type="button" key={a} onClick={() => setF({ ...f, avatar: a })} aria-pressed={f.avatar === a} aria-label="Аватар" className={`grid place-items-center w-12 h-12 text-2xl rounded-xl border-2 overflow-hidden ${f.avatar === a ? 'border-brand bg-brand-50' : 'border-line'}`}>{a.startsWith('img:') ? <Avatar s={{ avatar: a, full_name: '' }} size={40} /> : a}</button>)}</div>
        </Field>
        <Field label="Оқу артықшылықтары" hint="Мысалы: суретпен жұмыс істегенді ұнатады, тыңдап жақсы есте сақтайды"><Input value={f.preferences || ''} onChange={(e) => setF({ ...f, preferences: e.target.value })} /></Field>
        <div>
          <div className="text-sm font-semibold text-ink-2 mb-2">Жеке оқу қажеттіліктері мен қолдау тәсілдері</div>
          <NeedsSelector needs={f.needs || []} supports={f.supports || []} onChange={(needs, supports) => setF({ ...f, needs, supports })} compact />
        </div>
        <Field label="Мұғалім ескертпесі" hint="Тек педагогикалық ақпарат. Медициналық құпия деректерді енгізбеңіз."><Textarea value={f.notes || ''} onChange={(e) => setF({ ...f, notes: e.target.value })} rows={3} /></Field>
        <div className="flex justify-end gap-2 pt-2 sticky bottom-0 bg-white pb-1">
          <Button type="button" variant="secondary" onClick={onClose}>Болдырмау</Button>
          <Button type="submit" loading={busy}>{student ? 'Сақтау' : 'Қосу'}</Button>
        </div>
      </form>
    </Modal>
  );
}
