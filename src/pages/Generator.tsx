import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Sparkles, Wand2, Save, Download, Printer, UserCheck, Columns2, Trash2, FileText, AlertTriangle } from 'lucide-react';
import { R, post, get, Student, ClassRow, Lesson, Material, MaterialContent } from '../lib/api';
import { useData, useToast } from '../lib/app';
import { MATERIAL_FORMATS, presentationFor, describePresentation } from '@shared/needs.js';
import { STORY_META, STORY_SOURCE_TEXT } from '@shared/story.js';
import { Button, Card, PageHeader, PageSkeleton, Field, Input, Select, Textarea, Badge, SourceBadge, EmptyState, Tabs, Modal, Confirm, fmtDate } from '../components/ui';
import { NeedsSelector, MaterialView } from '../components/Learning';

type Gen = { content: MaterialContent; source: string; model?: string; generation_id?: string; notice?: string; usage?: any };

export function materialToHtml(title: string, c: MaterialContent, p: any) {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const t = (s: string) => esc(s).replace(/\*\*([^*]+)\*\*/g, '<mark>$1</mark>').replace(/\n/g, '<br>');
  const sec = (h: string, body: string) => `<section><h2>${h}</h2>${body}</section>`;
  const list = (a?: string[]) => (a?.length ? `<ul>${a.map((x) => `<li>${t(x)}</li>`).join('')}</ul>` : '');
  let html = '';
  if (c.adaptedText) html += sec('Бейімделген мәтін', `<p>${t(c.adaptedText)}</p>`);
  if (c.simplified) html += sec('Жеңілдетілген түсіндірме', `<p>${t(c.simplified)}</p>`);
  if (c.shortVersion) html += sec('Қысқа нұсқа', `<p>${t(c.shortVersion)}</p>`);
  if (c.syllables) html += sec('Буынға бөлінген нұсқа', `<p>${t(c.syllables)}</p>`);
  if (c.vocabulary?.length) html += sec('Маңызды сөздер', `<ul>${c.vocabulary.map((v) => `<li><b>${esc(v.word)}</b> — ${esc(v.meaning)}</li>`).join('')}</ul>`);
  if (c.visualSuggestions?.length) html += sec('Көрнекі оқу ұсыныстары', list(c.visualSuggestions));
  if (c.questions?.length) html += sec('Сұрақтар', `<ol>${c.questions.map((q) => `<li>${t(q.q)}${q.options?.length ? `<div class="opts">${q.options.map((o, i) => `<span>${q.pics?.[i] || '☐'} ${esc(o)}</span>`).join('')}</div>` : '<div class="line"></div>'}</li>`).join('')}</ol>`);
  if (c.assignments?.length) html += sec('Өзіндік тапсырмалар', list(c.assignments));
  if (c.activities?.length) html += sec('Интерактивті әрекеттер', list(c.activities));
  if (c.teacherGuidance?.length) html += sec('Мұғалімге нұсқау', list(c.teacherGuidance));
  const fs = Math.round(16 * (p?.fontScale || 1));
  return `<!doctype html><html lang="kk"><head><meta charset="utf-8"><title>${esc(title)}</title><style>
body{font-family:Arial,sans-serif;max-width:780px;margin:24px auto;padding:0 20px;font-size:${fs}px;line-height:1.6;color:${p?.highContrast ? '#000' : '#1e293b'}}
h1{color:#102D63}h2{color:#2563EB;font-size:1.1em;border-bottom:2px solid #EAF3FF;padding-bottom:4px}
mark{background:#FDE68A;padding:0 3px;border-radius:3px}.opts span{display:inline-block;border:1px solid #cbd5e1;border-radius:8px;padding:4px 10px;margin:4px 6px 0 0}
.line{border-bottom:1px dashed #94a3b8;height:28px}section{page-break-inside:avoid;margin-bottom:18px}
</style></head><body><h1>${esc(title)}</h1>${html}<p style="font-size:11px;color:#94a3b8">Бірге AI платформасында дайындалды.</p></body></html>`;
}

export function downloadMaterial(title: string, c: MaterialContent, p: any) {
  const blob = new Blob([materialToHtml(title, c, p)], { type: 'text/html;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${title.replace(/[^\p{L}\p{N} _-]/gu, '').slice(0, 60) || 'material'}.html`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export function printMaterial(title: string, c: MaterialContent, p: any) {
  const w = window.open('', '_blank');
  if (!w) return false;
  w.document.write(materialToHtml(title, c, p));
  w.document.close();
  setTimeout(() => w.print(), 400);
  return true;
}

export default function Generator() {
  const toast = useToast();
  const [sp] = useSearchParams();
  const classes = useData(() => R.list<ClassRow>('classes'));
  const students = useData(() => R.list<Student>('students'));
  const lessons = useData(() => R.list<Lesson>('lessons'));
  const mats = useData(() => R.list<Material>('materials'));
  const ai = useData(() => get('/api/ai/status'));
  const [tab, setTab] = useState('create');
  const [classId, setClassId] = useState<number | ''>('');
  const [studentId, setStudentId] = useState<number | ''>(Number(sp.get('student')) || '');
  const [lessonId, setLessonId] = useState<number | ''>('');
  const [subject, setSubject] = useState(STORY_META.subject);
  const [grade, setGrade] = useState(STORY_META.grade);
  const [topic, setTopic] = useState(`${STORY_META.author} — «${STORY_META.title}»`);
  const [source, setSource] = useState(STORY_SOURCE_TEXT);
  const [needs, setNeeds] = useState<string[]>([]);
  const [supports, setSupports] = useState<string[]>([]);
  const [formats, setFormats] = useState<string[]>(MATERIAL_FORMATS.map((f) => f.id));
  const [gen, setGen] = useState<Gen | null>(null);
  const [busy, setBusy] = useState(false);
  const [regen, setRegen] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<number | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [open, setOpen] = useState<Material | null>(null);
  const [del, setDel] = useState<Material | null>(null);

  const student = students.data?.find((s) => s.id === studentId) || null;
  useEffect(() => { if (student) { setNeeds(student.needs); setSupports(student.supports); if (!classId && student.class_id) setClassId(student.class_id); } }, [student?.id]); // eslint-disable-line
  useEffect(() => { const l = lessons.data?.find((x) => x.id === lessonId); if (l) { setTopic(l.topic || l.title); setSubject(l.subject || subject); setGrade(l.grade || grade); setSource(l.source_text || ''); } }, [lessonId]); // eslint-disable-line
  const p = useMemo(() => presentationFor(supports, needs), [supports, needs]);
  const classStudents = (students.data || []).filter((s) => !classId || s.class_id === classId);
  const body = () => ({ student_id: studentId || undefined, lesson_id: lessonId || undefined, subject, grade, topic, source_text: source, needs, supports, formats });

  const generate = async () => {
    const er: Record<string, string> = {};
    if (!studentId) er.student = 'Оқушыны таңдаңыз';
    if (topic.trim().length < 2) er.topic = 'Тақырыпты енгізіңіз';
    if (!formats.length) er.formats = 'Кемінде бір формат таңдаңыз';
    setErrors(er);
    if (Object.keys(er).length) return toast('error', 'Міндетті өрістерді толтырыңыз');
    setBusy(true); setGen(null); setSavedId(null);
    try { const r = await post<Gen>('/api/ai/adapt', body()); setGen(r); if (r.notice) toast('info', r.notice); }
    catch (e: any) { toast('error', e.message); } finally { setBusy(false); }
  };
  const regenerate = async (section: string) => {
    if (!gen) return;
    setRegen(section);
    try { const r = await post('/api/ai/section', { ...body(), section, current: (gen.content as any)[section] }); setGen({ ...gen, content: { ...gen.content, [section]: r.value } }); setSavedId(null); toast(r.source === 'ai' ? 'success' : 'info', r.notice || 'Бөлім жаңартылды'); }
    catch (e: any) { toast('error', e.message); } finally { setRegen(null); }
  };
  const title = `${topic} — ${student?.full_name || 'жалпы'}`;
  const save = async (assign: boolean) => {
    if (!gen) return;
    try {
      if (savedId) { await R.update('materials', savedId, { content: gen.content, assigned: assign ? 1 : 0 }); }
      else { const m = await R.create<Material>('materials', { student_id: studentId || null, lesson_id: lessonId || null, title, subject, grade, topic, needs, supports, formats, content: gen.content, assigned: assign ? 1 : 0, generation_id: gen.generation_id }); setSavedId(m.id); }
      toast('success', assign ? `Материал ${student?.full_name} оқушысына тағайындалды` : 'Материал сақталды');
      mats.reload();
    } catch (e: any) { toast('error', e.message); }
  };

  if (classes.loading || students.loading) return <PageSkeleton />;
  return (
    <div>
      <PageHeader icon={<Sparkles />} title="AI материал генераторы" subtitle="Бір тақырып — әр оқушыға жеке формат" actions={<Tabs value={tab} onChange={setTab} tabs={[{ id: 'create', label: 'Жасау' }, { id: 'compare', label: 'Салыстыру' }, { id: 'saved', label: `Сақталғандар (${mats.data?.length ?? 0})` }]} />} />
      {ai.data && !ai.data.gemini?.configured && (
        <div className="mb-5 rounded-2xl border border-gold-100 bg-gold-50 p-4 text-sm text-gold-600 flex gap-3"><AlertTriangle className="shrink-0" size={20} /><div><b>AI кілті бапталмаған.</b> {ai.data.demo ? 'Бұл — серверсіз демо нұсқа.' : 'Серверде GEMINI_API_KEY орта айнымалысын толтырыңыз.'} Қазір ереже негізіндегі демо бейімдеу қолданылады — ол AI нәтижесі ретінде көрсетілмейді.</div></div>
      )}

      {tab === 'create' && (
        <div className="grid xl:grid-cols-[440px_1fr] gap-6 items-start">
          <Card className="p-5 space-y-4 xl:sticky xl:top-20">
            <div className="grid grid-cols-2 gap-3">
              <Field label="1. Сынып"><Select value={classId} onChange={(e) => { setClassId(e.target.value ? Number(e.target.value) : ''); setStudentId(''); }}><option value="">Барлығы</option>{classes.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
              <Field label="2. Оқушы *" error={errors.student}><Select value={studentId} onChange={(e) => setStudentId(e.target.value ? Number(e.target.value) : '')}><option value="">Таңдаңыз</option>{classStudents.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}</Select></Field>
              <Field label="3. Пән"><Input value={subject} onChange={(e) => setSubject(e.target.value)} /></Field>
              <Field label="4. Сынып деңгейі"><Input value={grade} onChange={(e) => setGrade(e.target.value)} /></Field>
            </div>
            <Field label="Дайын сабақтан алу (міндетті емес)"><Select value={lessonId} onChange={(e) => setLessonId(e.target.value ? Number(e.target.value) : '')}><option value="">—</option>{lessons.data?.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}</Select></Field>
            <Field label="5. Сабақ тақырыбы *" error={errors.topic}><Input value={topic} onChange={(e) => setTopic(e.target.value)} /></Field>
            <Field label="Түпнұсқа мәтін" hint="AI тек осы мәтінге сүйенеді, фактілерді ойдан қоспайды."><Textarea rows={5} value={source} onChange={(e) => setSource(e.target.value)} /></Field>
            <div><div className="text-sm font-semibold text-ink-2 mb-2">6. Оқу қажеттіліктері</div><NeedsSelector needs={needs} supports={supports} onChange={(n, s) => { setNeeds(n); setSupports(s); }} compact /></div>
            <div>
              <div className="text-sm font-semibold text-ink-2 mb-2">7. Материал форматтары</div>
              <div className="flex flex-wrap gap-1.5">{MATERIAL_FORMATS.map((f) => { const on = formats.includes(f.id); return <button key={f.id} type="button" onClick={() => setFormats(on ? formats.filter((x) => x !== f.id) : [...formats, f.id])} aria-pressed={on} className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${on ? 'bg-navy text-white border-navy' : 'bg-white text-ink-3 border-line'}`}>{f.label}</button>; })}</div>
              {errors.formats && <p className="text-xs text-danger mt-1">{errors.formats}</p>}
            </div>
            <Button size="lg" className="w-full" icon={<Wand2 size={18} />} loading={busy} onClick={generate}>8. AI арқылы генерациялау</Button>
          </Card>

          <div>
            {busy && <Card className="p-6 space-y-3"><div className="flex items-center gap-3 text-brand font-semibold"><Sparkles className="animate-pulse" /> Материал {student?.full_name} үшін бейімделуде…</div>{[0, 1, 2, 3].map((i) => <div key={i} className="h-24 rounded-2xl bg-line-soft animate-pulse" />)}</Card>}
            {!busy && !gen && <Card><EmptyState art="✨" title="Нәтиже осы жерде көрсетіледі" text="Оқушыны, тақырыпты және қолдау түрлерін таңдап, «AI арқылы генерациялау» батырмасын басыңыз." /></Card>}
            {!busy && gen && (
              <Card className="p-5">
                <div className="flex flex-wrap items-center gap-2 justify-between mb-4">
                  <div><h2 className="font-bold text-ink">{title}</h2><div className="flex flex-wrap gap-1 mt-1"><SourceBadge source={gen.source} model={gen.model} />{describePresentation(p).slice(0, 4).map((d: string) => <Badge key={d} color="slate">{d}</Badge>)}</div>
                    {gen.usage && <p className="text-[11px] text-ink-4 mt-1">Токендер: сұрау {gen.usage.prompt ?? '—'}, жауап {gen.usage.output ?? '—'}</p>}</div>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="secondary" icon={<Save size={15} />} onClick={() => save(false)}>Сақтау</Button>
                    <Button size="sm" variant="success" icon={<UserCheck size={15} />} disabled={!studentId} onClick={() => save(true)}>Тағайындау</Button>
                    <Button size="sm" variant="ghost" icon={<Download size={15} />} onClick={() => downloadMaterial(title, gen.content, p)}>Жүктеу</Button>
                    <Button size="sm" variant="ghost" icon={<Printer size={15} />} onClick={() => !printMaterial(title, gen.content, p) && toast('error', 'Браузер жаңа терезені бөгеді')}>Басып шығару</Button>
                  </div>
                </div>
                <MaterialView content={gen.content} presentation={p} editable onEdit={(k, v) => { setGen({ ...gen, content: { ...gen.content, [k]: v } }); }} onRegenerate={regenerate} regenerating={regen} />
              </Card>
            )}
            <ImageCard topic={topic} configured={Boolean(ai.data?.grok?.configured)} />
          </div>
        </div>
      )}

      {tab === 'compare' && <Compare students={students.data || []} />}

      {tab === 'saved' && (
        mats.data?.length ? (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            {mats.data.map((m) => (
              <Card key={m.id} hover className="p-4">
                <div className="flex items-start gap-3"><div className="w-11 h-11 rounded-xl bg-brand-50 text-brand grid place-items-center"><FileText size={20} /></div><div className="flex-1 min-w-0"><div className="font-semibold text-ink text-sm line-clamp-2">{m.title}</div><div className="text-xs text-ink-4 mt-0.5">{fmtDate(m.created_at)}</div></div></div>
                <div className="flex flex-wrap gap-1 mt-3"><SourceBadge source={m.source} model={m.model} />{m.assigned ? <Badge color="green">Тағайындалған</Badge> : null}{m.updated_at !== m.created_at && <Badge color="slate">Өңделген</Badge>}</div>
                <div className="flex gap-2 mt-3"><Button size="sm" variant="soft" className="flex-1" onClick={() => setOpen(m)}>Ашу</Button><Button size="sm" variant="ghost" onClick={() => downloadMaterial(m.title, m.content, presentationFor(m.supports, m.needs))} aria-label="Жүктеу"><Download size={15} /></Button><Button size="sm" variant="ghost" onClick={() => setDel(m)} aria-label="Жою" className="text-danger"><Trash2 size={15} /></Button></div>
              </Card>
            ))}
          </div>
        ) : <Card><EmptyState art="🗂️" title="Сақталған материал жоқ" /></Card>
      )}

      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.title || ''} wide>
        {open && <><div className="flex gap-2 mb-4"><SourceBadge source={open.source} model={open.model} /><Button size="sm" variant="ghost" icon={<Printer size={15} />} onClick={() => printMaterial(open.title, open.content, presentationFor(open.supports, open.needs))}>Басып шығару</Button></div><MaterialView content={open.content} presentation={presentationFor(open.supports, open.needs)} /></>}
      </Modal>
      <Confirm open={!!del} title="Материалды жою" text="Бұл материалды жоясыз ба?" onCancel={() => setDel(null)} onConfirm={async () => { try { await R.remove('materials', del!.id); setDel(null); mats.reload(); toast('success', 'Жойылды'); } catch (e: any) { toast('error', e.message); } }} />
    </div>
  );
}

function ImageCard({ topic, configured }: { topic: string; configured: boolean }) {
  const toast = useToast();
  const [prompt, setPrompt] = useState('');
  const [img, setImg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { setPrompt(`${topic}: әке мен бала жолда, жерде таға жатыр, жылы түстер, балаларға арналған иллюстрация`); }, [topic]);
  const run = async () => {
    if (prompt.trim().length < 5) return toast('error', 'Сурет сипаттамасын жазыңыз');
    setBusy(true);
    try { const r = await post('/api/ai/image', { prompt }); setImg(r.url || (r.b64 ? `data:image/png;base64,${r.b64}` : null)); }
    catch (e: any) { toast('error', e.message); } finally { setBusy(false); }
  };
  return (
    <Card className="p-5 mt-4">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div><div className="card-title">AI иллюстрация (xAI Grok)</div><p className="text-xs text-ink-3 mt-0.5">Материалға көрнекі сурет. Нәтиже «AI генерациясы» деп белгіленеді.</p></div>
        <Badge color={configured ? 'green' : 'slate'}>{configured ? 'Бапталған' : 'Бапталмаған'}</Badge>
      </div>
      <div className="flex flex-col sm:flex-row gap-2">
        <Input value={prompt} onChange={(e) => setPrompt(e.target.value)} aria-label="Сурет сипаттамасы" />
        <Button variant="soft" loading={busy} disabled={!configured} onClick={run} icon={<Sparkles size={15} />}>Сурет жасау</Button>
      </div>
      {!configured && <p className="text-2xs text-ink-4 mt-2">Қосу үшін серверде GROK_API_KEY және GROK_IMAGE_MODEL айнымалыларын толтырыңыз. Әзірге сурет генерациясы өшірулі.</p>}
      {img && <figure className="mt-4"><img src={img} alt={prompt} className="rounded-xl w-full max-w-md" /><figcaption className="mt-1"><Badge color="violet"><Sparkles size={11} /> AI генерациясы · Grok</Badge></figcaption></figure>}
    </Card>
  );
}

function Compare({ students }: { students: Student[] }) {
  const toast = useToast();
  const [ids, setIds] = useState<[number | '', number | '']>([students[0]?.id ?? '', students[1]?.id ?? '']);
  const [res, setRes] = useState<(Gen | null)[]>([null, null]);
  const [busy, setBusy] = useState(false);
  const run = async () => {
    if (!ids[0] || !ids[1] || ids[0] === ids[1]) return toast('error', 'Екі түрлі оқушыны таңдаңыз');
    setBusy(true);
    try {
      const topic = `${STORY_META.author} — «${STORY_META.title}»`;
      const out = await Promise.all(ids.map((id) => post<Gen>('/api/ai/adapt', { student_id: id, topic, source_text: STORY_SOURCE_TEXT, formats: ['adapted', 'syllables', 'questions'] })));
      setRes(out);
    } catch (e: any) { toast('error', e.message); } finally { setBusy(false); }
  };
  return (
    <div>
      <Card className="p-4 mb-5 flex flex-col md:flex-row gap-3 md:items-end">
        <div className="flex-1 grid grid-cols-2 gap-3">
          {[0, 1].map((k) => <Field key={k} label={`${k === 0 ? 'A' : 'B'} оқушы`}><Select value={ids[k]} onChange={(e) => { const n = [...ids] as any; n[k] = Number(e.target.value) || ''; setIds(n); }}><option value="">—</option>{students.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}</Select></Field>)}
        </div>
        <Button icon={<Columns2 size={16} />} loading={busy} onClick={run}>«Әке мен бала» бейімдеуін салыстыру</Button>
      </Card>
      <div className="grid lg:grid-cols-2 gap-5">
        {[0, 1].map((k) => {
          const s = students.find((x) => x.id === ids[k]);
          const p = s ? presentationFor(s.supports, s.needs) : {};
          return (
            <Card key={k} className="p-5">
              <div className="font-bold text-ink mb-1">{k === 0 ? 'A' : 'B'}: {s?.full_name || '—'}</div>
              <div className="flex flex-wrap gap-1 mb-4">{describePresentation(p).map((d: string) => <Badge key={d}>{d}</Badge>)}</div>
              {res[k] ? <><SourceBadge source={res[k]!.source} model={res[k]!.model} /><div className="mt-3"><MaterialView content={res[k]!.content} presentation={p} /></div></> : <p className="text-sm text-ink-4">Салыстыру нәтижесі осында шығады.</p>}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
