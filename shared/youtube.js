// YouTube сілтемесін тексеру және видео ID-ін алу (сервер мен клиентке ортақ).
// Тек мұғалім енгізген сілтемелер қолданылады — платформа ешқандай сілтемені ойдан қоспайды.

const ID_RE = /^[A-Za-z0-9_-]{11}$/;
const HOSTS = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtu.be', 'www.youtube-nocookie.com', 'youtube-nocookie.com'];

/** @returns {{ ok: true, id: string, start: number } | { ok: false, error: string }} */
export function parseYouTube(input) {
  const raw = String(input || '').trim();
  if (!raw) return { ok: false, error: 'YouTube сілтемесін енгізіңіз' };
  let url;
  try { url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`); } catch { return { ok: false, error: 'Сілтеме форматы дұрыс емес' }; }
  const host = url.hostname.toLowerCase();
  if (!HOSTS.includes(host)) return { ok: false, error: 'Бұл YouTube сілтемесі емес (youtube.com немесе youtu.be болуы керек)' };
  let id = null;
  if (host === 'youtu.be') id = url.pathname.split('/')[1];
  else if (url.pathname === '/watch') id = url.searchParams.get('v');
  else {
    const m = url.pathname.match(/^\/(embed|shorts|live|v)\/([^/?#]+)/);
    if (m) id = m[2];
  }
  if (!id) {
    if (/^\/(playlist|channel|c|@|user)/.test(url.pathname) || url.searchParams.get('list')) return { ok: false, error: 'Бұл — арна немесе ойнату тізімі. Нақты бір видеоның сілтемесін енгізіңіз' };
    return { ok: false, error: 'Сілтемеден видео ID табылмады' };
  }
  if (!ID_RE.test(id)) return { ok: false, error: 'Видео ID дұрыс емес (11 таңба болуы керек)' };
  const t = url.searchParams.get('t') || url.searchParams.get('start') || '';
  return { ok: true, id, start: parseTime(t) };
}

/** «1m30s», «90», «1:30» → секунд */
export function parseTime(t) {
  const s = String(t || '').trim();
  if (!s) return 0;
  if (/^\d+$/.test(s)) return Number(s);
  if (/^\d{1,2}(:\d{1,2}){1,2}$/.test(s)) return s.split(':').reduce((a, x) => a * 60 + Number(x), 0);
  const m = s.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
  return m ? (Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0)) : 0;
}

export const fmtTime = (sec) => {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}` : `${m}:${String(r).padStart(2, '0')}`;
};

export const thumbUrl = (id, q = 'hqdefault') => `https://i.ytimg.com/vi/${id}/${q}.jpg`;
export const watchUrl = (id) => `https://www.youtube.com/watch?v=${id}`;

export const VIDEO_STAGES = [
  { id: 'video', label: 'Бейнесабақ кезеңі' },
  { id: 'intro', label: 'Сабақ басы (AI мұғалім)' },
  { id: 'adapt', label: 'Бейімделген мәтіннен кейін' },
  { id: 'story', label: 'Анимациялық әңгіме кезеңі' },
  { id: 'games', label: 'Жаттығулар алдында' },
  { id: 'work', label: 'Өзіндік жұмыс кезеңі' },
];

/** Видео баптауларының әдепкі мәндері */
export const DEFAULT_VIDEO_SETTINGS = {
  subtitles: true, // YouTube субтитрін қосуды сұрау
  subtitlesVerified: false, // мұғалім видеода субтитр бар екенін өзі тексерді
  showText: false,
  textExplanation: '',
  shortDescription: '',
  showPreview: true,
  questions: [], // [{ q, options?: string[], answer?: string, at?: number }]
  start: 0,
  end: 0, // 0 — соңына дейін
  segments: [], // үзіліс нүктелері (секунд) — зейін қолдауы үшін
};
