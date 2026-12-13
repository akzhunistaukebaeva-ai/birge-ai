// Бастапқы әкімші тіркелгісі және демо сыныбы.
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { db } from './db.js';
import { STORY_META, STORY_SOURCE_TEXT } from '../shared/story.js';
import { STORY_VIDEOS } from '../shared/storyVideos.js';
import { DEFAULT_VIDEO_SETTINGS } from '../shared/youtube.js';
import { checkYouTube } from './youtube.js';

/**
 * «Әке мен бала» сабағы бар әр мұғалімнің кітапханасына тақырыпқа сай YouTube видеоларын
 * бір рет қосады (бұрыннан бар дерекқорларда да). Мұғалім кейін өңдей немесе жоя алады —
 * қайта қосылмайды.
 */
export function ensureStoryVideos() {
  db.exec('CREATE TABLE IF NOT EXISTS _seed_flags (name TEXT PRIMARY KEY, done_at TEXT DEFAULT (datetime(\'now\')))');
  if (db.prepare("SELECT 1 FROM _seed_flags WHERE name = 'story_videos_v1'").get()) return;
  const lessons = db.prepare("SELECT id, teacher_id FROM lessons WHERE story_id = ?").all(STORY_META.id);
  let added = 0;
  for (const l of lessons) {
    STORY_VIDEOS.forEach((v, i) => {
      let row = db.prepare('SELECT id FROM videos WHERE teacher_id = ? AND video_id = ?').get(l.teacher_id, v.video_id);
      if (!row) {
        const r = db.prepare('INSERT INTO videos (teacher_id, title, url, video_id, subject, grade, topic, description, settings, status) VALUES (?,?,?,?,?,?,?,?,?,?)')
          .run(l.teacher_id, v.title, v.url, v.video_id, v.subject, v.grade, v.topic, v.description, JSON.stringify({ ...DEFAULT_VIDEO_SETTINGS, ...v.settings }), 'unverified');
        row = { id: Number(r.lastInsertRowid) };
        added++;
      }
      if (v.stage && !db.prepare('SELECT 1 FROM lesson_videos WHERE lesson_id = ? AND video_id = ?').get(l.id, row.id)) {
        db.prepare('INSERT INTO lesson_videos (teacher_id, lesson_id, video_id, stage, position) VALUES (?,?,?,?,?)').run(l.teacher_id, l.id, row.id, v.stage, i);
      }
    });
  }
  db.prepare("INSERT INTO _seed_flags (name) VALUES ('story_videos_v1')").run();
  if (added) console.log(`[seed] «Әке мен бала» тақырыбына ${added} YouTube видео қосылды`);
}

/** Тексерілмеген видеолардың қолжетімділігін фонда тексереді (oEmbed) */
export async function verifyVideosInBackground() {
  const rows = db.prepare("SELECT id, video_id FROM videos WHERE status = 'unverified'").all();
  for (const r of rows) {
    const res = await checkYouTube(r.video_id);
    if (res.status !== 'unverified') db.prepare('UPDATE videos SET status = ? WHERE id = ?').run(res.status, r.id);
  }
  const bad = db.prepare("SELECT COUNT(*) n FROM videos WHERE status IN ('embed_disabled','unavailable')").get().n;
  if (rows.length) console.log(`[videos] ${rows.length} видео тексерілді${bad ? `, ${bad} видеоны платформада ойнату мүмкін емес` : ''}`);
}

export function seed() {
  const exists = db.prepare('SELECT COUNT(*) n FROM teachers').get().n;
  if (exists) return;

  const username = (process.env.ADMIN_USERNAME || 'admin').trim();
  let password = process.env.ADMIN_PASSWORD;
  if (!password) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('ADMIN_PASSWORD орнатылмаған. Production режимінде әкімші құпиясөзі міндетті.');
    }
    password = crypto.randomBytes(9).toString('base64url');
    console.log('\n==============================================');
    console.log(' ADMIN_PASSWORD берілмеді — уақытша құпиясөз жасалды:');
    console.log(`   логин: ${username}`);
    console.log(`   құпиясөз: ${password}`);
    console.log(' Кіргеннен кейін «Жеке баптаулар» бөлімінде өзгертіңіз.');
    console.log('==============================================\n');
  }
  if (password.length < 8) throw new Error('ADMIN_PASSWORD кемінде 8 таңба болуы керек.');

  const r = db.prepare('INSERT INTO teachers (username, email, full_name, school, password_hash, role, settings) VALUES (?,?,?,?,?,?,?)').run(
    username,
    process.env.ADMIN_EMAIL || null,
    process.env.ADMIN_FULLNAME || 'Әкімші мұғалім',
    process.env.ADMIN_SCHOOL || null,
    bcrypt.hashSync(password, 12),
    'admin',
    JSON.stringify({ sound: true, volume: 0.5, clickSound: true, successSound: true, notifySound: true }),
  );
  const tid = Number(r.lastInsertRowid);
  console.log(`[seed] Әкімші тіркелгісі жасалды: ${username}`);

  if (process.env.SEED_DEMO === 'false') return;
  // Демо сынып: статистикасы бос, нәтижелер тек нақты қолданыстан пайда болады.
  const c = db.prepare('INSERT INTO classes (teacher_id, name, grade, description) VALUES (?,?,?,?)')
    .run(tid, '3 «А» сыныбы (демо)', '3-сынып', 'Демонстрациялық сынып. Оқушы профильдері мысал ретінде құрылған.');
  const cid = Number(c.lastInsertRowid);
  const students = [
    ['Айару (демо)', '📖', 'Суреттермен жұмыс істегенді ұнатады', ['reading'], ['reading_syllables', 'reading_keywords', 'reading_simple', 'reading_pictures']],
    ['Нұрсұлтан (демо)', '🔭', 'Тыңдап үйренгенді жақсы көреді', ['visual'], ['visual_font', 'visual_contrast', 'visual_big_pictures', 'visual_audio']],
    ['Дана (демо)', '🎯', 'Қысқа тапсырмаларды тез орындайды', ['focus'], ['focus_short_blocks', 'focus_one_task', 'focus_steps', 'focus_progress']],
    ['Ерасыл (демо)', '💬', 'Карталар арқылы жауап бергенді ұнатады', ['speech', 'social'], ['speech_yesno', 'speech_pictures', 'speech_cards', 'social_emotions', 'social_positive']],
  ];
  for (const [name, avatar, pref, needs, supports] of students) {
    db.prepare('INSERT INTO students (teacher_id, class_id, full_name, avatar, preferences, needs, supports, notes) VALUES (?,?,?,?,?,?,?,?)')
      .run(tid, cid, name, avatar, pref, JSON.stringify(needs), JSON.stringify(supports), 'Демо профиль — нақты оқушы емес.');
  }
  db.prepare('INSERT INTO lessons (teacher_id, class_id, title, subject, grade, topic, story_id, source_text, objective, scheduled_at, status) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
    .run(tid, cid, `${STORY_META.author} — «${STORY_META.title}»`, STORY_META.subject, STORY_META.grade, `${STORY_META.author} — «${STORY_META.title}»`,
      STORY_META.id, STORY_SOURCE_TEXT, STORY_META.objective, new Date(Date.now() + 864e5).toISOString().slice(0, 10) + 'T09:00', 'planned');
  console.log('[seed] Демо сынып, 4 демо оқушы және «Әке мен бала» сабағы қосылды');
}
