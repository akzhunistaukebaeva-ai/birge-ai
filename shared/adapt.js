// Ереже негізіндегі бейімдеу қозғалтқышы (демонстрациялық режим).
// Бұл — AI ЕМЕС. GEMINI_API_KEY жоқ кезде қолданылады және интерфейсте
// «Демо режим: ереже негізіндегі бейімдеу» деп анық белгіленеді.

import { presentationFor } from './needs.js';
import { QUESTIONS, VOCABULARY, EVENTS, STORY_META } from './story.js';

const VOWELS = 'аәеиоөұүыіэюяуАӘЕИОӨҰҮЫІЭЮЯУ';
const isVowel = (ch) => VOWELS.includes(ch);
const isLetter = (ch) => /[а-яёәғқңөұүһіА-ЯЁӘҒҚҢӨҰҮҺІ]/.test(ch);

/** Қазақ сөзін буынға бөледі: әр буында бір дауысты; дауыссыздар тобы бөлінеді. */
export function syllabifyWord(word) {
  const letters = [...word];
  const vIdx = letters.map((c, i) => (isVowel(c) ? i : -1)).filter((i) => i >= 0);
  if (vIdx.length <= 1) return word;
  const cuts = [];
  for (let k = 0; k < vIdx.length - 1; k++) {
    const a = vIdx[k];
    const b = vIdx[k + 1];
    const cons = b - a - 1;
    if (cons <= 1) cuts.push(a + 1);
    else cuts.push(a + 2);
  }
  let out = '';
  letters.forEach((c, i) => {
    if (cuts.includes(i)) out += '-';
    out += c;
  });
  return out;
}

export function syllabify(text = '') {
  return text.replace(/[а-яёәғқңөұүһіА-ЯЁӘҒҚҢӨҰҮҺІ]+/g, (w) => syllabifyWord(w));
}

export function sentences(text = '') {
  return text.split(/(?<=[.!?»])\s+(?=[«А-ЯЁӘҒҚҢӨҰҮҺІ])/).map((s) => s.trim()).filter(Boolean);
}

/** Ұзын сөйлемдерді үтір мен жалғаулықтар бойынша қысқартады. */
export function simplifyText(text = '', maxWords = 9) {
  const out = [];
  for (const s of sentences(text)) {
    const words = s.split(/\s+/);
    if (words.length <= maxWords) {
      out.push(s);
      continue;
    }
    const raw = s
      .split(/,\s*(?!—)|\s+(?=бірақ|және|сонда|себебі)/)
      .map((p) => p.trim().replace(/[.!?]+$/, ''))
      .filter(Boolean);
    const parts = [];
    for (const r of raw) {
      if (parts.length && (r.split(/\s+/).length < 3 || parts[parts.length - 1].split(/\s+/).length < 3)) parts[parts.length - 1] += ', ' + r;
      else parts.push(r);
    }
    parts.forEach((p) => out.push(p.charAt(0).toUpperCase() + p.slice(1) + '.'));
  }
  return out.join(' ');
}

export function highlightKeywords(text = '', keywords = []) {
  let t = text;
  for (const k of keywords) {
    const re = new RegExp(`(^|[^а-яәғқңөұүһі])(${k}[а-яәғқңөұүһі]*)`, 'gi');
    t = t.replace(re, (_, pre, w) => `${pre}**${w}**`);
  }
  return t;
}

function shortVersion(text) {
  const s = sentences(text);
  if (s.length <= 3) return text;
  const step = Math.ceil(s.length / 3);
  return s.filter((_, i) => i % step === 0).join(' ');
}

/** Демо материалы: оқушы қажеттіліктеріне сай әр түрлі нәтиже береді. */
export function buildDemoMaterial({ student, topic, sourceText, supports = [], needs = [], formats = [] }) {
  const p = presentationFor(supports, needs);
  const isStory = /әке мен бала/i.test(topic || '') || !sourceText;
  const base = (sourceText || '').trim() || `${topic} тақырыбы бойынша мәтін енгізілмеген.`;
  const keywords = isStory ? VOCABULARY.map((v) => v.word) : [];
  const name = student?.full_name?.split(' ')[0] || 'оқушы';

  let adapted = base;
  if (p.simpleText) adapted = simplifyText(adapted, 8);
  if (p.shortScenes) adapted = sentences(adapted).join('\n\n');
  if (p.keywords) adapted = highlightKeywords(adapted, keywords);

  const qs = isStory ? QUESTIONS : [];
  let questions = qs.map((q) => {
    if (p.yesNo) return { type: 'yesno', q: q.yesNo.q, answer: q.yesNo.answer ? 'Иә' : 'Жоқ', options: ['Иә', 'Жоқ'] };
    if (p.pictures) return { type: 'picture', q: q.q, options: q.options, pics: q.pics, answer: q.answer };
    return { type: 'choice', q: q.q, options: q.options, answer: q.answer };
  });
  if (p.oneAtATime || p.shortScenes) questions = questions.slice(0, 4);
  if (!isStory) questions = [{ type: 'open', q: `${topic} тақырыбынан не есіңде қалды?` }];

  const visual = [];
  if (p.pictures || p.bigPictures) visual.push('Әр оқиғаға бір ірі сурет қойыңыз (таға, ұста, шие).');
  if (p.visualExplanations) visual.push('Оқиғалар желісін бейнелейтін көрнекі сызба қолданыңыз.');
  if (p.highContrast) visual.push('Ақ фонда қою көк/қара мәтін, жоғары контрастты карточкалар.');
  if (p.stepByStep) visual.push('Әр қадамды нөмірленген карточкамен көрсетіңіз.');
  if (!visual.length) visual.push('Оқиғалар ретін суреттер тізбегімен көрсету.');

  const assignments = [];
  if (p.pictures) assignments.push('Суреттерді оқиға ретімен қой.');
  if (p.wordBank) assignments.push('Сөйлемді дайын сөздермен толықтыр: Әкесі ___ ұстаға сатты. (таға, шие, доп)');
  if (p.yesNo) assignments.push('Иә немесе Жоқ картасын көтеріп жауап бер.');
  assignments.push('Кейіпкер мен оның әрекетін сәйкестендір.');
  if (!p.yesNo && !p.pictures) assignments.push('Әкенің берген сабағын бір сөйлеммен жаз.');

  const activities = [];
  if (p.oneAtATime) activities.push('«Сиқырлы сандық» — бір уақытта бір сұрақ.');
  if (p.pictures) activities.push('«Суреттер сөйлейді» — суретті таңдау арқылы жауап.');
  if (p.noDrag) activities.push('«Уақыт саяхаты» — батырмалармен реттеу, сүйреусіз.');
  activities.push('«Сәйкестендіру әлемі» — кейіпкер мен әрекет.');

  const guidance = [
    `${name} үшін таңдалған бейімдеулер: ${supports.length ? supports.length + ' қолдау түрі' : 'жалпы деңгей'}.`,
    `Сабақ мақсаты: ${STORY_META.objective}`,
  ];
  if (p.breaks) guidance.push('Әр 7–10 минут сайын 1 минуттық үзіліс жасаңыз.');
  if (p.audio) guidance.push('Мәтінді дауыстап оқу батырмасын қолданыңыз.');
  if (p.emotionCards) guidance.push('Сабақ басында және соңында эмоция карталарын ұсыныңыз.');
  if (p.schedulePreview) guidance.push('Сабақ кезеңдерін алдын ала тақтада көрсетіңіз.');
  guidance.push('Әңгіменің негізгі мағынасын сақтаңыз: ерінбеу, ұсақ нәрсені елемеу.');

  const content = {
    adaptedText: adapted,
    simplified: simplifyText(base, 7),
    shortVersion: shortVersion(base),
    syllables: syllabify(p.simpleText ? simplifyText(base, 8) : base),
    vocabulary: isStory ? VOCABULARY : [],
    visualSuggestions: visual,
    questions,
    assignments,
    activities,
    teacherGuidance: guidance,
  };
  return filterFormats(content, formats);
}

const FORMAT_KEYS = {
  adapted: 'adaptedText',
  simplified: 'simplified',
  short: 'shortVersion',
  syllables: 'syllables',
  vocabulary: 'vocabulary',
  visual: 'visualSuggestions',
  questions: 'questions',
  assignments: 'assignments',
  activities: 'activities',
  guidance: 'teacherGuidance',
};

export function filterFormats(content, formats) {
  if (!formats || !formats.length) return content;
  const keep = new Set(formats.map((f) => FORMAT_KEYS[f]).filter(Boolean));
  keep.add('adaptedText');
  return Object.fromEntries(Object.entries(content).filter(([k]) => keep.has(k)));
}

/** Өзіндік жұмыс: бір мақсат — әр түрлі формат. */
export function buildDemoAssignment({ objective, difficulty = 'орташа', supports = [], needs = [] }) {
  const p = presentationFor(supports, needs);
  const n = difficulty === 'жеңіл' ? 3 : difficulty === 'күрделі' ? 6 : 4;
  const tasks = [];
  if (p.pictures || p.noDrag || p.stepByStep) {
    tasks.push({ type: 'order', prompt: 'Оқиғаларды дұрыс ретпен қой', items: EVENTS.slice(0, Math.min(n + 1, 7)).map((e) => ({ id: e.id, text: e.text, icon: e.icon })) });
  }
  if (p.wordBank || p.simpleText) {
    tasks.push({ type: 'fill', prompt: 'Сөйлемді дайын сөзбен толықтыр', sentence: 'Әкесі тағаны ___ сатты.', bank: ['ұстаға', 'балаға', 'досына'], answer: 'ұстаға' });
  }
  if (p.yesNo) {
    QUESTIONS.slice(0, n).forEach((q) => tasks.push({ type: 'yesno', prompt: q.yesNo.q, answer: q.yesNo.answer ? 'Иә' : 'Жоқ' }));
  } else {
    QUESTIONS.slice(0, n).forEach((q) =>
      tasks.push({ type: p.pictures ? 'picture' : 'choice', prompt: q.q, options: q.options, pics: q.pics, answer: q.answer }),
    );
  }
  tasks.push({ type: 'match', prompt: 'Кейіпкер мен әрекетін сәйкестендір', pairs: [
    { left: 'Әке', right: 'Тағаны жерден алды' },
    { left: 'Бала', right: 'Шиені көп рет теріп алды' },
    { left: 'Ұста', right: 'Тағаны сатып алды' },
  ] });
  if (!p.yesNo && !p.pictures && difficulty !== 'жеңіл') {
    tasks.push({ type: 'open', prompt: 'Әкесі баласына қандай сабақ берді? Өз сөзіңмен жаз.' });
  }
  return { objective: objective || STORY_META.objective, tasks: p.oneAtATime ? tasks.slice(0, Math.max(3, n)) : tasks };
}

/** Нақты жазылған деректерге негізделген ереже бойынша ұсыныс. */
export function buildRuleRecommendation(stats) {
  const { student, totals, byType, needs = [] } = stats;
  const name = student?.full_name?.split(' ')[0] || 'Оқушы';
  if (!totals || totals.activities === 0) {
    return `${name} бойынша әлі нәтиже жазылмаған. Ұсыныс беру үшін кемінде бір ойын немесе өзіндік жұмыс орындалуы керек.`;
  }
  const pct = totals.total ? Math.round((totals.correct / totals.total) * 100) : 0;
  const parts = [`${name} ${totals.activities} әрекет орындап, жауаптардың ${pct}%-ын дұрыс берді.`];
  const best = Object.entries(byType || {}).sort((a, b) => b[1].pct - a[1].pct)[0];
  const worst = Object.entries(byType || {}).sort((a, b) => a[1].pct - b[1].pct)[0];
  if (best) parts.push(`Ең жақсы нәтиже: «${best[0]}» (${best[1].pct}%).`);
  if (worst && worst[0] !== best?.[0] && worst[1].pct < 70) parts.push(`Қосымша қолдау қажет: «${worst[0]}» (${worst[1].pct}%).`);
  if (pct >= 80) parts.push('Келесі сабақта тапсырма күрделілігін біртіндеп арттыруға болады.');
  else if (pct >= 50) parts.push('Келесі сабақта қысқа мәтін мен көрнекі сәйкестендіру тапсырмаларын қолдану ұсынылады.');
  else parts.push('Келесі сабақта материалды қысқа бөліктерге бөліп, қайталау мен суретпен жауап беруді күшейту ұсынылады.');
  if (needs.includes('focus')) parts.push('Бір уақытта бір тапсырма беру тәсілін сақтаңыз.');
  return parts.join(' ');
}
