// Оқушының жеке оқу қажеттіліктері. Бұл — медициналық диагноз ЕМЕС,
// тек педагогикалық қолдау түрлерінің жиынтығы.

export const NEED_CATEGORIES = [
  {
    id: 'focus',
    title: 'Зейінді шоғырландыру',
    short: 'Зейін',
    color: '#2F5BEA',
    icon: 'Target',
    desc: 'Қысқа бөліктер, бір тапсырма, қадамдық жол',
    options: [
      { id: 'focus_short_blocks', label: 'Қысқа мазмұн блоктары' },
      { id: 'focus_one_task', label: 'Бір уақытта бір тапсырма' },
      { id: 'focus_steps', label: 'Қадамдық нұсқаулық' },
      { id: 'focus_breaks', label: 'Қысқа үзілістер' },
      { id: 'focus_progress', label: 'Көрнекі прогресс көрсеткіші' },
    ],
  },
  {
    id: 'visual',
    title: 'Көру арқылы қабылдауды қолдау',
    short: 'Көру',
    color: '#8B7CF6',
    icon: 'Eye',
    desc: 'Ірі қаріп, контраст, дауыстап оқу',
    options: [
      { id: 'visual_font', label: 'Үлкейтілген қаріп' },
      { id: 'visual_contrast', label: 'Жоғары контраст' },
      { id: 'visual_big_pictures', label: 'Ірі суреттер' },
      { id: 'visual_audio', label: 'Дауыстап оқу' },
      { id: 'visual_structure', label: 'Анық бет құрылымы' },
    ],
  },
  {
    id: 'hearing',
    title: 'Есту арқылы қабылдауды қолдау',
    short: 'Есту',
    color: '#0EA5B7',
    icon: 'Ear',
    desc: 'Субтитр, жазбаша және көрнекі нұсқау',
    options: [
      { id: 'hearing_subtitles', label: 'Толық субтитрлер' },
      { id: 'hearing_written', label: 'Жазбаша нұсқаулық' },
      { id: 'hearing_visual_expl', label: 'Көрнекі түсіндірме' },
      { id: 'hearing_silent', label: 'Дыбыссыз балама әрекеттер' },
    ],
  },
  {
    id: 'reading',
    title: 'Оқу және жазуды қолдау',
    short: 'Оқу-жазу',
    color: '#12A57C',
    icon: 'BookOpen',
    desc: 'Буын, түйін сөз, сурет арқылы жауап',
    options: [
      { id: 'reading_syllables', label: 'Буынға бөлінген мәтін' },
      { id: 'reading_keywords', label: 'Түйін сөздерді ерекшелеу' },
      { id: 'reading_simple', label: 'Жеңілдетілген сөйлемдер' },
      { id: 'reading_wordbank', label: 'Сөздік қор (дайын сөздер)' },
      { id: 'reading_audio', label: 'Аудио қолдау' },
      { id: 'reading_pictures', label: 'Суретпен жауап беру' },
    ],
  },
  {
    id: 'speech',
    title: 'Сөйлеу және коммуникация',
    short: 'Коммуникация',
    color: '#E0548B',
    icon: 'MessageCircle',
    desc: 'Иә/жоқ, карталар, дайын жауаптар',
    options: [
      { id: 'speech_yesno', label: 'Иә/жоқ жауаптары' },
      { id: 'speech_pictures', label: 'Суретті таңдау' },
      { id: 'speech_ready', label: 'Дайын жауаптар' },
      { id: 'speech_cards', label: 'Көрнекі коммуникация карталары' },
      { id: 'speech_alt', label: 'Жауап берудің балама тәсілдері' },
    ],
  },
  {
    id: 'processing',
    title: 'Ақпаратты түсіну',
    short: 'Түсіну',
    color: '#F08A24',
    icon: 'Lightbulb',
    desc: 'Қарапайым түсіндірме, қайталау, рет',
    options: [
      { id: 'proc_simple', label: 'Жеңілдетілген түсіндірме' },
      { id: 'proc_short', label: 'Қысқа мәтін бөліктері' },
      { id: 'proc_repeat', label: 'Қайталау' },
      { id: 'proc_story', label: 'Көрнекі әңгімелеу' },
      { id: 'proc_sequence', label: 'Реттік нұсқаулар' },
    ],
  },
  {
    id: 'motor',
    title: 'Қимыл-қозғалысты қолдау',
    short: 'Қимыл',
    color: '#C99218',
    icon: 'Hand',
    desc: 'Үлкен батырма, сүйреусіз басқару',
    options: [
      { id: 'motor_big_buttons', label: 'Үлкен батырмалар' },
      { id: 'motor_keyboard', label: 'Пернетақтамен басқару' },
      { id: 'motor_no_drag', label: 'Міндетті сүйреп апарусыз' },
      { id: 'motor_alt_select', label: 'Жауапты балама таңдау' },
      { id: 'motor_print', label: 'Басып шығаруға арналған материал' },
    ],
  },
  {
    id: 'social',
    title: 'Әлеуметтік-эмоциялық қолдау',
    short: 'Эмоция',
    color: '#5BAE45',
    icon: 'Heart',
    desc: 'Эмоция карталары, болжамды құрылым',
    options: [
      { id: 'social_schedule', label: 'Сабақ кестесін алдын ала көрсету' },
      { id: 'social_emotions', label: 'Эмоция карталары' },
      { id: 'social_predictable', label: 'Болжамды сабақ құрылымы' },
      { id: 'social_choice', label: 'Таңдау мүмкіндігі бар әрекеттер' },
      { id: 'social_positive', label: 'Оң мадақтау' },
    ],
  },
];

export const ALL_OPTIONS = NEED_CATEGORIES.flatMap((c) => c.options.map((o) => ({ ...o, category: c.id })));
export const optionLabel = (id) => ALL_OPTIONS.find((o) => o.id === id)?.label || id;
export const categoryById = (id) => NEED_CATEGORIES.find((c) => c.id === id);

export const MATERIAL_FORMATS = [
  { id: 'adapted', label: 'Бейімделген мәтін' },
  { id: 'simplified', label: 'Жеңілдетілген түсіндірме' },
  { id: 'short', label: 'Қысқа нұсқа' },
  { id: 'syllables', label: 'Буынға бөлінген нұсқа' },
  { id: 'vocabulary', label: 'Маңызды сөздер' },
  { id: 'visual', label: 'Көрнекі оқу ұсыныстары' },
  { id: 'questions', label: 'Түсінуге арналған сұрақтар' },
  { id: 'assignments', label: 'Өзіндік тапсырмалар' },
  { id: 'activities', label: 'Интерактивті әрекеттер' },
  { id: 'guidance', label: 'Мұғалімге нұсқау' },
];

/**
 * Таңдалған қолдау түрлерінен ұсыну (presentation) параметрлерін есептейді.
 * Бұл детерминистік ереже — AI емес. Әңгіме, ойындар және материалдар
 * осы параметрлер бойынша бірден өзгереді.
 */
export function presentationFor(supports = [], needs = []) {
  const has = (id) => supports.includes(id);
  const cat = (id) => needs.includes(id);
  const p = {
    fontScale: 1,
    highContrast: false,
    oneAtATime: false,
    stepByStep: false,
    breaks: false,
    progress: true,
    syllables: false,
    keywords: false,
    simpleText: false,
    shortScenes: false,
    wordBank: false,
    audio: false,
    subtitles: true,
    silent: false,
    pictures: false,
    bigPictures: false,
    yesNo: false,
    readyAnswers: false,
    largeButtons: false,
    noDrag: false,
    keyboard: true,
    emotionCards: false,
    schedulePreview: false,
    positive: true,
    repeat: false,
    visualExplanations: false,
  };
  if (has('focus_short_blocks') || has('proc_short')) p.shortScenes = true;
  if (has('focus_one_task')) p.oneAtATime = true;
  if (has('focus_steps') || has('proc_sequence')) p.stepByStep = true;
  if (has('focus_breaks')) p.breaks = true;
  if (has('visual_font')) p.fontScale = 1.35;
  if (has('visual_contrast')) p.highContrast = true;
  if (has('visual_big_pictures')) p.bigPictures = true;
  if (has('visual_audio') || has('reading_audio')) p.audio = true;
  if (has('hearing_subtitles') || has('hearing_written')) p.subtitles = true;
  if (has('hearing_silent')) p.silent = true;
  if (has('hearing_visual_expl') || has('proc_story')) p.visualExplanations = true;
  if (has('reading_syllables')) p.syllables = true;
  if (has('reading_keywords')) p.keywords = true;
  if (has('reading_simple') || has('proc_simple')) p.simpleText = true;
  if (has('reading_wordbank')) p.wordBank = true;
  if (has('reading_pictures') || has('speech_pictures')) p.pictures = true;
  if (has('speech_yesno')) p.yesNo = true;
  if (has('speech_ready') || has('speech_cards') || has('speech_alt')) p.readyAnswers = true;
  if (has('motor_big_buttons')) p.largeButtons = true;
  if (has('motor_no_drag') || has('motor_alt_select') || cat('motor')) p.noDrag = true;
  if (has('social_emotions')) p.emotionCards = true;
  if (has('social_schedule') || has('social_predictable')) p.schedulePreview = true;
  if (has('proc_repeat')) p.repeat = true;
  if (cat('focus') && !supports.some((s) => s.startsWith('focus_'))) p.oneAtATime = true;
  if (cat('visual') && !supports.some((s) => s.startsWith('visual_'))) { p.fontScale = 1.25; p.highContrast = true; p.audio = true; }
  if (cat('reading') && !supports.some((s) => s.startsWith('reading_'))) { p.syllables = true; p.keywords = true; }
  if (cat('speech') && !supports.some((s) => s.startsWith('speech_'))) { p.yesNo = true; p.pictures = true; }
  if (p.bigPictures) p.pictures = true;
  if (p.largeButtons && p.fontScale < 1.15) p.fontScale = 1.15;
  return p;
}

/** Бейімдеудің қысқа сипаттамасы — мұғалімге не өзгергенін көрсету үшін. */
export function describePresentation(p) {
  const out = [];
  if (p.fontScale > 1) out.push('Ірі қаріп');
  if (p.highContrast) out.push('Жоғары контраст');
  if (p.oneAtATime) out.push('Бір уақытта бір сұрақ');
  if (p.stepByStep) out.push('Қадамдық нұсқаулар');
  if (p.shortScenes) out.push('Қысқа бөліктер');
  if (p.syllables) out.push('Буынға бөлу');
  if (p.keywords) out.push('Түйін сөздер ерекшеленген');
  if (p.simpleText) out.push('Жеңілдетілген сөйлемдер');
  if (p.wordBank) out.push('Сөздік қор');
  if (p.audio) out.push('Дауыстап оқу');
  if (p.silent) out.push('Дыбыссыз режим');
  if (p.pictures) out.push('Суретпен жауап');
  if (p.yesNo) out.push('Иә/жоқ жауаптары');
  if (p.readyAnswers) out.push('Дайын жауап карталары');
  if (p.largeButtons) out.push('Үлкен батырмалар');
  if (p.noDrag) out.push('Сүйреусіз басқару');
  if (p.emotionCards) out.push('Эмоция карталары');
  if (p.schedulePreview) out.push('Сабақ жоспары алдын ала');
  if (p.breaks) out.push('Қысқа үзілістер');
  if (p.repeat) out.push('Қайталау');
  if (p.visualExplanations) out.push('Көрнекі түсіндірмелер');
  return out;
}
