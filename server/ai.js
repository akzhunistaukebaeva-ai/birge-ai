// AI қызмет қабаты: барлық сұраулар тек серверде орындалады.
// Кілттер фронтендке ешқашан жіберілмейді.
import { db } from './db.js';
import { optionLabel, categoryById } from '../shared/needs.js';

const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta';
let cachedModel = null;

export function aiStatus() {
  return {
    gemini: {
      configured: Boolean(process.env.GEMINI_API_KEY),
      model: process.env.GEMINI_MODEL || cachedModel || null,
    },
    grok: {
      configured: Boolean(process.env.GROK_API_KEY && process.env.GROK_IMAGE_MODEL),
      model: process.env.GROK_IMAGE_MODEL || null,
    },
  };
}

export class AIError extends Error {
  constructor(message, status = 502, userMessage) {
    super(message);
    this.status = status;
    this.userMessage = userMessage || 'AI қызметі уақытша қолжетімсіз. Кейінірек қайталап көріңіз.';
  }
}

async function fetchWithTimeout(url, opts, ms = 60000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...opts, signal: ctrl.signal });
  } finally {
    clearTimeout(t);
  }
}

/** Модель атауы ойдан шығарылмайды: GEMINI_MODEL немесе models.list арқылы анықталады. */
async function resolveGeminiModel() {
  if (process.env.GEMINI_MODEL) return process.env.GEMINI_MODEL;
  if (cachedModel) return cachedModel;
  let res;
  try {
    res = await fetchWithTimeout(`${GEMINI_BASE}/models?pageSize=200`, {
      headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY },
    }, 15000);
  } catch (e) {
    throw new AIError(`models.list network: ${e.message}`, 502, 'Gemini қызметіне қосылу мүмкін болмады. Интернет байланысын тексеріңіз.');
  }
  if (!res.ok) throw new AIError(`models.list ${res.status}`, 502, 'Gemini модельдер тізімін алу мүмкін болмады. API кілтін тексеріңіз.');
  const data = await res.json();
  const candidates = (data.models || [])
    .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map((m) => m.name.replace(/^models\//, ''))
    .filter((n) => /flash/.test(n) && !/(lite|image|tts|audio|live|exp|embedding)/.test(n));
  // Ең жаңа нұсқаны таңдаймыз (сұрыптау нұсқа нөмірі бойынша)
  candidates.sort((a, b) => b.localeCompare(a, 'en', { numeric: true }));
  const stable = candidates.find((n) => !/preview/.test(n)) || candidates[0];
  if (!stable) throw new AIError('no flash model', 502, 'Қолжетімді Gemini моделі табылмады. GEMINI_MODEL айнымалысын көрсетіңіз.');
  cachedModel = stable;
  console.log(`[ai] Gemini моделі анықталды: ${stable}`);
  return stable;
}

function logUsage(teacherId, row) {
  try {
    db.prepare('INSERT INTO ai_usage (teacher_id, provider, model, kind, prompt_tokens, output_tokens, ok, error) VALUES (?,?,?,?,?,?,?,?)')
      .run(teacherId ?? null, row.provider, row.model ?? null, row.kind ?? null, row.prompt_tokens ?? null, row.output_tokens ?? null, row.ok ? 1 : 0, row.error ?? null);
  } catch (e) { console.error('[ai] usage log error', e.message); }
}

/** Gemini generateContent — JSON жауап, қайталау логикасымен. */
export async function geminiJSON({ prompt, teacherId, kind, maxRetries = 2 }) {
  if (!process.env.GEMINI_API_KEY) throw new AIError('no key', 503, 'GEMINI_API_KEY бапталмаған.');
  let model;
  try { model = await resolveGeminiModel(); } catch (e) {
    logUsage(teacherId, { provider: 'gemini', kind, ok: false, error: e.message });
    throw e;
  }
  const body = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: { responseMimeType: 'application/json', temperature: 0.6 },
  };
  let lastErr;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const res = await fetchWithTimeout(`${GEMINI_BASE}/models/${encodeURIComponent(model)}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
        body: JSON.stringify(body),
      });
      if (res.status === 429 || res.status >= 500) {
        lastErr = new AIError(`gemini ${res.status}`, 503, res.status === 429 ? 'AI сұраныс лимиті толды. Бір минуттан кейін қайталаңыз.' : undefined);
        await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
        continue;
      }
      if (!res.ok) {
        const txt = await res.text();
        throw new AIError(`gemini ${res.status}: ${txt.slice(0, 300)}`, 502, res.status === 400 || res.status === 403 ? 'Gemini сұрауды қабылдамады. API кілті мен модель атауын тексеріңіз.' : undefined);
      }
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
      const usage = data.usageMetadata || {};
      let parsed;
      try {
        parsed = JSON.parse(text.replace(/^```json\s*|```$/g, ''));
      } catch {
        throw new AIError('invalid json from model', 502, 'AI жауабы дұрыс форматта келмеді. Қайта генерациялап көріңіз.');
      }
      logUsage(teacherId, { provider: 'gemini', model, kind, prompt_tokens: usage.promptTokenCount, output_tokens: usage.candidatesTokenCount, ok: true });
      return { data: parsed, model, usage };
    } catch (e) {
      lastErr = e instanceof AIError ? e : new AIError(e.name === 'AbortError' ? 'timeout' : e.message, 504, e.name === 'AbortError' ? 'AI жауап беру уақыты асып кетті.' : undefined);
      if (e instanceof AIError && e.status === 502 && attempt < maxRetries && /invalid json/.test(e.message)) continue;
      if (e instanceof AIError && e.status !== 503) break;
    }
  }
  logUsage(teacherId, { provider: 'gemini', model, kind, ok: false, error: lastErr?.message });
  throw lastErr;
}

// ---- Промпттар ----
function describeStudent(student, needs, supports) {
  const cats = needs.map((n) => categoryById(n)?.title).filter(Boolean);
  const opts = supports.map(optionLabel);
  return `Оқушы: ${student?.full_name || 'көрсетілмеген'} (${student?.class_name || ''}).
Оқу артықшылықтары: ${student?.preferences || 'көрсетілмеген'}.
Қолдау бағыттары (медициналық диагноз емес): ${cats.join(', ') || 'жоқ'}.
Таңдалған қолдау тәсілдері: ${opts.join('; ') || 'жоқ'}.`;
}

const RULES = `Ережелер:
- Барлық мәтін табиғи, сауатты қазақ тілінде, бастауыш сынып оқушысына түсінікті болсын.
- Түпнұсқа мәтіннің мағынасын, тәрбиелік мақсатын және негізгі оқиғаларын сақта.
- Түпнұсқада жоқ фактілерді, оқиғаларды немесе дәйексөздерді ОЙДАН ҚОСПА.
- Оқушының қажеттіліктерін диагноз ретінде атама, тек педагогикалық тәсіл ретінде қолдан.
- Бірнеше қолдау таңдалса, барлығын біріктір.`;

export function adaptationPrompt({ student, subject, grade, topic, sourceText, needs, supports, formats }) {
  return `Сен — инклюзивті бастауыш білім беру бойынша тәжірибелі әдіскерсің.
Пән: ${subject}. Сынып: ${grade}. Тақырып: ${topic}.
${describeStudent(student, needs, supports)}

Түпнұсқа мәтін (тек осыған сүйен):
"""${sourceText}"""

${RULES}
- Буынға бөлінген нұсқада буындарды дефиспен бөл (мысалы: Ә-ке мен ба-ла).
- Түйін сөздерді adaptedText ішінде **қос жұлдызша** арқылы белгіле, егер түйін сөздерді ерекшелеу таңдалса.
- Сұрақтар оқушы қажеттілігіне сай болсын: иә/жоқ қолдауы болса type="yesno" (options: ["Иә","Жоқ"]), суретпен жауап болса type="picture" және әр нұсқаға pics ішінде бір эмодзи бер, әйтпесе type="choice" немесе "open".
- Қажет форматтар: ${formats.join(', ') || 'барлығы'}.

Тек мына JSON құрылымымен жауап бер:
{"adaptedText": string, "simplified": string, "shortVersion": string, "syllables": string,
 "vocabulary": [{"word": string, "meaning": string}], "visualSuggestions": [string],
 "questions": [{"type": "choice"|"yesno"|"picture"|"open", "q": string, "options": [string], "pics": [string], "answer": string}],
 "assignments": [string], "activities": [string], "teacherGuidance": [string]}`;
}

export function sectionPrompt({ section, current, ...rest }) {
  return `${adaptationPrompt(rest)}

Тек "${section}" бөлімін қайта генерацияла. Қазіргі нұсқа: ${JSON.stringify(current).slice(0, 2000)}.
Жаңа, жақсартылған нұсқаны тек {"${section}": ...} түрінде JSON етіп қайтар.`;
}

export function assignmentPrompt({ student, objective, difficulty, needs, supports, sourceText, topic }) {
  return `Сен — инклюзивті бастауыш сынып мұғалімінің көмекшісісің.
Тақырып: ${topic}. Оқу мақсаты: ${objective}. Күрделілігі: ${difficulty}.
${describeStudent(student, needs, supports)}
Мәтін: """${sourceText}"""
${RULES}
- Бір оқу мақсатына арналған, оқушы қажеттілігіне сай әр түрлі форматтағы 4–6 тапсырма құрастыр.
- Қимыл қолдауы болса сүйреуді талап етпе; иә/жоқ қолдауы болса yesno қолдан; суретпен жауап болса picture/order қолдан.
Тек JSON: {"objective": string, "tasks": [
 {"type":"choice"|"picture","prompt":string,"options":[string],"pics":[string],"answer":string} |
 {"type":"yesno","prompt":string,"answer":"Иә"|"Жоқ"} |
 {"type":"fill","prompt":string,"sentence":"___ бар сөйлем","bank":[string],"answer":string} |
 {"type":"order","prompt":string,"items":[{"id":string,"text":string,"icon":string}]} |
 {"type":"match","prompt":string,"pairs":[{"left":string,"right":string}]} |
 {"type":"open","prompt":string}
]}
order тапсырмасында items дұрыс ретпен берілсін.`;
}

export function recommendationPrompt(stats) {
  return `Сен — инклюзивті білім беру әдіскерісің. Төмендегі НАҚТЫ жазылған деректерге ғана сүйеніп,
мұғалімге келесі сабаққа 2–4 сөйлемнен тұратын ұсыныс жаз. Деректерде жоқ нәрсені ойдан қоспа.
Оқушыны басқалармен салыстырма. Диагноз атама.
Деректер: ${JSON.stringify(stats)}
Тек JSON: {"recommendation": string}`;
}

// ---- Жауапты тексеру ----
const arr = (v) => (Array.isArray(v) ? v : []);
const str = (v) => (typeof v === 'string' ? v : '');

export function validateContent(c) {
  if (!c || typeof c !== 'object') throw new AIError('bad shape', 502, 'AI жауабының құрылымы дұрыс емес.');
  const out = {
    adaptedText: str(c.adaptedText),
    simplified: str(c.simplified),
    shortVersion: str(c.shortVersion),
    syllables: str(c.syllables),
    vocabulary: arr(c.vocabulary).filter((v) => v && v.word).map((v) => ({ word: str(v.word), meaning: str(v.meaning) })),
    visualSuggestions: arr(c.visualSuggestions).map(String),
    questions: arr(c.questions).filter((q) => q && q.q).map((q) => ({
      type: ['choice', 'yesno', 'picture', 'open'].includes(q.type) ? q.type : 'choice',
      q: str(q.q), options: arr(q.options).map(String), pics: arr(q.pics).map(String), answer: str(q.answer),
    })),
    assignments: arr(c.assignments).map(String),
    activities: arr(c.activities).map(String),
    teacherGuidance: arr(c.teacherGuidance).map(String),
  };
  if (!out.adaptedText) throw new AIError('empty adaptedText', 502, 'AI бейімделген мәтінді қайтармады. Қайталап көріңіз.');
  return out;
}

export function validateAssignment(a) {
  const tasks = arr(a?.tasks).filter((t) => t && t.type && t.prompt);
  if (!tasks.length) throw new AIError('no tasks', 502, 'AI тапсырмаларды қайтармады. Қайталап көріңіз.');
  return { objective: str(a.objective), tasks };
}

// ---- Grok (қосымша, тек GROK_IMAGE_MODEL көрсетілсе) ----
export async function grokImage({ prompt, teacherId }) {
  if (!process.env.GROK_API_KEY || !process.env.GROK_IMAGE_MODEL) {
    throw new AIError('grok not configured', 503, 'Сурет генерациясы бапталмаған (GROK_API_KEY және GROK_IMAGE_MODEL қажет).');
  }
  const model = process.env.GROK_IMAGE_MODEL;
  const res = await fetchWithTimeout('https://api.x.ai/v1/images/generations', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.GROK_API_KEY}` },
    body: JSON.stringify({ model, prompt, n: 1 }),
  }, 90000);
  if (!res.ok) {
    logUsage(teacherId, { provider: 'grok', model, kind: 'image', ok: false, error: `HTTP ${res.status}` });
    throw new AIError(`grok ${res.status}`, 502, 'Сурет генерациясы сәтсіз аяқталды.');
  }
  const data = await res.json();
  logUsage(teacherId, { provider: 'grok', model, kind: 'image', ok: true });
  const img = data?.data?.[0];
  return { url: img?.url || null, b64: img?.b64_json || null, model };
}
