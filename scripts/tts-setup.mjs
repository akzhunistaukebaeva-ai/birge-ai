// ISSAI KazakhTTS (Назарбаев университеті) дауыс моделін және Piper қозғалтқышын орнату.
// Қолдануы: npm run tts:setup
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const dir = path.resolve('models');
const model = path.join(dir, 'kk-issai-high.onnx');
const URL = 'https://github.com/rhasspy/piper/releases/download/v0.0.2/voice-kk-issai-high.tar.gz';
const py = process.env.PIPER_PYTHON || 'python3';
fs.mkdirSync(dir, { recursive: true });
console.log('1/2 Piper (piper-tts) Python пакетін орнату…');
try { execSync(`${py} -m pip install --upgrade piper-tts`, { stdio: 'inherit' }); }
catch { execSync(`${py} -m pip install --break-system-packages --upgrade piper-tts`, { stdio: 'inherit' }); }
if (fs.existsSync(model)) { console.log('2/2 Модель бұрыннан бар:', model); process.exit(0); }
console.log('2/2 ISSAI kk-issai-high моделін жүктеу (~120 МБ)…');
const res = await fetch(URL);
if (!res.ok) { console.error('Жүктеу сәтсіз:', res.status); process.exit(1); }
const tgz = path.join(dir, 'voice.tar.gz');
fs.writeFileSync(tgz, Buffer.from(await res.arrayBuffer()));
execSync(`tar -xzf "${tgz}" -C "${dir}"`, { stdio: 'inherit' });
fs.unlinkSync(tgz);
console.log('Дайын. Серверді қайта іске қосыңыз.');
