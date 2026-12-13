import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Play, Pause, Maximize, ExternalLink, Captions, CaptionsOff, AlertTriangle, Scissors, Coffee, RotateCcw, FileText, Check } from 'lucide-react';
import { Video, VideoQuestion } from '../lib/api';
import { thumbUrl, watchUrl, fmtTime } from '@shared/youtube.js';
import { sound } from '../lib/sound';
import { Button, Badge, Notice } from './ui';

// ---- YouTube IFrame Player API жүктеушісі (бір рет) ----
let apiPromise: Promise<any> | null = null;
function loadYT(): Promise<any> {
  if ((window as any).YT?.Player) return Promise.resolve((window as any).YT);
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve, reject) => {
    const prev = (window as any).onYouTubeIframeAPIReady;
    (window as any).onYouTubeIframeAPIReady = () => { prev?.(); resolve((window as any).YT); };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.async = true;
    s.onerror = () => { apiPromise = null; reject(new Error('YouTube API жүктелмеді')); };
    document.head.appendChild(s);
    setTimeout(() => reject(new Error('timeout')), 8000);
  });
  return apiPromise;
}

const ERRORS: Record<number, { status: string; text: string }> = {
  2: { status: 'unavailable', text: 'Видео сілтемесі дұрыс емес.' },
  5: { status: 'unavailable', text: 'Бұл видеоны браузер ойната алмады.' },
  100: { status: 'unavailable', text: 'Видео табылмады: ол жойылған немесе жеке (private).' },
  101: { status: 'embed_disabled', text: 'Видео авторы оны басқа сайттарда ойнатуға рұқсат бермеген.' },
  150: { status: 'embed_disabled', text: 'Видео авторы оны басқа сайттарда ойнатуға рұқсат бермеген.' },
  153: { status: 'embed_disabled', text: 'YouTube бұл ортада ойнатқышты іске қоспады.' },
};

/** Видео қорытындысы: превью → (басқанда) ойнатқыш. Автоматты ойнату жоқ. */
export function YouTubePlayer({ video, hearing, attention, onStatus, autoOpen }: { video: Video; hearing?: boolean; attention?: boolean; onStatus?: (s: string) => void; autoOpen?: boolean }) {
  const st = video.settings || ({} as any);
  const [open, setOpen] = useState(Boolean(autoOpen) || !st.showPreview);
  const userOpened = useRef(false);
  const [fallback, setFallback] = useState(false);
  const [error, setError] = useState<{ status: string; text: string } | null>(video.status === 'embed_disabled' || video.status === 'unavailable' ? { status: video.status, text: video.status === 'embed_disabled' ? ERRORS[150].text : ERRORS[100].text } : null);
  const [playing, setPlaying] = useState(false);
  const [cc, setCc] = useState(Boolean(st.subtitles || hearing));
  const [pause, setPause] = useState<{ at: number; qs: VideoQuestion[] } | null>(null);
  const [ended, setEnded] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const player = useRef<any>(null);
  const passed = useRef<Set<number>>(new Set());
  const segments: number[] = useMemo(() => (st.segments || []).filter((x: number) => x > (st.start || 0)), [st.segments, st.start]);
  const qAt = (t: number) => (st.questions || []).filter((q: VideoQuestion) => q.at === t);
  const finalQs = (st.questions || []).filter((q: VideoQuestion) => q.at === null || q.at === undefined || !segments.includes(q.at));

  // Ойнатқышты құру
  useEffect(() => {
    if (!open || error || fallback) return;
    let timer: number | undefined;
    let cancelled = false;
    loadYT().then((YT) => {
      if (cancelled || !host.current) return;
      player.current = new YT.Player(host.current, {
        host: 'https://www.youtube-nocookie.com',
        videoId: video.video_id,
        width: '100%', height: '100%',
        playerVars: {
          start: st.start || undefined, end: st.end || undefined, rel: 0, playsinline: 1, fs: 1, modestbranding: 1,
          cc_load_policy: cc ? 1 : 0, cc_lang_pref: 'kk', hl: 'kk', origin: window.location.origin, autoplay: userOpened.current ? 1 : 0,
        },
        events: {
          onReady: () => onStatus?.('ok'),
          onError: (e: any) => { const er = ERRORS[e.data] || { status: 'unavailable', text: 'Видеоны ойнату мүмкін болмады.' }; setError(er); onStatus?.(er.status); },
          onStateChange: (e: any) => {
            setPlaying(e.data === 1);
            if (e.data === 0) { setEnded(true); }
          },
        },
      });
      timer = window.setInterval(() => {
        const p = player.current;
        if (!p?.getCurrentTime || p.getPlayerState?.() !== 1) return;
        const t = p.getCurrentTime();
        const hit = segments.find((s) => t >= s && !passed.current.has(s));
        if (hit !== undefined) { passed.current.add(hit); p.pauseVideo(); setPause({ at: hit, qs: qAt(hit) }); sound('notify'); }
      }, 300);
    }).catch(() => !cancelled && setFallback(true));
    return () => { cancelled = true; clearInterval(timer); try { player.current?.destroy?.(); } catch { /* */ } player.current = null; };
  }, [open, error, fallback, cc]); // eslint-disable-line

  const toggle = () => { const p = player.current; if (!p) return; playing ? p.pauseVideo() : p.playVideo(); };
  const full = () => { const el = box.current; if (!el) return; document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen?.().catch(() => {}); };
  const resume = () => { setPause(null); player.current?.playVideo?.(); };
  const restart = () => { passed.current.clear(); setEnded(false); player.current?.seekTo?.(st.start || 0, true); player.current?.playVideo?.(); };
  const embedSrc = `https://www.youtube-nocookie.com/embed/${video.video_id}?rel=0&playsinline=1&cc_load_policy=${cc ? 1 : 0}&cc_lang_pref=kk&hl=kk${st.start ? `&start=${st.start}` : ''}${st.end ? `&end=${st.end}` : ''}`;
  const hasRange = st.start || st.end;

  return (
    <div className="space-y-4">
      <div ref={box} className="relative overflow-hidden rounded-2xl bg-navy-950 shadow-lift">
        <div className="relative aspect-video">
          {error ? (
            <div className="absolute inset-0 grid place-items-center p-6 text-center bg-night text-white">
              <div className="max-w-md">
                <span className="mx-auto grid place-items-center w-12 h-12 rounded-2xl bg-white/10 mb-3"><AlertTriangle className="text-gold" /></span>
                <p className="font-semibold">{error.status === 'embed_disabled' ? 'Платформада ойнату мүмкін емес' : 'Видео қолжетімсіз'}</p>
                <p className="text-sm text-white/70 mt-1">{error.text}</p>
                {error.status === 'embed_disabled' && <a href={watchUrl(video.video_id)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 mt-4 h-9 px-3 rounded-xl bg-white text-ink text-sm font-semibold">YouTube-та ашу <ExternalLink size={14} /></a>}
              </div>
            </div>
          ) : !open ? (
            <button onClick={() => { userOpened.current = true; setOpen(true); }} className="group absolute inset-0 w-full" aria-label={`«${video.title}» видеосын ойнату`}>
              <img src={thumbUrl(video.video_id)} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" onError={(e) => ((e.target as HTMLImageElement).style.display = 'none')} />
              <div className="absolute inset-0 bg-gradient-to-t from-navy-950/80 via-navy-950/10 to-transparent" />
              <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 grid place-items-center w-16 h-16 rounded-full bg-white/95 text-brand shadow-lift transition group-hover:scale-110"><Play size={28} className="ml-1 fill-brand" /></span>
              <span className="absolute bottom-3 left-4 right-4 text-left text-white font-semibold text-sm md:text-base drop-shadow">{video.title}</span>
            </button>
          ) : fallback ? (
            <iframe className="absolute inset-0 w-full h-full" src={embedSrc} title={video.title} allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
          ) : (
            <div className="absolute inset-0 [&>iframe]:w-full [&>iframe]:h-full"><div ref={host} /></div>
          )}

          <AnimatePresence>
            {pause && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-navy-950/85 backdrop-blur-sm grid place-items-center p-4 overflow-y-auto">
                <div className="w-full max-w-lg bg-white rounded-2xl p-5 text-ink">
                  <div className="flex items-center gap-2 text-sm font-semibold text-brand"><Coffee size={16} /> Қысқа үзіліс · {fmtTime(pause.at)}</div>
                  {pause.qs.length ? <div className="mt-3"><VideoQuestions questions={pause.qs} /></div> : <p className="mt-2 text-ink-2">Көргеніңді еске түсір. Дайын болсаң, жалғастыр.</p>}
                  <div className="flex justify-end mt-4"><Button onClick={resume} icon={<Play size={15} />}>Жалғастыру</Button></div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        {open && !error && (
          <div className="flex flex-wrap items-center gap-2 px-3 py-2.5 bg-navy-900 text-white">
            {!fallback && <button onClick={toggle} className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-white/10 hover:bg-white/20 text-sm font-semibold">{playing ? <><Pause size={15} /> Кідірту</> : <><Play size={15} /> Ойнату</>}</button>}
            {!fallback && ended && <button onClick={restart} className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-white/10 hover:bg-white/20 text-sm"><RotateCcw size={15} /> Қайта</button>}
            <button onClick={() => setCc((x) => !x)} aria-pressed={cc} className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-sm ${cc ? 'bg-white text-ink font-semibold' : 'bg-white/10 hover:bg-white/20'}`}>{cc ? <Captions size={15} /> : <CaptionsOff size={15} />} Субтитр</button>
            {segments.length > 0 && <span className="inline-flex items-center gap-1 text-xs text-white/70"><Scissors size={13} /> {segments.length} үзіліс</span>}
            {hasRange ? <span className="text-xs text-white/70">{fmtTime(st.start || 0)}–{st.end ? fmtTime(st.end) : 'соңы'}</span> : null}
            <span className="flex-1" />
            <a href={watchUrl(video.video_id)} target="_blank" rel="noreferrer" className="hidden sm:inline-flex items-center gap-1 text-xs text-white/60 hover:text-white">YouTube <ExternalLink size={12} /></a>
            <button onClick={full} aria-label="Толық экран" className="grid place-items-center w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20"><Maximize size={16} /></button>
          </div>
        )}
      </div>

      {open && fallback && segments.length > 0 && <p className="text-xs text-ink-3">YouTube басқару API-і жүктелмеді, сондықтан видео қарапайым ойнатқышпен ашылды: үзілістер автоматты түрде тоқтамайды. Сұрақтар төменде көрсетілген.</p>}
      {(hearing || cc) && !st.subtitlesVerified && (
        <Notice tone="warn" icon={<Captions size={16} />} title="Субтитр тексерілмеген">
          YouTube субтитрді тек видеода бар болса ғана көрсетеді. Бұл видеода қазақша субтитрдің бар-жоғын мұғалім растамаған{st.textExplanation ? ', сондықтан төмендегі мәтіндік түсіндірмені қолданыңыз.' : '. Мәтіндік түсіндірме де қосылмаған.'}
        </Notice>
      )}
      {st.subtitlesVerified && <Badge color="green"><Check size={11} /> Мұғалім растаған: видеода субтитр бар</Badge>}
      {attention && segments.length === 0 && <p className="text-xs text-ink-3">Зейін қолдауы таңдалған. Видеоны бөліктерге бөлу үшін «Бейнесабақтар» бөлімінде үзіліс нүктелерін қосыңыз.</p>}

      {(st.shortDescription || video.description) && (
        <div className="text-sm text-ink-2 leading-relaxed">{st.shortDescription || video.description}</div>
      )}
      {(st.showText || hearing) && st.textExplanation && (
        <div className="rounded-xl border border-line bg-brand-25 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-ink mb-2"><FileText size={15} className="text-brand" /> Видеоның мәтіндік түсіндірмесі</div>
          <p className="text-[15px] text-ink-2 leading-relaxed whitespace-pre-line">{st.textExplanation}</p>
        </div>
      )}
      {(ended || fallback || !open) && (fallback ? (st.questions || []) : finalQs).length > 0 && (
        <div className="rounded-xl border border-line p-4">
          <div className="text-sm font-semibold text-ink mb-3">Видеодан кейінгі сұрақтар</div>
          <VideoQuestions questions={fallback ? st.questions : finalQs} />
        </div>
      )}
    </div>
  );
}

export function VideoQuestions({ questions }: { questions: VideoQuestion[] }) {
  const [ans, setAns] = useState<Record<number, string>>({});
  return (
    <ol className="space-y-3">
      {questions.map((q, i) => (
        <li key={i}>
          <div className="font-medium text-ink text-[15px]">{i + 1}. {q.q}</div>
          {q.options && q.options.length > 0 ? (
            <div className="flex flex-wrap gap-2 mt-2">
              {q.options.map((o) => {
                const picked = ans[i] === o;
                const ok = q.answer ? o === q.answer : null;
                return (
                  <button key={o} data-sound="none" onClick={() => { setAns({ ...ans, [i]: o }); if (q.answer) sound(o === q.answer ? 'correct' : 'incorrect'); else sound('click'); }}
                    className={`h-10 px-4 rounded-xl border-2 text-sm font-semibold transition ${picked ? (ok === false ? 'border-gold bg-gold-50 text-gold-600' : 'border-success bg-success-50 text-success') : 'border-line hover:border-brand-200'}`}>{o}</button>
                );
              })}
            </div>
          ) : <p className="text-xs text-ink-3 mt-1">Ауызша талқылауға арналған сұрақ</p>}
          {ans[i] && q.answer && <p className={`text-xs mt-1.5 font-semibold ${ans[i] === q.answer ? 'text-success' : 'text-gold-600'}`}>{ans[i] === q.answer ? 'Жарайсың!' : 'Тағы бір рет байқап көрейік!'}</p>}
        </li>
      ))}
    </ol>
  );
}

/** Кітапханадағы видео картасы */
export function VideoThumb({ id, title, className = '' }: { id: string; title: string; className?: string }) {
  const [bad, setBad] = useState(false);
  return (
    <div className={`relative aspect-video overflow-hidden bg-night ${className}`}>
      {!bad && <img src={thumbUrl(id, 'mqdefault')} alt="" loading="lazy" onError={() => setBad(true)} className="absolute inset-0 w-full h-full object-cover" />}
      {bad && <div className="absolute inset-x-0 bottom-2 px-3 text-white/80 text-2xs text-center truncate">{title}</div>}
      <div className="absolute inset-0 bg-gradient-to-t from-navy-950/60 to-transparent" />
      <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 grid place-items-center w-11 h-11 rounded-full bg-white/90 text-brand shadow"><Play size={18} className="ml-0.5 fill-brand" /></span>
    </div>
  );
}
