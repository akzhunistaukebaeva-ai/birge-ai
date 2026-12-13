// Бірге AI векторлық иллюстрациялары: инклюзивті балалар, мұғалім көрінісі, қажеттілік белгілері.
import { useId } from 'react';
import { useArt, artUrl } from './Art';
import { Target, Eye, Ear, BookOpen, MessageCircle, Lightbulb, Hand, Heart, Circle } from 'lucide-react';

function Kid({ x, skin, hair, shirt, glasses, aid, girl }: { x: number; skin: string; hair: string; shirt: string; glasses?: boolean; aid?: boolean; girl?: boolean }) {
  return (
    <g transform={`translate(${x},0)`}>
      <rect x="-26" y="118" width="52" height="62" rx="22" fill={shirt} />
      <rect x="-20" y="172" width="16" height="34" rx="7" fill="#1B3282" />
      <rect x="4" y="172" width="16" height="34" rx="7" fill="#1B3282" />
      <circle cx="0" cy="88" r="32" fill={skin} />
      {girl ? (
        <><path d="M-33 86c-2-30 16-46 33-46s35 16 33 46c-8-14-20-20-33-20s-25 6-33 20z" fill={hair} /><circle cx="-34" cy="96" r="9" fill={hair} /><circle cx="34" cy="96" r="9" fill={hair} /></>
      ) : <path d="M-32 82c0-24 15-38 32-38s32 14 32 38c-9-10-18-14-32-14s-23 4-32 14z" fill={hair} />}
      <circle cx="-11" cy="92" r="3.4" fill="#0F1B33" /><circle cx="11" cy="92" r="3.4" fill="#0F1B33" />
      <path d="M-9 104c5 5 13 5 18 0" stroke="#0F1B33" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <circle cx="-19" cy="101" r="4" fill="#FCA5A5" opacity=".55" /><circle cx="19" cy="101" r="4" fill="#FCA5A5" opacity=".55" />
      {glasses && <g stroke="#0F2557" strokeWidth="2.4" fill="none"><circle cx="-11" cy="92" r="8" /><circle cx="11" cy="92" r="8" /><path d="M-3 92h6" /></g>}
      {aid && <path d="M31 84c6 0 7 12 1 13" stroke="#E8B23A" strokeWidth="4" fill="none" strokeLinecap="round" />}
    </g>
  );
}

export function KidsIllustration({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 420 260" className={className} role="img" aria-label="Бірге оқитын түрлі мүмкіндігі бар балалар">
      <ellipse cx="210" cy="228" rx="190" ry="20" fill="#C9D6FF" opacity=".55" />
      <circle cx="345" cy="52" r="24" fill="#E8B23A" opacity=".9" />
      <g opacity=".95"><rect x="38" y="28" width="46" height="56" rx="10" fill="#fff" /><path d="M49 45h24M49 56h24M49 67h15" stroke="#A497F9" strokeWidth="4" strokeLinecap="round" /></g>
      <Kid x={88} skin="#F1C9A5" hair="#3F2A1D" shirt="#2F5BEA" glasses />
      <g transform="translate(0,6)"><Kid x={210} skin="#E0AC7E" hair="#1F1410" shirt="#8B7CF6" girl aid /></g>
      <g transform="translate(330,18)">
        <circle cx="0" cy="88" r="30" fill="#C98E62" />
        <path d="M-30 82c0-22 14-36 30-36s30 14 30 36c-8-9-17-13-30-13s-22 4-30 13z" fill="#2B1B12" />
        <circle cx="-10" cy="92" r="3.3" fill="#0F1B33" /><circle cx="10" cy="92" r="3.3" fill="#0F1B33" />
        <path d="M-8 103c5 5 11 5 16 0" stroke="#0F1B33" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <rect x="-24" y="118" width="48" height="46" rx="18" fill="#12A57C" />
        <path d="M-22 160h44l8 22" stroke="#334155" strokeWidth="6" fill="none" strokeLinecap="round" />
        <circle cx="-8" cy="190" r="24" fill="none" stroke="#334155" strokeWidth="6" /><circle cx="-8" cy="190" r="4" fill="#334155" />
        <circle cx="28" cy="204" r="9" fill="none" stroke="#334155" strokeWidth="5" />
      </g>
      <g fill="#8B7CF6" opacity=".8"><path d="M150 40l5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2z" /><path d="M272 70l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" /></g>
    </svg>
  );
}

/** Басты бет үшін: мұғалім тақта алдында, балалар тыңдап отыр */
export function ClassroomScene({ className = '' }: { className?: string }) {
  const g = 'cs' + useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 360 220" className={className} role="img" aria-label="Мұғалім мен оқушылар сабақта">
      <defs>
        <linearGradient id={`${g}b`} x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#1B3282" /><stop offset="1" stopColor="#0F2557" /></linearGradient>
      </defs>
      <rect x="40" y="18" width="190" height="112" rx="12" fill={`url(#${g}b)`} stroke="#ffffff" strokeOpacity=".25" strokeWidth="3" />
      <path d="M62 50h70M62 66h110M62 82h88" stroke="#fff" strokeOpacity=".55" strokeWidth="5" strokeLinecap="round" />
      <g transform="translate(176 60)"><circle r="20" fill="#E8B23A" /><path d="M-8 0l6 6 11-12" stroke="#0F2557" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>
      <g transform="translate(270 62)">
        <path d="M-34 158c2-46 16-70 34-70s32 24 34 70z" fill="#8B7CF6" />
        <circle cx="0" cy="54" r="26" fill="#EDC19B" />
        <path d="M-27 52c0-26 13-38 27-38s27 12 27 38c-4 6-6 22-8 30h-38c-2-8-6-22-8-30z" fill="#3B2416" opacity=".95" />
        <ellipse cx="0" cy="58" rx="20" ry="23" fill="#EDC19B" />
        <circle cx="-8" cy="56" r="2.6" fill="#0F1B33" /><circle cx="8" cy="56" r="2.6" fill="#0F1B33" />
        <path d="M-6 66q6 5 12 0" stroke="#9F1239" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <path d="M-30 110q-22-6-38-36" stroke="#7262E8" strokeWidth="12" strokeLinecap="round" fill="none" />
        <circle cx="-70" cy="72" r="7" fill="#EDC19B" />
      </g>
      {[[70, '#F1C9A5', '#2F5BEA'], [130, '#C98E62', '#12A57C'], [190, '#E0AC7E', '#E8B23A']].map(([x, s, c]: any, i) => (
        <g key={i} transform={`translate(${x} 168)`}>
          <rect x="-24" y="18" width="48" height="34" rx="14" fill={c} />
          <circle cx="0" cy="2" r="17" fill={s} />
          <path d={i === 1 ? 'M-17 0c0-14 8-21 17-21s17 7 17 21c-5-6-10-8-17-8s-12 2-17 8z' : 'M-18 4c-1-16 9-25 18-25s19 9 18 25c-4-8-11-11-18-11s-14 3-18 11z'} fill={i === 2 ? '#2B1B12' : '#3F2A1D'} />
          {i === 0 && <g stroke="#0F2557" strokeWidth="1.8" fill="none"><circle cx="-6" cy="4" r="4.5" /><circle cx="6" cy="4" r="4.5" /></g>}
          {i === 1 && <path d="M17 -2c4 0 4 8 0 9" stroke="#E8B23A" strokeWidth="3" fill="none" strokeLinecap="round" />}
        </g>
      ))}
      <rect x="20" y="214" width="320" height="4" rx="2" fill="#fff" opacity=".25" />
    </svg>
  );
}

const NEED_ICONS: Record<string, any> = { focus: Target, visual: Eye, hearing: Ear, reading: BookOpen, speech: MessageCircle, processing: Lightbulb, motor: Hand, social: Heart };

/** Қажеттілік санатының суреттелген белгісі: түсті фон, жұмсақ пішіндер, белгіше */
export function NeedArt({ id, color, size = 48, muted }: { id: string; color: string; size?: number; muted?: boolean }) {
  const Icon = NEED_ICONS[id] || Circle;
  const g = 'na' + useId().replace(/:/g, '');
  const img = useArt(`needs/${id}.webp`, `needs/${id}.png`);
  if (img) return <img src={artUrl(img)} alt="" aria-hidden className={`shrink-0 rounded-[14px] object-cover transition ${muted ? 'opacity-80 saturate-[.7]' : ''}`} style={{ width: size, height: size, background: `${color}14` }} />;
  return (
    <span className="relative inline-grid place-items-center shrink-0 overflow-hidden rounded-[14px]" style={{ width: size, height: size }}>
      <svg viewBox="0 0 48 48" className="absolute inset-0 w-full h-full" aria-hidden>
        <defs><linearGradient id={g} x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor={color} stopOpacity={muted ? 0.16 : 0.95} /><stop offset="1" stopColor={color} stopOpacity={muted ? 0.08 : 0.7} /></linearGradient></defs>
        <rect width="48" height="48" fill={`url(#${g})`} />
        <circle cx="40" cy="8" r="12" fill="#fff" opacity={muted ? 0.5 : 0.18} />
        <circle cx="6" cy="44" r="9" fill="#fff" opacity={muted ? 0.4 : 0.14} />
      </svg>
      <Icon className="relative" size={size * 0.46} strokeWidth={2} color={muted ? color : '#fff'} />
    </span>
  );
}

/** Бірге AI логотипі: мұғалім мен бала бірге кітап оқиды, жұлдызша — жасанды интеллект */
export function LogoMark({ className = 'w-10 h-10' }: { className?: string }) {
  const g = 'lg' + useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <defs>
        <linearGradient id={g} x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#2C5BD2" /><stop offset=".5" stopColor="#5B63DA" /><stop offset="1" stopColor="#9C86E6" /></linearGradient>
      </defs>
      <rect width="64" height="64" rx="18.5" fill={`url(#${g})`} />
      <circle cx="26.8" cy="19.1" r="6.05" fill="#fff" />
      <path d="M13.2 30.4C15.6 27.3 19 25.6 22.5 25.6c5.4 0 9.1 4.6 9.1 10.6v3.6z" fill="#fff" />
      <circle cx="40.2" cy="27.2" r="4.75" fill="#74D9DD" />
      <path d="M33.4 40.8c1-5.2 5.4-8.5 10.8-8.5h2.4z" fill="#74D9DD" />
      <path d="M12.6 32.3c7.3.9 14.2 4.1 19.8 9.6 5.6-5.5 12.5-8.7 19.8-9.6.6-.1 1 .3 1 .9v16c0 .5-.4.9-.9.9-6.9.2-13.5 2.2-19 6.1-.5.3-1.2.3-1.7 0-5.5-3.9-12.1-5.9-19-6.1-.5 0-.9-.4-.9-.9v-16c0-.6.4-1 .9-.9z"
        fill="#fff" stroke="#4E5FD9" strokeWidth="2.2" strokeLinejoin="round" paintOrder="stroke" />
      <path d="M32.4 41.4v14.2" stroke="#4A5DD8" strokeWidth="2.3" strokeLinecap="round" />
      <path d="M45.6 10.9l1.2 3.7 3.7 1.3-3.7 1.3-1.2 3.7-1.2-3.7-3.7-1.3 3.7-1.3z" fill="#EEC46A" />
    </svg>
  );
}

export function Logo({ light = false, small = false }: { light?: boolean; small?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <LogoMark className={small ? 'w-8 h-8' : 'w-11 h-11'} />
      <div className="leading-tight">
        <div className={`font-bold tracking-tight ${small ? 'text-[17px]' : 'text-xl'} ${light ? 'text-white' : 'text-ink'}`}>Бірге <span className={light ? 'text-lavender-200' : 'text-brand'}>AI</span></div>
        {!small && <div className={`text-[11px] ${light ? 'text-blue-200/70' : 'text-ink-3'}`}>Әр балаға — жеке мүмкіндік!</div>}
      </div>
    </div>
  );
}
