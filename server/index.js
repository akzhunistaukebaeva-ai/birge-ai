import 'dotenv/config';
import express from 'express';
import cookieParser from 'cookie-parser';
import { rateLimit, ipKeyGenerator } from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { db, parseRow, serialize } from './db.js';
import { seed, ensureStoryVideos, verifyVideosInBackground } from './seed.js';
import {
  aiStatus, AIError, geminiJSON, adaptationPrompt, sectionPrompt, assignmentPrompt,
  recommendationPrompt, validateContent, validateAssignment, grokImage,
} from './ai.js';
import { buildDemoMaterial, buildDemoAssignment, buildRuleRecommendation, filterFormats } from '../shared/adapt.js';
import { STORY_SOURCE_TEXT } from '../shared/story.js';
import { parseYouTube, VIDEO_STAGES, DEFAULT_VIDEO_SETTINGS } from '../shared/youtube.js';
import { checkYouTube } from './youtube.js';
import { startTTS, ttsStatus, synthesize } from './tts/index.js';
import { computeDashboard, computeStudentAnalytics } from './stats.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROD = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT || 3001);
const SESSION_COOKIE = 'birge_sid';

seed();
ensureStoryVideos();
startTTS();
if (process.env.NODE_ENV !== 'test') verifyVideosInBackground().catch(() => {});

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  next();
});

// ---------- Көмекшілер ----------
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const bad = (res, msg, code = 400) => res.status(code).json({ error: msg });
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function createSession(res, teacherId, remember) {
  const token = crypto.randomBytes(32).toString('hex');
  const ttl = remember ? 30 * 24 * 3600e3 : 12 * 3600e3;
  db.prepare('INSERT INTO sessions (token_hash, teacher_id, expires_at) VALUES (?,?,?)').run(sha(token), teacherId, Date.now() + ttl);
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true, sameSite: 'lax', secure: PROD, path: '/',
    ...(remember ? { maxAge: ttl } : {}),
  });
}

function auth(req, res, next) {
  const token = req.cookies[SESSION_COOKIE];
  if (!token) return bad(res, 'Жүйеге кіру қажет', 401);
  const s = db.prepare('SELECT * FROM sessions WHERE token_hash = ?').get(sha(token));
  if (!s || s.expires_at < Date.now()) {
    if (s) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(s.token_hash);
    return bad(res, 'Сессия мерзімі аяқталды. Қайта кіріңіз.', 401);
  }
  const t = db.prepare('SELECT * FROM teachers WHERE id = ?').get(s.teacher_id);
  if (!t) return bad(res, 'Пайдаланушы табылмады', 401);
  req.teacher = parseRow(t);
  next();
}
const adminOnly = (req, res, next) => (req.teacher.role === 'admin' ? next() : bad(res, 'Тек әкімшіге рұқсат етілген', 403));

// Мутацияларда JSON міндетті (қарапайым CSRF қорғанысы SameSite=Lax cookie-мен бірге)
app.use('/api', (req, res, next) => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && req.headers['content-type'] && req.is('application/json') === false) {
    return bad(res, 'JSON форматы қажет', 415);
  }
  next();
});

// ---------- Аутентификация ----------
const loginLimiter = rateLimit({
  windowMs: 15 * 60e3, limit: 10, standardHeaders: 'draft-7', legacyHeaders: false,
  keyGenerator: (req) => `${ipKeyGenerator(req.ip || '')}|${String(req.body?.login || '').toLowerCase()}`,
  message: { error: 'Кіру әрекеттері тым көп. 15 минуттан кейін қайталаңыз.' },
});

app.post('/api/auth/login', loginLimiter, wrap(async (req, res) => {
  const login = String(req.body?.login || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (login.length < 3 || password.length < 6) return bad(res, 'Логин мен құпиясөзді дұрыс енгізіңіз');
  const t = db.prepare('SELECT * FROM teachers WHERE lower(username) = ? OR lower(email) = ?').get(login, login);
  const ok = t ? await bcrypt.compare(password, t.password_hash) : await bcrypt.compare(password, '$2b$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvali');
  if (!t || !ok) return bad(res, 'Логин немесе құпиясөз қате', 401);
  createSession(res, t.id, Boolean(req.body?.remember));
  res.json({ user: parseRow(t) });
}));

app.post('/api/auth/logout', (req, res) => {
  const token = req.cookies[SESSION_COOKIE];
  if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha(token));
  res.clearCookie(SESSION_COOKIE, { path: '/' });
  res.json({ ok: true });
});

app.post('/api/auth/recover', rateLimit({ windowMs: 60 * 60e3, limit: 5, message: { error: 'Сұраулар тым көп.' } }), (req, res) => {
  const login = String(req.body?.login || '').trim();
  if (login.length < 3) return bad(res, 'Логин немесе email енгізіңіз');
  db.prepare('INSERT INTO password_reset_requests (login) VALUES (?)').run(login);
  // Пайдаланушының бар-жоғын ашпаймыз
  res.json({ ok: true, message: 'Сұрау әкімшіге жіберілді. Әкімші құпиясөзді қалпына келтіргеннен кейін сізге хабарлайды.' });
});

app.get('/api/auth/me', auth, (req, res) => res.json({ user: req.teacher }));

app.put('/api/me', auth, (req, res) => {
  const { full_name, email, school, settings } = req.body || {};
  if (full_name !== undefined && String(full_name).trim().length < 2) return bad(res, 'Аты-жөні тым қысқа');
  if (email && !/^\S+@\S+\.\S+$/.test(email)) return bad(res, 'Email форматы қате');
  try {
    db.prepare('UPDATE teachers SET full_name = COALESCE(?, full_name), email = ?, school = COALESCE(?, school), settings = COALESCE(?, settings) WHERE id = ?')
      .run(full_name ?? null, email ?? req.teacher.email ?? null, school ?? null, settings ? JSON.stringify(settings) : null, req.teacher.id);
  } catch { return bad(res, 'Бұл email басқа пайдаланушыда тіркелген'); }
  res.json({ user: parseRow(db.prepare('SELECT * FROM teachers WHERE id = ?').get(req.teacher.id)) });
});

app.put('/api/me/password', auth, wrap(async (req, res) => {
  const { current, next: nw } = req.body || {};
  const t = db.prepare('SELECT * FROM teachers WHERE id = ?').get(req.teacher.id);
  if (!(await bcrypt.compare(String(current || ''), t.password_hash))) return bad(res, 'Қазіргі құпиясөз қате');
  if (String(nw || '').length < 8) return bad(res, 'Жаңа құпиясөз кемінде 8 таңба болуы керек');
  db.prepare('UPDATE teachers SET password_hash = ? WHERE id = ?').run(await bcrypt.hash(nw, 12), t.id);
  res.json({ ok: true });
}));

// ---------- Әкімші ----------
app.get('/api/admin/teachers', auth, adminOnly, (req, res) => {
  res.json({
    teachers: db.prepare('SELECT id, username, email, full_name, school, role, created_at FROM teachers ORDER BY id').all(),
    requests: db.prepare("SELECT * FROM password_reset_requests WHERE status = 'open' ORDER BY id DESC").all(),
  });
});
app.post('/api/admin/teachers', auth, adminOnly, wrap(async (req, res) => {
  const { username, full_name, email, password } = req.body || {};
  if (!/^[a-zA-Z0-9_.-]{3,32}$/.test(username || '')) return bad(res, 'Логин: 3–32 латын әрпі, сан немесе _.-');
  if (String(full_name || '').trim().length < 2) return bad(res, 'Аты-жөнін енгізіңіз');
  if (String(password || '').length < 8) return bad(res, 'Құпиясөз кемінде 8 таңба');
  try {
    const r = db.prepare('INSERT INTO teachers (username, email, full_name, password_hash) VALUES (?,?,?,?)')
      .run(username, email || null, full_name.trim(), await bcrypt.hash(password, 12));
    res.json({ id: Number(r.lastInsertRowid) });
  } catch { bad(res, 'Мұндай логин немесе email бар'); }
}));
app.put('/api/admin/teachers/:id/password', auth, adminOnly, wrap(async (req, res) => {
  if (String(req.body?.password || '').length < 8) return bad(res, 'Құпиясөз кемінде 8 таңба');
  db.prepare('UPDATE teachers SET password_hash = ? WHERE id = ?').run(await bcrypt.hash(req.body.password, 12), Number(req.params.id));
  db.prepare('DELETE FROM sessions WHERE teacher_id = ?').run(Number(req.params.id));
  res.json({ ok: true });
}));
app.put('/api/admin/requests/:id', auth, adminOnly, (req, res) => {
  db.prepare("UPDATE password_reset_requests SET status = 'closed' WHERE id = ?").run(Number(req.params.id));
  res.json({ ok: true });
});

// ---------- Жалпы CRUD ----------
const RESOURCES = {
  classes: { fields: ['name', 'grade', 'description'], required: ['name'] },
  students: { fields: ['class_id', 'full_name', 'avatar', 'preferences', 'needs', 'supports', 'notes'], required: ['full_name'] },
  observations: { fields: ['student_id', 'text'], required: ['student_id', 'text'] },
  lessons: { fields: ['class_id', 'title', 'subject', 'grade', 'topic', 'story_id', 'source_text', 'objective', 'scheduled_at', 'status'], required: ['title'] },
  materials: { fields: ['student_id', 'lesson_id', 'title', 'subject', 'grade', 'topic', 'needs', 'supports', 'formats', 'content', 'assigned'], required: ['title', 'content'] },
  assignments: { fields: ['student_id', 'lesson_id', 'objective', 'difficulty', 'tasks', 'status', 'answers', 'score'], required: ['tasks'] },
  results: { fields: ['student_id', 'lesson_id', 'activity_type', 'activity_key', 'correct', 'total', 'attempts', 'stars', 'duration_sec', 'adaptations', 'objective_met'], required: ['activity_type', 'activity_key'] },
  feedback: { fields: ['student_id', 'lesson_id', 'emotion', 'message', 'stars', 'badge'], required: [] },
  recommendations: { fields: [], required: [], readOnly: true },
  videos: { fields: ['title', 'url', 'subject', 'grade', 'topic', 'description', 'settings', 'status'], required: ['title', 'url'] },
  lesson_videos: { fields: ['lesson_id', 'video_id', 'stage', 'position'], required: ['lesson_id', 'video_id'] },
};
const FILTERS = ['student_id', 'class_id', 'lesson_id', 'status', 'activity_type', 'video_id'];
const REFS = { student_id: 'students', class_id: 'classes', lesson_id: 'lessons', video_id: 'videos' };

// Генерация нәтижесінің шынайы көзін серверде сақтаймыз (клиент «ai» деп өзі белгілей алмайды)
const generations = new Map();
function rememberGeneration(teacherId, meta) {
  const id = crypto.randomUUID();
  generations.set(id, { ...meta, teacherId, at: Date.now() });
  for (const [k, v] of generations) if (Date.now() - v.at > 6 * 3600e3) generations.delete(k);
  return id;
}

function validateBody(name, body, teacherId, partial) {
  const cfg = RESOURCES[name];
  const data = {};
  for (const f of cfg.fields) if (body[f] !== undefined) data[f] = body[f];
  if (!partial) for (const r of cfg.required) if (data[r] === undefined || data[r] === '' || data[r] === null) throw new Error(`Міндетті өріс толтырылмаған: ${r}`);
  for (const [k, table] of Object.entries(REFS)) {
    if (data[k] !== undefined && data[k] !== null && data[k] !== '') {
      data[k] = Number(data[k]);
      const own = db.prepare(`SELECT id FROM ${table} WHERE id = ? AND teacher_id = ?`).get(data[k], teacherId);
      if (!own) throw new Error('Байланысты жазба табылмады');
    } else if (data[k] === '') data[k] = null;
  }
  if (name === 'students' && data.full_name !== undefined && String(data.full_name).trim().length < 2) throw new Error('Оқушының аты-жөні тым қысқа');
  if (name === 'videos') {
    if (data.title !== undefined && String(data.title).trim().length < 2) throw new Error('Видео атауын енгізіңіз');
    if (data.url !== undefined) {
      const y = parseYouTube(data.url);
      if (!y.ok) throw new Error(y.error);
      data.video_id = y.id;
      data.url = `https://www.youtube.com/watch?v=${y.id}`;
      if (y.start && !(data.settings && data.settings.start)) data.settings = { ...(data.settings || {}), start: y.start };
    }
    if (data.settings !== undefined) data.settings = sanitizeVideoSettings(data.settings);
    if (data.status !== undefined && !['ok', 'embed_disabled', 'unavailable', 'unverified'].includes(data.status)) data.status = 'unverified';
    for (const k of ['description']) if (data[k] && String(data[k]).length > 3000) throw new Error('Сипаттама тым ұзын');
  }
  if (name === 'lesson_videos') {
    if (data.stage !== undefined && !VIDEO_STAGES.some((s) => s.id === data.stage)) throw new Error('Сабақ кезеңі дұрыс емес');
    if (!partial && db.prepare('SELECT 1 FROM lesson_videos WHERE lesson_id = ? AND video_id = ?').get(data.lesson_id, data.video_id)) throw new Error('Бұл видео осы сабаққа бұрын қосылған');
  }
  if (name === 'results') {
    for (const k of ['correct', 'total', 'attempts', 'stars']) if (data[k] !== undefined) data[k] = Math.max(0, Math.min(1000, Number(data[k]) || 0));
    if (data.correct > data.total) data.correct = data.total;
  }
  return data;
}

function sanitizeVideoSettings(v) {
  const o = { ...DEFAULT_VIDEO_SETTINGS, ...(v && typeof v === 'object' ? v : {}) };
  const num = (x) => Math.max(0, Math.min(86400, Math.round(Number(x) || 0)));
  o.start = num(o.start); o.end = num(o.end);
  if (o.end && o.end <= o.start) throw new Error('Аяқталу уақыты басталу уақытынан кейін болуы керек');
  o.segments = (Array.isArray(o.segments) ? o.segments : []).map(num).filter((x) => x > o.start && (!o.end || x < o.end)).sort((a, b) => a - b).slice(0, 20);
  o.questions = (Array.isArray(o.questions) ? o.questions : []).slice(0, 30).map((q) => ({
    q: String(q?.q || '').slice(0, 300), options: Array.isArray(q?.options) ? q.options.map(String).filter(Boolean).slice(0, 6) : [],
    answer: q?.answer ? String(q.answer) : '', at: q?.at !== undefined && q?.at !== null && q?.at !== '' ? num(q.at) : null,
  })).filter((q) => q.q.trim());
  for (const k of ['subtitles', 'subtitlesVerified', 'showText', 'showPreview']) o[k] = Boolean(o[k]);
  o.textExplanation = String(o.textExplanation || '').slice(0, 4000);
  o.shortDescription = String(o.shortDescription || '').slice(0, 500);
  return o;
}

function listQuery(name, teacherId, query) {
  const where = ['t.teacher_id = ?'];
  const args = [teacherId];
  for (const f of FILTERS) if (query[f] !== undefined && RESOURCES[name] && (RESOURCES[name].fields.includes(f) || name === 'recommendations')) { where.push(`t.${f} = ?`); args.push(query[f]); }
  let sql = `SELECT t.* FROM ${name} t`;
  if (name === 'students') sql = 'SELECT t.*, c.name AS class_name FROM students t LEFT JOIN classes c ON c.id = t.class_id';
  if (['materials', 'assignments', 'results', 'feedback', 'observations', 'recommendations'].includes(name)) sql = `SELECT t.*, s.full_name AS student_name FROM ${name} t LEFT JOIN students s ON s.id = t.student_id`;
  if (name === 'classes') sql = 'SELECT t.*, (SELECT COUNT(*) FROM students s WHERE s.class_id = t.id) AS student_count FROM classes t';
  if (name === 'lessons') sql = 'SELECT t.*, c.name AS class_name, (SELECT COUNT(*) FROM lesson_videos lv WHERE lv.lesson_id = t.id) AS video_count FROM lessons t LEFT JOIN classes c ON c.id = t.class_id';
  if (name === 'videos') sql = 'SELECT t.*, (SELECT COUNT(*) FROM lesson_videos lv WHERE lv.video_id = t.id) AS lesson_count FROM videos t';
  if (name === 'lesson_videos') sql = 'SELECT t.*, l.title AS lesson_title, v.title AS video_title FROM lesson_videos t LEFT JOIN lessons l ON l.id = t.lesson_id LEFT JOIN videos v ON v.id = t.video_id';
  const limit = Math.min(Number(query.limit) || 500, 1000);
  return db.prepare(`${sql} WHERE ${where.join(' AND ')} ORDER BY t.id DESC LIMIT ${limit}`).all(...args).map(parseRow);
}

app.get('/api/r/:name', auth, (req, res) => {
  if (!RESOURCES[req.params.name]) return bad(res, 'Белгісіз ресурс', 404);
  res.json(listQuery(req.params.name, req.teacher.id, req.query));
});
app.get('/api/r/:name/:id', auth, (req, res) => {
  const { name, id } = req.params;
  if (!RESOURCES[name]) return bad(res, 'Белгісіз ресурс', 404);
  const row = listQuery(name, req.teacher.id, {}).find((r) => r.id === Number(id));
  if (!row) return bad(res, 'Жазба табылмады', 404);
  res.json(row);
});
app.post('/api/r/:name', auth, (req, res) => {
  const { name } = req.params;
  const cfg = RESOURCES[name];
  if (!cfg || cfg.readOnly) return bad(res, 'Белгісіз ресурс', 404);
  let data;
  try { data = validateBody(name, req.body || {}, req.teacher.id, false); } catch (e) { return bad(res, e.message); }
  if (name === 'materials' || name === 'assignments') {
    const g = req.body.generation_id && generations.get(req.body.generation_id);
    data.source = g && g.teacherId === req.teacher.id ? g.source : 'manual';
    if (name === 'materials') data.model = g?.model || null;
  }
  const keys = Object.keys(data);
  const r = db.prepare(`INSERT INTO ${name} (teacher_id${keys.map((k) => ', ' + k).join('')}) VALUES (?${keys.map(() => ', ?').join('')})`)
    .run(req.teacher.id, ...keys.map((k) => serialize(k, data[k])));
  res.status(201).json(listQuery(name, req.teacher.id, {}).find((x) => x.id === Number(r.lastInsertRowid)));
});
app.put('/api/r/:name/:id', auth, (req, res) => {
  const { name, id } = req.params;
  const cfg = RESOURCES[name];
  if (!cfg || cfg.readOnly) return bad(res, 'Белгісіз ресурс', 404);
  let data;
  try { data = validateBody(name, req.body || {}, req.teacher.id, true); } catch (e) { return bad(res, e.message); }
  const keys = Object.keys(data);
  if (!keys.length) return bad(res, 'Өзгеріс жоқ');
  const extra = name === 'materials' ? ", updated_at = datetime('now')" : '';
  const r = db.prepare(`UPDATE ${name} SET ${keys.map((k) => `${k} = ?`).join(', ')}${extra} WHERE id = ? AND teacher_id = ?`)
    .run(...keys.map((k) => serialize(k, data[k])), Number(id), req.teacher.id);
  if (!r.changes) return bad(res, 'Жазба табылмады', 404);
  res.json(listQuery(name, req.teacher.id, {}).find((x) => x.id === Number(id)));
});
app.delete('/api/r/:name/:id', auth, (req, res) => {
  const { name, id } = req.params;
  if (!RESOURCES[name]) return bad(res, 'Белгісіз ресурс', 404);
  const r = db.prepare(`DELETE FROM ${name} WHERE id = ? AND teacher_id = ?`).run(Number(id), req.teacher.id);
  if (!r.changes) return bad(res, 'Жазба табылмады', 404);
  res.json({ ok: true });
});

// ---------- YouTube тексеру ----------
app.get('/api/videos/check', auth, rateLimit({ windowMs: 60e3, limit: 30, message: { error: 'Тексеру сұраулары тым жиі.' } }), wrap(async (req, res) => {
  const y = parseYouTube(req.query.url);
  if (!y.ok) return bad(res, y.error);
  res.json({ video_id: y.id, start: y.start, ...(await checkYouTube(y.id)) });
}));

// ---------- Қазақша дыбыстау (ISSAI KazakhTTS, Назарбаев университеті) ----------
app.get('/api/tts/status', auth, (req, res) => res.json(ttsStatus()));
app.post('/api/tts', auth, rateLimit({ windowMs: 60e3, limit: 90, message: { error: 'Дыбыстау сұраулары тым жиі. Бір минут күтіңіз.' } }), wrap(async (req, res) => {
  const text = String(req.body?.text || '');
  if (!text.trim()) return bad(res, 'Мәтін бос');
  if (text.length > 3000) return bad(res, 'Мәтін тым ұзын (3000 таңбадан аспауы керек)');
  try {
    const r = await synthesize(text, String(req.body?.voice || ''), Number(req.body?.rate) || 1);
    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('Cache-Control', 'private, max-age=86400');
    res.setHeader('X-TTS-Cache', r.cached ? 'hit' : 'miss');
    res.sendFile(r.file);
  } catch (e) { res.status(e.status || 500).json({ error: e.message || 'Дыбыстау қатесі' }); }
}));

// ---------- Статистика ----------
app.get('/api/stats/dashboard', auth, (req, res) => res.json(computeDashboard(req.teacher.id)));
app.get('/api/stats/student/:id', auth, (req, res) => {
  const a = computeStudentAnalytics(req.teacher.id, Number(req.params.id));
  if (!a) return bad(res, 'Оқушы табылмады', 404);
  res.json(a);
});

// ---------- AI ----------
const aiLimiter = rateLimit({ windowMs: 60e3, limit: 20, message: { error: 'AI сұраулары тым жиі. Бір минут күтіңіз.' } });
app.get('/api/ai/status', auth, (req, res) => res.json(aiStatus()));

function loadStudent(teacherId, id) {
  if (!id) return null;
  const s = db.prepare('SELECT s.*, c.name AS class_name FROM students s LEFT JOIN classes c ON c.id = s.class_id WHERE s.id = ? AND s.teacher_id = ?').get(Number(id), teacherId);
  return s ? parseRow(s) : null;
}
function genInput(req) {
  const b = req.body || {};
  const student = loadStudent(req.teacher.id, b.student_id);
  if (b.student_id && !student) throw new AIError('student', 404, 'Оқушы табылмады');
  const topic = String(b.topic || '').trim();
  if (topic.length < 2) throw new AIError('topic', 400, 'Сабақ тақырыбын енгізіңіз');
  let sourceText = String(b.source_text || '').trim();
  if (b.lesson_id) {
    const l = db.prepare('SELECT * FROM lessons WHERE id = ? AND teacher_id = ?').get(Number(b.lesson_id), req.teacher.id);
    if (l?.source_text && !sourceText) sourceText = l.source_text;
  }
  if (!sourceText && /әке мен бала/i.test(topic)) sourceText = STORY_SOURCE_TEXT;
  if (sourceText.length > 12000) throw new AIError('long', 400, 'Мәтін тым ұзын (12 000 таңбадан аспауы керек).');
  const arr = (v) => (Array.isArray(v) ? v.map(String).slice(0, 60) : []);
  return {
    student, topic, sourceText,
    subject: String(b.subject || 'Әдебиеттік оқу'), grade: String(b.grade || '3-сынып'),
    needs: arr(b.needs ?? student?.needs), supports: arr(b.supports ?? student?.supports), formats: arr(b.formats),
  };
}

app.post('/api/ai/adapt', auth, aiLimiter, wrap(async (req, res) => {
  const input = genInput(req);
  if (!process.env.GEMINI_API_KEY) {
    const content = buildDemoMaterial(input);
    return res.json({ content, source: 'demo', model: null, generation_id: rememberGeneration(req.teacher.id, { source: 'demo' }), notice: 'GEMINI_API_KEY бапталмаған. Бұл — ереже негізіндегі демо бейімдеу, AI нәтижесі емес.' });
  }
  if (!input.sourceText) throw new AIError('no source', 400, 'Бейімдеу үшін түпнұсқа мәтінді енгізіңіз.');
  const { data, model, usage } = await geminiJSON({ prompt: adaptationPrompt(input), teacherId: req.teacher.id, kind: 'adapt' });
  const content = filterFormats(validateContent(data), input.formats);
  res.json({ content, source: 'ai', model, usage: { prompt: usage.promptTokenCount, output: usage.candidatesTokenCount }, generation_id: rememberGeneration(req.teacher.id, { source: 'ai', model }) });
}));

app.post('/api/ai/section', auth, aiLimiter, wrap(async (req, res) => {
  const input = genInput(req);
  const section = String(req.body.section || '');
  const allowed = ['adaptedText', 'simplified', 'shortVersion', 'syllables', 'vocabulary', 'visualSuggestions', 'questions', 'assignments', 'activities', 'teacherGuidance'];
  if (!allowed.includes(section)) return bad(res, 'Белгісіз бөлім');
  if (!process.env.GEMINI_API_KEY) {
    const content = buildDemoMaterial({ ...input, formats: [] });
    return res.json({ value: content[section], source: 'demo', notice: 'Демо режим: бөлім ереже бойынша қайта құрылды (AI емес).' });
  }
  const { data, model } = await geminiJSON({ prompt: sectionPrompt({ ...input, section, current: req.body.current }), teacherId: req.teacher.id, kind: 'section' });
  const merged = validateContent({ adaptedText: 'x', ...data });
  res.json({ value: merged[section], source: 'ai', model });
}));

app.post('/api/ai/assignment', auth, aiLimiter, wrap(async (req, res) => {
  const input = genInput(req);
  const objective = String(req.body.objective || '').trim();
  const difficulty = ['жеңіл', 'орташа', 'күрделі'].includes(req.body.difficulty) ? req.body.difficulty : 'орташа';
  if (!process.env.GEMINI_API_KEY) {
    const a = buildDemoAssignment({ ...input, objective, difficulty });
    return res.json({ ...a, source: 'demo', generation_id: rememberGeneration(req.teacher.id, { source: 'demo' }), notice: 'Демо режим: тапсырмалар ереже бойынша құрылды (AI емес).' });
  }
  const { data, model } = await geminiJSON({ prompt: assignmentPrompt({ ...input, objective, difficulty }), teacherId: req.teacher.id, kind: 'assignment' });
  res.json({ ...validateAssignment(data), source: 'ai', model, generation_id: rememberGeneration(req.teacher.id, { source: 'ai', model }) });
}));

app.post('/api/ai/recommendation', auth, aiLimiter, wrap(async (req, res) => {
  const a = computeStudentAnalytics(req.teacher.id, Number(req.body?.student_id));
  if (!a) return bad(res, 'Оқушы табылмады', 404);
  const stats = { student: { full_name: a.student.full_name }, needs: a.student.needs, totals: a.totals, byType: a.byType, emotions: a.emotions, adaptations: a.adaptations };
  let text, source = 'rule', model = null;
  if (process.env.GEMINI_API_KEY && a.totals.activities > 0) {
    const r = await geminiJSON({ prompt: recommendationPrompt(stats), teacherId: req.teacher.id, kind: 'recommendation' });
    text = String(r.data?.recommendation || '').trim();
    if (!text) throw new AIError('empty', 502, 'AI ұсыныс қайтармады.');
    source = 'ai'; model = r.model;
  } else {
    text = buildRuleRecommendation(stats);
  }
  const r = db.prepare('INSERT INTO recommendations (teacher_id, student_id, text, source, model) VALUES (?,?,?,?,?)').run(req.teacher.id, a.student.id, text, source, model);
  res.json({ id: Number(r.lastInsertRowid), text, source, model });
}));

app.post('/api/ai/image', auth, aiLimiter, wrap(async (req, res) => {
  const prompt = String(req.body?.prompt || '').trim();
  if (prompt.length < 5) return bad(res, 'Сурет сипаттамасын енгізіңіз');
  res.json(await grokImage({ prompt: `Child-friendly, respectful educational illustration for primary school: ${prompt}`, teacherId: req.teacher.id }));
}));

app.get('/api/health', (req, res) => res.json({ ok: true, ai: { gemini: Boolean(process.env.GEMINI_API_KEY) } }));

// ---------- Статикалық фронтенд (production) ----------
const dist = path.join(__dirname, '..', 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist, { index: false, maxAge: '1h' }));
  app.get('/{*splat}', (req, res, next) => (req.path.startsWith('/api') ? next() : res.sendFile(path.join(dist, 'index.html'))));
}

app.use('/api', (req, res) => bad(res, 'Маршрут табылмады', 404));
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, _next) => {
  if (err instanceof AIError) {
    console.warn('[ai]', err.message);
    return res.status(err.status).json({ error: err.userMessage });
  }
  console.error(err);
  res.status(500).json({ error: 'Сервер қатесі. Кейінірек қайталаңыз.' });
});

app.listen(PORT, () => console.log(`[server] Бірге AI API: http://localhost:${PORT} (AI: ${process.env.GEMINI_API_KEY ? 'Gemini' : 'демо режим'})`));
