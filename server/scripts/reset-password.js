// Қолдануы: npm run reset-password -- <логин> <жаңа_құпиясөз>
import bcrypt from 'bcryptjs';
import { db } from '../db.js';
const [login, pw] = process.argv.slice(2);
if (!login || !pw || pw.length < 8) { console.error('Қолдануы: npm run reset-password -- <логин> <кемінде 8 таңбалы құпиясөз>'); process.exit(1); }
const r = db.prepare('UPDATE teachers SET password_hash = ? WHERE username = ?').run(bcrypt.hashSync(pw, 12), login);
if (!r.changes) { console.error('Пайдаланушы табылмады'); process.exit(1); }
db.prepare('DELETE FROM sessions WHERE teacher_id = (SELECT id FROM teachers WHERE username = ?)').run(login);
console.log(`«${login}» құпиясөзі жаңартылды.`);
