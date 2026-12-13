// YouTube oEmbed арқылы видеоның қолжетімділігін тексеру (API кілті қажет емес).
// 200 — бар және ендіруге болады; 401/403 — ендіруге тыйым салынған немесе жабық; 404 — жоқ/жеке.
// Желі қатесі болса — «тексерілмеді» деп адал хабарланады.
const cache = new Map();

export async function checkYouTube(id) {
  const hit = cache.get(id);
  if (hit && Date.now() - hit.at < 10 * 60e3) return hit.data;
  let data;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 6000);
  try {
    const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`, { signal: ctrl.signal });
    if (r.ok) {
      const j = await r.json();
      data = { status: 'ok', title: String(j.title || ''), author: String(j.author_name || ''), message: 'Видео қолжетімді және платформада ойнатуға болады.' };
    } else if (r.status === 401 || r.status === 403) {
      data = { status: 'embed_disabled', message: 'Видео авторы оны басқа сайттарда ойнатуға тыйым салған немесе видео жабық. Оны тек YouTube-та ашуға болады.' };
    } else if (r.status === 404 || r.status === 400) {
      data = { status: 'unavailable', message: 'Видео табылмады: ол жойылған, жеке (private) немесе сілтеме қате.' };
    } else {
      data = { status: 'unverified', message: `YouTube тексеру жауабы: ${r.status}. Видеоны ойнатып көріп тексеріңіз.` };
    }
  } catch {
    data = { status: 'unverified', message: 'YouTube-пен байланыс болмады, сондықтан видео тексерілмеді. Сақтауға болады, ойнатқыш қолжетімділікті өзі көрсетеді.' };
  } finally { clearTimeout(t); }
  cache.set(id, { at: Date.now(), data });
  return data;
}
