import { FormEvent, useEffect, useState } from 'react';
import { Settings as Cog, User, Lock, Volume2, Cpu, ShieldCheck, Play, KeyRound, UserPlus } from 'lucide-react';
import { get, post, put, DEMO_MODE } from '../lib/api';
import { useAuth, useData, useToast } from '../lib/app';
import { getSound, setSound, subscribeSound, sound, SOUND_LABELS, SoundName, SoundSettings } from '../lib/sound';
import { voiceInfo, speak, getServerTTS, loadServerTTS, getVoicePref, setVoicePref, getEnginePref, setEnginePref, onTTSChange } from '../lib/speech';
import { Button, Card, PageHeader, Field, Input, Badge, Modal, fmtDate, Toggle, SectionHeader } from '../components/ui';

export default function Settings() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [prof, setProf] = useState({ full_name: user?.full_name || '', email: user?.email || '', school: user?.school || '' });
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [snd, setSnd] = useState<SoundSettings>(getSound());
  const [busy, setBusy] = useState('');
  const ai = useData(() => get('/api/ai/status'));
  useEffect(() => subscribeSound(setSnd) as any, []);

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (prof.full_name.trim().length < 2) return toast('error', 'Аты-жөнін енгізіңіз');
    setBusy('p');
    try { const r = await put('/api/me', prof); setUser(r.user); toast('success', 'Профиль сақталды'); } catch (e: any) { toast('error', e.message); } finally { setBusy(''); }
  };
  const savePw = async (e: FormEvent) => {
    e.preventDefault();
    if (pw.next.length < 8) return toast('error', 'Жаңа құпиясөз кемінде 8 таңба');
    if (pw.next !== pw.confirm) return toast('error', 'Құпиясөздер сәйкес емес');
    setBusy('w');
    try { await put('/api/me/password', { current: pw.current, next: pw.next }); setPw({ current: '', next: '', confirm: '' }); toast('success', 'Құпиясөз өзгертілді'); } catch (e: any) { toast('error', e.message); } finally { setBusy(''); }
  };
  const updSound = (patch: Partial<SoundSettings>) => setSound(patch); // сақтау SoundManager + тіркелгі синхрондауы арқылы
  const vi = voiceInfo();

  return (
    <div>
      <PageHeader icon={<Cog />} title="Жеке баптаулар" subtitle="Профиль, қауіпсіздік, дыбыс және AI қызметтері" />
      <div className="grid xl:grid-cols-2 gap-6">
        <Card className="p-5"><h2 className="font-bold text-ink mb-4 flex items-center gap-2"><User size={18} /> Профиль</h2>
          <form onSubmit={saveProfile} className="space-y-3">
            <Field label="Логин"><Input value={user?.username || ''} disabled /></Field>
            <Field label="Аты-жөні"><Input value={prof.full_name} onChange={(e) => setProf({ ...prof, full_name: e.target.value })} /></Field>
            <Field label="Email"><Input type="email" value={prof.email} onChange={(e) => setProf({ ...prof, email: e.target.value })} /></Field>
            <Field label="Мектеп"><Input value={prof.school} onChange={(e) => setProf({ ...prof, school: e.target.value })} /></Field>
            <div className="flex justify-end"><Button type="submit" loading={busy === 'p'}>Сақтау</Button></div>
          </form>
        </Card>
        <Card className="p-5"><h2 className="font-bold text-ink mb-4 flex items-center gap-2"><Lock size={18} /> Құпиясөзді өзгерту</h2>
          <form onSubmit={savePw} className="space-y-3">
            <Field label="Қазіргі құпиясөз"><Input type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /></Field>
            <Field label="Жаңа құпиясөз" hint="Кемінде 8 таңба"><Input type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></Field>
            <Field label="Жаңа құпиясөзді қайталаңыз"><Input type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} /></Field>
            <div className="flex justify-end"><Button type="submit" loading={busy === 'w'}>Өзгерту</Button></div>
          </form>
        </Card>
        <Card className="p-5">
          <SectionHeader icon={<Volume2 size={16} />} title="Дыбыс баптаулары" subtitle="Бүкіл платформаға ортақ. Осы құрылғыда сақталады." />
          <div className="divide-y divide-line-soft">
            <Toggle on={snd.sound} onChange={(v) => updSound({ sound: v })} label="Барлық дыбыс" description="Жалпы қосқыш" />
            <Toggle on={snd.clickSound} onChange={(v) => updSound({ clickSound: v })} label="Батырма мен навигация" description="Жұмсақ шерту дыбыстары" />
            <Toggle on={snd.successSound} onChange={(v) => updSound({ successSound: v })} label="Нәтиже дыбыстары" description="Сәтті әрекет, дұрыс/қате жауап, материал дайын, жетістік" />
            <Toggle on={snd.notifySound} onChange={(v) => updSound({ notifySound: v })} label="Хабарламалар" />
            <label className="flex items-center gap-4 py-3"><span className="text-sm font-medium text-ink flex-1">Дыбыс деңгейі <b className="text-ink-3 font-normal ml-1">{Math.round(snd.volume * 100)}%</b></span><input type="range" min={0} max={1} step={0.05} value={snd.volume} onChange={(e) => updSound({ volume: Number(e.target.value) })} className="accent-brand w-40" aria-label="Дыбыс деңгейі" /></label>
          </div>
          <div className="eyebrow mt-3 mb-2">Тыңдап көру</div>
          <div className="flex flex-wrap gap-1.5">{(Object.keys(SOUND_LABELS) as SoundName[]).map((n) => <Button key={n} size="xs" variant="secondary" data-sound="none" onClick={() => sound(n)}>{SOUND_LABELS[n]}</Button>)}</div>
          <p className="text-2xs text-ink-4 mt-3">Дыбыстар тек сіздің әрекетіңізден кейін ойнайды. Бет ашылғанда автоматты дыбыс жоқ.</p>
        </Card>
        <Card className="p-5"><h2 className="font-bold text-ink mb-4 flex items-center gap-2"><Cpu size={18} /> AI және сөйлеу қызметтері</h2>
          <ul className="space-y-3 text-sm">
            <li className="flex items-center justify-between gap-2"><span>Google Gemini (мәтін бейімдеу)</span>{ai.data?.gemini?.configured ? <Badge color="green">Бапталған{ai.data.gemini.model ? ` · ${ai.data.gemini.model}` : ''}</Badge> : <Badge color="amber">Бапталмаған — демо режим</Badge>}</li>
            <li className="flex items-center justify-between gap-2"><span>xAI Grok (сурет генерациясы, қосымша)</span>{ai.data?.grok?.configured ? <Badge color="green">Бапталған</Badge> : <Badge color="slate">Қосылмаған</Badge>}</li>
            <li className="flex items-center justify-between gap-2"><span>Сөйлеу синтезі (браузер)</span>{vi.available ? <Badge color={vi.kazakh ? 'green' : 'amber'}>{vi.kazakh ? 'Қазақ дауысы бар' : `Резервтік: ${vi.voiceName || 'әдепкі'}`}</Badge> : <Badge color="rose">Қолдау жоқ</Badge>}</li>
          </ul>
          <Button size="sm" variant="secondary" className="mt-4" icon={<Play size={14} />} onClick={() => speak('Сәлем! Мен Бірге AI мұғалімімін.')}>Дауысты тексеру</Button>
          {!ai.data?.gemini?.configured && <p className="text-xs text-ink-3 mt-3 bg-page rounded-xl p-3">{DEMO_MODE ? 'Бұл — серверсіз демо нұсқа. AI қосу үшін толық нұсқаны серверде іске қосыңыз.' : <>AI қосу үшін серверде <code className="font-mono">GEMINI_API_KEY</code> айнымалысын <code>.env</code> файлына жазып, серверді қайта іске қосыңыз. Кілт браузерге ешқашан жіберілмейді.</>}</p>}
        </Card>
        <VoiceCard />
        {user?.role === 'admin' && !DEMO_MODE && <AdminPanel />}
      </div>
    </div>
  );
}

function VoiceCard() {
  const [, force] = useState(0);
  useEffect(() => { loadServerTTS(); return onTTSChange(() => force((x) => x + 1)); }, []);
  const t = getServerTTS();
  const voice = getVoicePref();
  const engine = getEnginePref();
  const sample = 'Сәлем, ақылдыларым! Бүгін біз Ыбырай Алтынсариннің «Әке мен бала» әңгімесімен танысамыз.';
  return (
    <Card className="p-5 xl:col-span-2">
      <SectionHeader icon={<Volume2 size={16} />} title="AI мұғалімнің дауысы" subtitle="Назарбаев университеті ISSAI әзірлеген қазақша дыбыстау моделі" />
      {t?.available ? (
        <div className="grid lg:grid-cols-[1fr_320px] gap-5">
          <div>
            <div className="grid sm:grid-cols-2 gap-2">
              {t.voices.map((v) => (
                <button key={v.id} type="button" role="radio" aria-checked={voice === v.id} onClick={() => setVoicePref(v.id)}
                  className={`flex items-center justify-between gap-2 h-12 px-4 rounded-xl border-2 text-sm font-medium transition ${voice === v.id ? 'border-brand bg-brand-25 text-ink' : 'border-line text-ink-2 hover:border-brand-200'}`}>
                  {v.label}
                  <span role="button" tabIndex={0} data-sound="none" onClick={(e) => { e.stopPropagation(); setVoicePref(v.id); speak(sample); }} className="grid place-items-center w-8 h-8 rounded-lg bg-white border border-line text-brand" aria-label={`${v.label} тыңдау`}><Play size={14} /></span>
                </button>
              ))}
            </div>
            <div className="mt-3"><Toggle on={engine !== 'browser'} onChange={(v) => setEnginePref(v ? 'auto' : 'browser')} label="ISSAI дауысын қолдану" description="Өшірілсе, браузердің дауысы қолданылады" /></div>
          </div>
          <div className="rounded-xl bg-page p-4 text-xs text-ink-3 leading-relaxed">
            <b className="block text-ink-2 mb-1">Дереккөз және лицензия</b>{t.attribution}
          </div>
        </div>
      ) : (
        <p className="text-sm text-ink-3">{DEMO_MODE ? 'Серверсіз демо нұсқада ISSAI дауысы жоқ — браузер дауысы қолданылады.' : <>ISSAI дауысы қосылмаған{t?.error ? `: ${t.error}` : ''}. Серверде <code className="font-mono">npm run tts:setup</code> орындап, серверді қайта іске қосыңыз. Әзірге браузер дауысы қолданылады.</>}</p>
      )}
    </Card>
  );
}

function AdminPanel() {
  const toast = useToast();
  const d = useData(() => get('/api/admin/teachers'));
  const [nw, setNw] = useState<any>(null);
  const [reset, setReset] = useState<any>(null);
  const create = async (e: FormEvent) => {
    e.preventDefault();
    try { await post('/api/admin/teachers', nw); toast('success', 'Мұғалім тіркелгісі құрылды'); setNw(null); d.reload(); } catch (e: any) { toast('error', e.message); }
  };
  const doReset = async (e: FormEvent) => {
    e.preventDefault();
    try { await put(`/api/admin/teachers/${reset.id}/password`, { password: reset.password }); toast('success', 'Құпиясөз жаңартылды'); setReset(null); } catch (e: any) { toast('error', e.message); }
  };
  return (
    <Card className="p-5 xl:col-span-2">
      <div className="flex items-center justify-between mb-4"><h2 className="font-bold text-ink flex items-center gap-2"><ShieldCheck size={18} /> Әкімші: мұғалім тіркелгілері</h2><Button size="sm" icon={<UserPlus size={15} />} onClick={() => setNw({ username: '', full_name: '', email: '', password: '' })}>Мұғалім қосу</Button></div>
      {d.data?.requests?.length > 0 && (
        <div className="mb-4 rounded-2xl bg-gold-50 border border-gold-100 p-3">
          <div className="text-sm font-bold text-gold-600 mb-2">Құпиясөзді қалпына келтіру сұраулары</div>
          {d.data.requests.map((r: any) => <div key={r.id} className="flex items-center justify-between text-sm py-1"><span>{r.login} · {fmtDate(r.created_at)}</span><Button size="sm" variant="ghost" onClick={async () => { await put(`/api/admin/requests/${r.id}`, {}); d.reload(); }}>Жабу</Button></div>)}
        </div>
      )}
      <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left text-ink-4 text-xs"><th className="py-2">Логин</th><th>Аты-жөні</th><th>Рөлі</th><th /></tr></thead>
        <tbody>{d.data?.teachers?.map((t: any) => <tr key={t.id} className="border-t border-line"><td className="py-2.5 font-mono">{t.username}</td><td>{t.full_name}</td><td>{t.role === 'admin' ? 'Әкімші' : 'Мұғалім'}</td><td className="text-right"><Button size="sm" variant="ghost" icon={<KeyRound size={14} />} onClick={() => setReset({ id: t.id, username: t.username, password: '' })}>Құпиясөз</Button></td></tr>)}</tbody></table></div>
      <Modal open={!!nw} onClose={() => setNw(null)} title="Жаңа мұғалім">
        {nw && <form onSubmit={create} className="space-y-3">
          <Field label="Логин" hint="Латын әріптері, сандар, _ . -"><Input value={nw.username} onChange={(e) => setNw({ ...nw, username: e.target.value })} /></Field>
          <Field label="Аты-жөні"><Input value={nw.full_name} onChange={(e) => setNw({ ...nw, full_name: e.target.value })} /></Field>
          <Field label="Email"><Input value={nw.email} onChange={(e) => setNw({ ...nw, email: e.target.value })} /></Field>
          <Field label="Уақытша құпиясөз" hint="Кемінде 8 таңба"><Input type="password" value={nw.password} onChange={(e) => setNw({ ...nw, password: e.target.value })} /></Field>
          <div className="flex justify-end"><Button type="submit">Құру</Button></div>
        </form>}
      </Modal>
      <Modal open={!!reset} onClose={() => setReset(null)} title={`Құпиясөзді жаңарту: ${reset?.username}`}>
        {reset && <form onSubmit={doReset} className="space-y-3"><Field label="Жаңа құпиясөз"><Input type="password" value={reset.password} onChange={(e) => setReset({ ...reset, password: e.target.value })} /></Field><div className="flex justify-end"><Button type="submit">Сақтау</Button></div></form>}
      </Modal>
    </Card>
  );
}
