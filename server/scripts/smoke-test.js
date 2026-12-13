// API тесті: уақытша дерекқормен серверді іске қосып, негізгі сценарийлерді тексереді.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'birge-test-'));
const PORT = 3999, B = `http://localhost:${PORT}`;
const env = { ...process.env, PORT: String(PORT), DATABASE_PATH: path.join(dir, 't.db'), ADMIN_USERNAME: 'admin', ADMIN_PASSWORD: 'TestPass123', GEMINI_API_KEY: '', NODE_ENV: 'test' };
const start = () => spawn(process.execPath, ['server/index.js'], { env, stdio: 'ignore' });
let srv = start();
let cookie = '';
let pass = 0, fail = 0;
const t = (name, ok) => { ok ? pass++ : fail++; console.log(`${ok ? '✓' : '✗'} ${name}`); };
const req = async (m, p, body, useCookie = true) => {
  const r = await fetch(B + p, { method: m, headers: { 'Content-Type': 'application/json', ...(useCookie && cookie ? { cookie } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
  return { s: r.status, d: await r.json().catch(() => ({})) };
};
const wait = async () => { for (let i = 0; i < 80; i++) { try { await fetch(B + '/api/health'); return; } catch { await new Promise((r) => setTimeout(r, 150)); } } };
try {
  await wait();
  await new Promise((r) => setTimeout(r, 4000)); // TTS моделі жүктелуін күту
  t('Қорғалған маршрут кірусіз 401', (await req('GET', '/api/r/students', null, false)).s === 401);
  t('Қате құпиясөз 401', (await req('POST', '/api/auth/login', { login: 'admin', password: 'wrongpass' })).s === 401);
  t('Кіру сәтті', (await req('POST', '/api/auth/login', { login: 'admin', password: 'TestPass123', remember: true })).s === 200);
  const c = await req('POST', '/api/r/classes', { name: 'Тест сынып', grade: '3-сынып' });
  t('Сынып құру', c.s === 201 && c.d.id);
  t('Валидация: бос аты-жөні', (await req('POST', '/api/r/students', { full_name: '' })).s === 400);
  const a = await req('POST', '/api/r/students', { full_name: 'Оқушы А', class_id: c.d.id, needs: ['reading'], supports: ['reading_syllables', 'reading_pictures'] });
  const b = await req('POST', '/api/r/students', { full_name: 'Оқушы Б', class_id: c.d.id, needs: ['speech'], supports: ['speech_yesno'] });
  t('Оқушы қосу (бірнеше қажеттілік)', a.s === 201 && Array.isArray(a.d.supports) && a.d.supports.length === 2);
  t('Оқушыны өңдеу', (await req('PUT', `/api/r/students/${a.d.id}`, { preferences: 'Суретті ұнатады' })).d.preferences === 'Суретті ұнатады');
  const ga = await req('POST', '/api/ai/adapt', { student_id: a.d.id, topic: 'Әке мен бала' });
  const gb = await req('POST', '/api/ai/adapt', { student_id: b.d.id, topic: 'Әке мен бала' });
  t('Кілтсіз: демо деп белгіленеді', ga.d.source === 'demo' && !!ga.d.notice);
  t('Екі оқушыға әр түрлі бейімдеу', ga.d.content.questions[0].type === 'picture' && gb.d.content.questions[0].type === 'yesno');
  t('Буынға бөлу', /Ә-ке/.test(ga.d.content.syllables));
  const m = await req('POST', '/api/r/materials', { student_id: a.d.id, title: 'Тест', content: ga.d.content, generation_id: ga.d.generation_id });
  t('Материал сақталды (көзі серверде анықталды)', m.s === 201 && m.d.source === 'demo');
  const fake = await req('POST', '/api/r/materials', { student_id: a.d.id, title: 'Жалған', content: {}, source: 'ai' });
  t('Клиент «ai» деп өзі белгілей алмайды', fake.d.source === 'manual');
  t('Өзіндік жұмыс генерациясы', (await req('POST', '/api/ai/assignment', { student_id: b.d.id, topic: 'Әке мен бала', objective: 'Оқиғаларды ретімен атау' })).d.tasks?.some((x) => x.type === 'yesno'));
  t('Нәтиже жазу', (await req('POST', '/api/r/results', { student_id: a.d.id, activity_type: 'game', activity_key: 'Уақыт саяхаты', correct: 5, total: 6, attempts: 8, stars: 2, adaptations: ['Буынға бөлу'] })).s === 201);
  t('Кері байланыс', (await req('POST', '/api/r/feedback', { student_id: a.d.id, emotion: 'happy', stars: 3 })).s === 201);
  const an = await req('GET', `/api/stats/student/${a.d.id}`);
  t('Аналитика нақты деректерден', an.d.totals.correct === 5 && an.d.totals.total === 6 && an.d.emotions.happy === 1);
  const rec = await req('POST', '/api/ai/recommendation', { student_id: a.d.id });
  t('Ұсыныс ереже негізінде белгіленеді', rec.d.source === 'rule' && rec.d.text.includes('83%'));
  t('Дашборд статистикасы', (await req('GET', '/api/stats/dashboard')).d.counts.avgProgress === 83);
  // YouTube бейнесабақтары
  t('Қате YouTube сілтемесі қабылданбайды', (await req('POST', '/api/r/videos', { title: 'Видео', url: 'https://vimeo.com/123' })).s === 400);
  t('Ойнату тізімі қабылданбайды', (await req('GET', '/api/videos/check?url=' + encodeURIComponent('https://www.youtube.com/playlist?list=PL123'))).s === 400);
  const chk = await req('GET', '/api/videos/check?url=' + encodeURIComponent('https://youtu.be/dQw4w9WgXcQ?t=1m5s'));
  t('Видео ID және уақыт алынады', chk.d.video_id === 'dQw4w9WgXcQ' && chk.d.start === 65 && ['ok', 'unverified', 'embed_disabled', 'unavailable'].includes(chk.d.status));
  const v = await req('POST', '/api/r/videos', { title: 'Әке мен бала бейнесабақ', url: 'https://www.youtube.com/shorts/dQw4w9WgXcQ', subject: 'Әдебиеттік оқу', grade: '3-сынып', settings: { segments: [40, 20], end: 90, questions: [{ q: 'Жолда не жатты?', options: ['таға', 'доп'], answer: 'таға', at: 20 }] } });
  t('Видео сақталды (ID серверде алынды, үзілістер сұрыпталды)', v.s === 201 && v.d.video_id === 'dQw4w9WgXcQ' && v.d.settings.segments.join() === '20,40');
  t('Видеоны өңдеу', (await req('PUT', `/api/r/videos/${v.d.id}`, { title: 'Жаңа атау' })).d.title === 'Жаңа атау');
  t('Аяқталу уақыты тексеріледі', (await req('PUT', `/api/r/videos/${v.d.id}`, { settings: { start: 50, end: 10 } })).s === 400);
  const lsn = await req('POST', '/api/r/lessons', { title: 'Видеолы сабақ', topic: 'Әке мен бала' });
  const lv = await req('POST', '/api/r/lesson_videos', { lesson_id: lsn.d.id, video_id: v.d.id, stage: 'story' });
  t('Видеоны сабаққа қосу', lv.s === 201 && lv.d.stage === 'story');
  t('Қайталап қосуға болмайды', (await req('POST', '/api/r/lesson_videos', { lesson_id: lsn.d.id, video_id: v.d.id })).s === 400);
  t('Сабақта видео саны көрінеді', (await req('GET', `/api/r/lessons/${lsn.d.id}`)).d.video_count === 1);
  await req('DELETE', `/api/r/videos/${v.d.id}`);
  t('Видео жойылғанда сабақ байланысы да жойылады', (await req('GET', `/api/r/lesson_videos?lesson_id=${lsn.d.id}`)).d.length === 0);
  // Қазақша дыбыстау (ISSAI)
  const tts = await req('GET', '/api/tts/status');
  if (tts.d.available) {
    const r = await fetch(B + '/api/tts', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify({ text: 'Сәлем, 3-сынып!', voice: 'raya' }) });
    const buf = Buffer.from(await r.arrayBuffer());
    t('ISSAI дыбыстау WAV қайтарады', r.status === 200 && buf.slice(0, 4).toString() === 'RIFF' && buf.length > 20000);
  } else {
    t(`ISSAI дыбыстау қолжетімсіз күйі анық хабарланады (${tts.d.error || tts.d.status})`, tts.d.available === false && tts.d.status !== undefined);
  }
  // Қайта іске қосқаннан кейін деректер сақталады
  srv.kill(); await new Promise((r) => setTimeout(r, 400)); srv = start(); await wait();
  t('Сервер қайта қосылғаннан кейін сессия мен деректер сақталды', (await req('GET', '/api/r/students')).d.length >= 2);
  t('Шығу', (await req('POST', '/api/auth/logout')).s === 200 && (await req('GET', '/api/auth/me')).s === 401);
  let limited = false;
  for (let i = 0; i < 12; i++) if ((await req('POST', '/api/auth/login', { login: 'admin', password: 'badpass1' })).s === 429) limited = true;
  t('Кіру әрекеттерін шектеу (rate limit)', limited);
} catch (e) { console.error(e); fail++; } finally { srv.kill(); fs.rmSync(dir, { recursive: true, force: true }); }
console.log(`\n${pass} өтті, ${fail} сәтсіз`);
process.exit(fail ? 1 : 0);
