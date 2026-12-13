// ЖЕРГІЛІКТІ ДЕМО РЕЖИМ (VITE_DEMO_MODE=1).
// Сервер жоқ статикалық хостингке (мысалы, Netlify) арналған: деректер осы браузердің
// localStorage жадында сақталады. Шектеулері: деректер тек осы құрылғыда, басқа
// мұғалімдермен ортақ емес, AI қосылмаған (ереже негізіндегі бейімдеу ғана).
import { buildDemoMaterial, buildDemoAssignment, buildRuleRecommendation } from '@shared/adapt.js';
import { STORY_META, STORY_SOURCE_TEXT } from '@shared/story.js';
import { parseYouTube, DEFAULT_VIDEO_SETTINGS } from '@shared/youtube.js';
import { STORY_VIDEOS } from '@shared/storyVideos.js';

const KEY = 'birge_demo_db_v1';
export const DEMO_LOGIN = { login: 'admin', password: 'birge2026' };

type Row = Record<string, any>;
interface Store { seq: number; tables: Record<string, Row[]>; session: { teacher_id: number; expires: number } | null }

const TABLES = ['teachers', 'classes', 'students', 'observations', 'lessons', 'materials', 'assignments', 'results', 'feedback', 'recommendations', 'reset_requests', 'videos', 'lesson_videos'];
const now = () => new Date().toISOString().replace('T', ' ').slice(0, 19);

async function hash(pw: string, salt: string) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: 120000, hash: 'SHA-256' }, key, 256);
  return Array.from(new Uint8Array(bits)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

let store: Store | null = null;
function save() { localStorage.setItem(KEY, JSON.stringify(store)); }

function ensureStoryVideos() {
  const st: any = store!;
  st.flags ||= {};
  if (st.flags.storyVideos) return;
  for (const l of T('lessons').filter((x) => x.story_id === STORY_META.id)) {
    STORY_VIDEOS.forEach((v: any, i: number) => {
      let row = T('videos').find((x) => x.teacher_id === l.teacher_id && x.video_id === v.video_id);
      if (!row) { const id = insert('videos', { title: v.title, url: v.url, video_id: v.video_id, subject: v.subject, grade: v.grade, topic: v.topic, description: v.description, settings: { ...DEFAULT_VIDEO_SETTINGS, ...v.settings }, status: 'unverified' }, l.teacher_id); row = T('videos').find((x) => x.id === id); }
      if (v.stage && !T('lesson_videos').some((x) => x.lesson_id === l.id && x.video_id === row!.id)) insert('lesson_videos', { lesson_id: l.id, video_id: row!.id, stage: v.stage, position: i }, l.teacher_id);
    });
  }
  st.flags.storyVideos = true;
  save();
}

async function load(): Promise<Store> {
  if (store) return store;
  try { store = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { store = null; }
  if (store) { ensureStoryVideos(); return store; }
  if (!store) {
    store = { seq: 1, tables: Object.fromEntries(TABLES.map((t) => [t, []])), session: null };
    const salt = crypto.randomUUID();
    const tid = insert('teachers', { username: DEMO_LOGIN.login, email: null, full_name: 'Демо мұғалім', school: 'Демо мектеп', role: 'admin', salt, password_hash: await hash(DEMO_LOGIN.password, salt), settings: {} }, 0);
    const cid = insert('classes', { name: '3 «А» сыныбы (демо)', grade: '3-сынып', description: 'Демонстрациялық сынып.' }, tid);
    const st: [string, string, string, string[], string[]][] = [
      ['Айару (демо)', '📖', 'Суреттермен жұмыс істегенді ұнатады', ['reading'], ['reading_syllables', 'reading_keywords', 'reading_simple', 'reading_pictures']],
      ['Нұрсұлтан (демо)', '🔭', 'Тыңдап үйренгенді жақсы көреді', ['visual'], ['visual_font', 'visual_contrast', 'visual_big_pictures', 'visual_audio']],
      ['Дана (демо)', '🎯', 'Қысқа тапсырмаларды тез орындайды', ['focus'], ['focus_short_blocks', 'focus_one_task', 'focus_steps', 'focus_progress']],
      ['Ерасыл (демо)', '💬', 'Карталар арқылы жауап бергенді ұнатады', ['speech', 'social'], ['speech_yesno', 'speech_pictures', 'speech_cards', 'social_emotions', 'social_positive']],
    ];
    st.forEach(([full_name, avatar, preferences, needs, supports]) => insert('students', { class_id: cid, full_name, avatar, preferences, needs, supports, notes: 'Демо профиль — нақты оқушы емес.' }, tid));
    insert('lessons', { class_id: cid, title: `${STORY_META.author} — «${STORY_META.title}»`, subject: STORY_META.subject, grade: STORY_META.grade, topic: `${STORY_META.author} — «${STORY_META.title}»`, story_id: STORY_META.id, source_text: STORY_SOURCE_TEXT, objective: STORY_META.objective, scheduled_at: new Date(Date.now() + 864e5).toISOString().slice(0, 10) + 'T09:00', status: 'planned' }, tid);
    ensureStoryVideos();
    save();
  }
  return store!;
}

function insert(table: string, row: Row, teacher_id: number) {
  const id = store!.seq++;
  const r: Row = { id, teacher_id, created_at: now(), ...row };
  if (table === 'materials') r.updated_at = r.created_at;
  store!.tables[table].push(r);
  return id;
}

const err = (message: string, status = 400) => Object.assign(new Error(message), { status });
const T = (n: string) => (store!.tables[n] ||= []);
const strip = (t: Row) => { const { password_hash, salt, ...rest } = t; return rest; };
const pct = (c: number, t: number) => (t > 0 ? Math.round((c / t) * 100) : 0);

const RES: Record<string, { fields: string[]; required: string[] }> = {
  classes: { fields: ['name', 'grade', 'description'], required: ['name'] },
  students: { fields: ['class_id', 'full_name', 'avatar', 'preferences', 'needs', 'supports', 'notes'], required: ['full_name'] },
  observations: { fields: ['student_id', 'text'], required: ['student_id', 'text'] },
  lessons: { fields: ['class_id', 'title', 'subject', 'grade', 'topic', 'story_id', 'source_text', 'objective', 'scheduled_at', 'status'], required: ['title'] },
  materials: { fields: ['student_id', 'lesson_id', 'title', 'subject', 'grade', 'topic', 'needs', 'supports', 'formats', 'content', 'assigned'], required: ['title', 'content'] },
  assignments: { fields: ['student_id', 'lesson_id', 'objective', 'difficulty', 'tasks', 'status', 'answers', 'score'], required: ['tasks'] },
  results: { fields: ['student_id', 'lesson_id', 'activity_type', 'activity_key', 'correct', 'total', 'attempts', 'stars', 'duration_sec', 'adaptations', 'objective_met'], required: ['activity_type', 'activity_key'] },
  feedback: { fields: ['student_id', 'lesson_id', 'emotion', 'message', 'stars', 'badge'], required: [] },
  recommendations: { fields: [], required: [] },
  videos: { fields: ['title', 'url', 'subject', 'grade', 'topic', 'description', 'settings', 'status'], required: ['title', 'url'] },
  lesson_videos: { fields: ['lesson_id', 'video_id', 'stage', 'position'], required: ['lesson_id', 'video_id'] },
};
const DEFAULTS: Record<string, Row> = {
  students: { needs: [], supports: [] }, lessons: { status: 'planned' },
  materials: { needs: [], supports: [], formats: [], assigned: 0 }, assignments: { status: 'draft', answers: {}, score: null },
  videos: { settings: DEFAULT_VIDEO_SETTINGS, status: 'unverified' }, lesson_videos: { stage: 'video', position: 0 },
  results: { correct: 0, total: 0, attempts: 1, stars: 0, adaptations: [], objective_met: 0 }, feedback: { stars: 0 },
};

function decorate(name: string, r: Row) {
  const o = { ...r };
  const studentName = (id: number) => T('students').find((s) => s.id === id)?.full_name ?? null;
  if (name === 'students') o.class_name = T('classes').find((c) => c.id === r.class_id)?.name ?? null;
  if (name === 'lessons') o.class_name = T('classes').find((c) => c.id === r.class_id)?.name ?? null;
  if (name === 'lessons') o.video_count = T('lesson_videos').filter((x) => x.lesson_id === r.id).length;
  if (name === 'videos') o.lesson_count = T('lesson_videos').filter((x) => x.video_id === r.id).length;
  if (name === 'lesson_videos') { o.lesson_title = T('lessons').find((l) => l.id === r.lesson_id)?.title ?? null; o.video_title = T('videos').find((v) => v.id === r.video_id)?.title ?? null; }
  if (name === 'classes') o.student_count = T('students').filter((s) => s.class_id === r.id).length;
  if (['materials', 'assignments', 'results', 'feedback', 'observations', 'recommendations'].includes(name)) o.student_name = studentName(r.student_id);
  return o;
}

function listOf(name: string, tid: number, q: Record<string, string> = {}) {
  return T(name)
    .filter((r) => r.teacher_id === tid)
    .filter((r) => ['student_id', 'class_id', 'lesson_id', 'status', 'activity_type', 'video_id'].every((f) => q[f] === undefined || String(r[f]) === String(q[f])))
    .sort((a, b) => b.id - a.id)
    .map((r) => decorate(name, r));
}

function analytics(tid: number, sid: number) {
  const s = T('students').find((x) => x.id === sid && x.teacher_id === tid);
  if (!s) return null;
  const student = decorate('students', s);
  const results = T('results').filter((r) => r.student_id === sid).sort((a, b) => a.id - b.id);
  const totals: any = { activities: 0, correct: 0, total: 0, attempts: 0, stars: 0, objectivesMet: 0 };
  const byType: Record<string, any> = {};
  const adaptations: Record<string, number> = {};
  const tl = new Map<string, any>();
  for (const r of results) {
    totals.activities++; totals.correct += r.correct; totals.total += r.total; totals.attempts += r.attempts; totals.stars += r.stars; totals.objectivesMet += r.objective_met ? 1 : 0;
    const b = (byType[r.activity_key] ||= { count: 0, correct: 0, total: 0, type: r.activity_type });
    b.count++; b.correct += r.correct; b.total += r.total;
    for (const a of r.adaptations || []) adaptations[a] = (adaptations[a] || 0) + 1;
    const d = r.created_at.slice(0, 10);
    const e = tl.get(d) || { date: d, c: 0, t: 0, activities: 0 };
    e.c += r.correct; e.t += r.total; e.activities++; tl.set(d, e);
  }
  totals.pct = pct(totals.correct, totals.total);
  Object.values(byType).forEach((v: any) => (v.pct = pct(v.correct, v.total)));
  const feedback = T('feedback').filter((f) => f.student_id === sid).sort((a, b) => b.id - a.id);
  const emotions: Record<string, number> = {};
  feedback.forEach((f) => f.emotion && (emotions[f.emotion] = (emotions[f.emotion] || 0) + 1));
  return {
    student, totals, byType, adaptations,
    timeline: [...tl.values()].map((e) => ({ date: e.date.slice(5), progress: pct(e.c, e.t), activities: e.activities })),
    results: results.slice(-30).reverse(), feedback, emotions,
    observations: T('observations').filter((o) => o.student_id === sid).sort((a, b) => b.id - a.id),
    recommendations: T('recommendations').filter((o) => o.student_id === sid).sort((a, b) => b.id - a.id).slice(0, 10),
    materials: T('materials').filter((m) => m.student_id === sid).sort((a, b) => b.id - a.id),
    assignments: T('assignments').filter((m) => m.student_id === sid).sort((a, b) => b.id - a.id),
    badges: feedback.map((f) => f.badge).filter(Boolean),
  };
}

function dashboard(tid: number) {
  const mine = (n: string) => T(n).filter((r) => r.teacher_id === tid);
  const results = mine('results');
  const sum = results.filter((r) => r.total > 0).reduce((a, r) => [a[0] + r.correct, a[1] + r.total], [0, 0]);
  const counts = {
    students: mine('students').length, classes: mine('classes').length,
    activeLessons: mine('lessons').filter((l) => l.status !== 'done').length, lessons: mine('lessons').length,
    materials: mine('materials').length, completedActivities: results.length,
    assignmentsDone: mine('assignments').filter((a) => a.status === 'completed').length, avgProgress: pct(sum[0], sum[1]),
    videos: mine('videos').length, stars: results.reduce((a, r) => a + (r.stars || 0), 0), badges: mine('feedback').filter((f) => f.badge).length, doneLessons: mine('lessons').filter((l) => l.status === 'done').length,
  };
  const sn = (id: number) => T('students').find((s) => s.id === id)?.full_name;
  const recent = [
    ...results.map((r) => ({ kind: 'result', created_at: r.created_at, who: sn(r.student_id), what: r.activity_key, correct: r.correct, total: r.total })),
    ...mine('materials').map((m) => ({ kind: 'material', created_at: m.created_at, who: sn(m.student_id), what: m.title })),
    ...mine('feedback').map((f) => ({ kind: 'feedback', created_at: f.created_at, who: sn(f.student_id), what: f.emotion })),
    ...mine('students').map((s) => ({ kind: 'student', created_at: s.created_at, who: s.full_name })),
  ].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 8);
  const upcoming = mine('lessons').filter((l) => l.status !== 'done').sort((a, b) => (a.scheduled_at || '9').localeCompare(b.scheduled_at || '9')).slice(0, 5).map((l) => decorate('lessons', l));
  const perStudent = mine('students').map((s) => {
    const rs = results.filter((r) => r.student_id === s.id);
    return { id: s.id, name: s.full_name, avatar: s.avatar, needs: s.needs, stars: rs.reduce((a, r) => a + (r.stars || 0), 0), activities: rs.length, progress: pct(rs.reduce((a, r) => a + r.correct, 0), rs.reduce((a, r) => a + r.total, 0)) };
  });
  const days: any[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10);
    const rs = results.filter((r) => r.created_at.slice(0, 10) === d);
    days.push({ date: d.slice(5), activities: rs.length, progress: pct(rs.reduce((a, r) => a + r.correct, 0), rs.reduce((a, r) => a + r.total, 0)) });
  }
  return { counts, recent, upcoming, perStudent, days };
}

export async function localHandle(method: string, fullPath: string, body: any = {}) {
  await load();
  await new Promise((r) => setTimeout(r, 120));
  const [path, query = ''] = fullPath.split('?');
  const q = Object.fromEntries(new URLSearchParams(query));
  const parts = path.replace(/^\/api\//, '').split('/');
  const me = () => {
    const s = store!.session;
    if (!s || s.expires < Date.now()) throw err('Жүйеге кіру қажет', 401);
    const t = T('teachers').find((x) => x.id === s.teacher_id);
    if (!t) throw err('Жүйеге кіру қажет', 401);
    return t;
  };

  if (path === '/api/auth/login') {
    const login = String(body.login || '').toLowerCase().trim();
    const t = T('teachers').find((x) => x.username.toLowerCase() === login || (x.email || '').toLowerCase() === login);
    if (!t || (await hash(String(body.password || ''), t.salt)) !== t.password_hash) throw err('Логин немесе құпиясөз қате', 401);
    store!.session = { teacher_id: t.id, expires: Date.now() + (body.remember ? 30 : 0.5) * 864e5 };
    save();
    return { user: strip(t) };
  }
  if (path === '/api/auth/logout') { store!.session = null; save(); return { ok: true }; }
  if (path === '/api/auth/recover') { insert('reset_requests', { login: body.login, status: 'open' }, 0); save(); return { ok: true, message: 'Демо режимде құпиясөз: birge2026. Сұрау жергілікті сақталды.' }; }
  if (path === '/api/health') return { ok: true, demo: true };

  const t = me();
  const tid = t.id;
  if (path === '/api/auth/me') return { user: strip(t) };
  if (path === '/api/me' && method === 'PUT') { Object.assign(t, { full_name: body.full_name ?? t.full_name, email: body.email ?? t.email, school: body.school ?? t.school, settings: body.settings ?? t.settings }); save(); return { user: strip(t) }; }
  if (path === '/api/me/password') {
    if ((await hash(String(body.current || ''), t.salt)) !== t.password_hash) throw err('Қазіргі құпиясөз қате');
    if (String(body.next || '').length < 8) throw err('Жаңа құпиясөз кемінде 8 таңба болуы керек');
    t.password_hash = await hash(body.next, t.salt); save(); return { ok: true };
  }
  if (path === '/api/admin/teachers') return { teachers: T('teachers').map(strip), requests: T('reset_requests').filter((r) => r.status === 'open') };
  if (path === '/api/stats/dashboard') return dashboard(tid);
  if (parts[0] === 'stats' && parts[1] === 'student') { const a = analytics(tid, Number(parts[2])); if (!a) throw err('Оқушы табылмады', 404); return a; }
  if (path === '/api/ai/status') return { gemini: { configured: false, model: null }, grok: { configured: false, model: null }, demo: true };

  if (path === '/api/videos/check') {
    const y: any = parseYouTube(q.url);
    if (!y.ok) throw err(y.error);
    return { video_id: y.id, start: y.start, status: 'unverified', message: 'Демо режимде YouTube-пен тексеру жоқ. Ойнатқыш қолжетімділікті өзі көрсетеді.' };
  }
  if (parts[0] === 'ai') {
    const student = body.student_id ? decorate('students', T('students').find((s) => s.id === Number(body.student_id)) || {}) : null;
    const lesson = body.lesson_id ? T('lessons').find((l) => l.id === Number(body.lesson_id)) : null;
    const input = { student, topic: String(body.topic || ''), sourceText: body.source_text || lesson?.source_text || (/әке мен бала/i.test(body.topic || '') ? STORY_SOURCE_TEXT : ''), needs: body.needs ?? student?.needs ?? [], supports: body.supports ?? student?.supports ?? [], formats: body.formats ?? [] };
    if (parts[1] !== 'recommendation' && input.topic.trim().length < 2) throw err('Сабақ тақырыбын енгізіңіз');
    const notice = 'Демо режим (сервер жоқ): ереже негізіндегі бейімдеу, AI нәтижесі емес.';
    if (parts[1] === 'adapt') return { content: buildDemoMaterial(input), source: 'demo', generation_id: 'demo', notice };
    if (parts[1] === 'section') return { value: (buildDemoMaterial({ ...input, formats: [] }) as any)[body.section], source: 'demo', notice };
    if (parts[1] === 'assignment') return { ...buildDemoAssignment({ ...input, objective: body.objective, difficulty: body.difficulty }), source: 'demo', generation_id: 'demo', notice };
    if (parts[1] === 'recommendation') {
      const a = analytics(tid, Number(body.student_id));
      if (!a) throw err('Оқушы табылмады', 404);
      const text = buildRuleRecommendation({ student: a.student, totals: a.totals, byType: a.byType, needs: a.student.needs });
      const id = insert('recommendations', { student_id: a.student.id, text, source: 'rule', model: null }, tid); save();
      return { id, text, source: 'rule' };
    }
    if (parts[1] === 'image') throw err('Демо режимде сурет генерациясы қолжетімсіз.', 503);
  }

  if (parts[0] === 'r') {
    const name = parts[1];
    const cfg = RES[name];
    if (!cfg) throw err('Белгісіз ресурс', 404);
    const id = parts[2] ? Number(parts[2]) : null;
    if (method === 'GET') {
      if (id) { const r = listOf(name, tid).find((x) => x.id === id); if (!r) throw err('Жазба табылмады', 404); return r; }
      return listOf(name, tid, q);
    }
    if (method === 'DELETE') {
      const i = T(name).findIndex((x) => x.id === id && x.teacher_id === tid);
      if (i < 0) throw err('Жазба табылмады', 404);
      T(name).splice(i, 1);
      if (name === 'videos') store!.tables.lesson_videos = T('lesson_videos').filter((r) => r.video_id !== id);
      if (name === 'lessons') store!.tables.lesson_videos = T('lesson_videos').filter((r) => r.lesson_id !== id);
      if (name === 'students') for (const n of ['observations', 'materials', 'assignments', 'results', 'feedback', 'recommendations']) store!.tables[n] = T(n).filter((r) => r.student_id !== id);
      save(); return { ok: true };
    }
    const data: Row = {};
    for (const f of cfg.fields) if (body[f] !== undefined) data[f] = body[f];
    if (name === 'videos') {
      if (data.title !== undefined && String(data.title).trim().length < 2) throw err('Видео атауын енгізіңіз');
      if (data.url !== undefined) { const y: any = parseYouTube(data.url); if (!y.ok) throw err(y.error); data.video_id = y.id; data.url = `https://www.youtube.com/watch?v=${y.id}`; }
      if (data.settings !== undefined) data.settings = { ...DEFAULT_VIDEO_SETTINGS, ...data.settings };
    }
    if (name === 'lesson_videos' && method === 'POST' && T('lesson_videos').some((x) => x.lesson_id === Number(data.lesson_id) && x.video_id === Number(data.video_id))) throw err('Бұл видео осы сабаққа бұрын қосылған');
    for (const k of (name === 'videos' ? ['lesson_id'] : ['student_id', 'class_id', 'lesson_id', 'video_id'])) if (data[k] === '') data[k] = null; else if (data[k] != null) data[k] = Number(data[k]);
    if (method === 'POST') {
      for (const r of cfg.required) if (data[r] === undefined || data[r] === '' || data[r] === null) throw err(`Міндетті өріс толтырылмаған: ${r}`);
      if (name === 'materials' || name === 'assignments') data.source = body.generation_id ? 'demo' : 'manual';
      const nid = insert(name, { ...(DEFAULTS[name] || {}), ...data }, tid); save();
      return listOf(name, tid).find((x) => x.id === nid);
    }
    if (method === 'PUT') {
      const r = T(name).find((x) => x.id === id && x.teacher_id === tid);
      if (!r) throw err('Жазба табылмады', 404);
      Object.assign(r, data, name === 'materials' ? { updated_at: now() } : {}); save();
      return decorate(name, r);
    }
  }
  throw err('Демо режимде бұл әрекет қолжетімсіз', 404);
}
