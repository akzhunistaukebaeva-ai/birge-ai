// Барлық статистика базадағы нақты жазбалардан есептеледі.
import { db, parseRow } from './db.js';

const pct = (c, t) => (t > 0 ? Math.round((c / t) * 100) : 0);

export function computeDashboard(tid) {
  const one = (sql, ...a) => db.prepare(sql).get(tid, ...a);
  const counts = {
    students: one('SELECT COUNT(*) n FROM students WHERE teacher_id = ?').n,
    classes: one('SELECT COUNT(*) n FROM classes WHERE teacher_id = ?').n,
    activeLessons: one("SELECT COUNT(*) n FROM lessons WHERE teacher_id = ? AND status != 'done'").n,
    lessons: one('SELECT COUNT(*) n FROM lessons WHERE teacher_id = ?').n,
    materials: one('SELECT COUNT(*) n FROM materials WHERE teacher_id = ?').n,
    completedActivities: one('SELECT COUNT(*) n FROM results WHERE teacher_id = ?').n,
    assignmentsDone: one("SELECT COUNT(*) n FROM assignments WHERE teacher_id = ? AND status = 'completed'").n,
    videos: one('SELECT COUNT(*) n FROM videos WHERE teacher_id = ?').n,
    stars: one('SELECT COALESCE(SUM(stars),0) n FROM results WHERE teacher_id = ?').n,
    badges: one('SELECT COUNT(*) n FROM feedback WHERE teacher_id = ? AND badge IS NOT NULL').n,
    doneLessons: one("SELECT COUNT(*) n FROM lessons WHERE teacher_id = ? AND status = 'done'").n,
  };
  const agg = one('SELECT SUM(correct) c, SUM(total) t FROM results WHERE teacher_id = ? AND total > 0');
  counts.avgProgress = pct(agg.c || 0, agg.t || 0);

  const recent = db.prepare(`
    SELECT * FROM (
      SELECT 'result' kind, r.created_at, s.full_name who, r.activity_key what, r.correct, r.total FROM results r LEFT JOIN students s ON s.id = r.student_id WHERE r.teacher_id = ?
      UNION ALL
      SELECT 'material', m.created_at, s.full_name, m.title, NULL, NULL FROM materials m LEFT JOIN students s ON s.id = m.student_id WHERE m.teacher_id = ?
      UNION ALL
      SELECT 'feedback', f.created_at, s.full_name, f.emotion, NULL, NULL FROM feedback f LEFT JOIN students s ON s.id = f.student_id WHERE f.teacher_id = ?
      UNION ALL
      SELECT 'student', created_at, full_name, NULL, NULL, NULL FROM students WHERE teacher_id = ?
    ) ORDER BY created_at DESC LIMIT 8`).all(tid, tid, tid, tid);

  const upcoming = db.prepare(`SELECT l.*, c.name class_name FROM lessons l LEFT JOIN classes c ON c.id = l.class_id
    WHERE l.teacher_id = ? AND l.status != 'done' ORDER BY COALESCE(l.scheduled_at, '9999') ASC LIMIT 5`).all(tid).map(parseRow);

  const perStudent = db.prepare(`SELECT s.id, s.full_name, s.avatar, s.needs, COUNT(r.id) activities, COALESCE(SUM(r.stars),0) stars, COALESCE(SUM(r.correct),0) c, COALESCE(SUM(r.total),0) t
    FROM students s LEFT JOIN results r ON r.student_id = s.id WHERE s.teacher_id = ? GROUP BY s.id ORDER BY s.full_name`).all(tid)
    .map((r) => ({ id: r.id, name: r.full_name, avatar: r.avatar, needs: JSON.parse(r.needs || '[]'), activities: r.activities, stars: r.stars, progress: pct(r.c, r.t) }));

  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10);
    const r = db.prepare("SELECT COUNT(*) n, COALESCE(SUM(correct),0) c, COALESCE(SUM(total),0) t FROM results WHERE teacher_id = ? AND substr(created_at,1,10) = ?").get(tid, d);
    days.push({ date: d.slice(5), activities: r.n, progress: pct(r.c, r.t) });
  }
  return { counts, recent, upcoming, perStudent, days };
}

export function computeStudentAnalytics(tid, sid) {
  const s = db.prepare('SELECT s.*, c.name class_name FROM students s LEFT JOIN classes c ON c.id = s.class_id WHERE s.id = ? AND s.teacher_id = ?').get(sid, tid);
  if (!s) return null;
  const student = parseRow(s);
  const results = db.prepare('SELECT * FROM results WHERE student_id = ? AND teacher_id = ? ORDER BY created_at ASC, id ASC').all(sid, tid).map(parseRow);
  const totals = results.reduce((a, r) => ({
    activities: a.activities + 1, correct: a.correct + r.correct, total: a.total + r.total,
    attempts: a.attempts + r.attempts, stars: a.stars + r.stars, objectivesMet: a.objectivesMet + (r.objective_met ? 1 : 0),
  }), { activities: 0, correct: 0, total: 0, attempts: 0, stars: 0, objectivesMet: 0 });
  totals.pct = pct(totals.correct, totals.total);

  const byType = {};
  const adaptations = {};
  for (const r of results) {
    const k = r.activity_key;
    byType[k] ||= { count: 0, correct: 0, total: 0, type: r.activity_type };
    byType[k].count++; byType[k].correct += r.correct; byType[k].total += r.total;
    for (const a of r.adaptations || []) adaptations[a] = (adaptations[a] || 0) + 1;
  }
  for (const v of Object.values(byType)) v.pct = pct(v.correct, v.total);

  const timelineMap = new Map();
  for (const r of results) {
    const d = r.created_at.slice(0, 10);
    const e = timelineMap.get(d) || { date: d, c: 0, t: 0, activities: 0 };
    e.c += r.correct; e.t += r.total; e.activities++;
    timelineMap.set(d, e);
  }
  const timeline = [...timelineMap.values()].map((e) => ({ date: e.date.slice(5), progress: pct(e.c, e.t), activities: e.activities }));

  const feedback = db.prepare('SELECT * FROM feedback WHERE student_id = ? AND teacher_id = ? ORDER BY id DESC').all(sid, tid).map(parseRow);
  const emotions = {};
  for (const f of feedback) if (f.emotion) emotions[f.emotion] = (emotions[f.emotion] || 0) + 1;
  const observations = db.prepare('SELECT * FROM observations WHERE student_id = ? AND teacher_id = ? ORDER BY id DESC').all(sid, tid);
  const recommendations = db.prepare('SELECT * FROM recommendations WHERE student_id = ? AND teacher_id = ? ORDER BY id DESC LIMIT 10').all(sid, tid);
  const materials = db.prepare('SELECT id, title, source, created_at, assigned FROM materials WHERE student_id = ? AND teacher_id = ? ORDER BY id DESC').all(sid, tid);
  const assignments = db.prepare('SELECT id, objective, status, score, source, created_at FROM assignments WHERE student_id = ? AND teacher_id = ? ORDER BY id DESC').all(sid, tid);
  const badges = feedback.map((f) => f.badge).filter(Boolean);
  return { student, totals, byType, adaptations, timeline, results: results.slice(-30).reverse(), feedback, emotions, observations, recommendations, materials, assignments, badges };
}
