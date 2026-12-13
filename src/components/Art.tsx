// Растрлық иллюстрациялар жүйесі.
// Суреттер public/illustrations/ бумасында сақталады және manifest.json тізімінде көрсетіледі.
// Файл жоқ болса немесе жүктелмесе — ішкі SVG иллюстрация (fallback) көрсетіледі.
// Тізімде жоқ файлға сұрау жіберілмейді, сондықтан консольде 404 қателері шықпайды.
import { ReactNode, useEffect, useState } from 'react';

let manifest: Set<string> | null = null;
let loading: Promise<Set<string>> | null = null;
const subs = new Set<() => void>();

function loadManifest(): Promise<Set<string>> {
  if (manifest) return Promise.resolve(manifest);
  if (!loading) {
    loading = fetch(`${import.meta.env.BASE_URL}illustrations/manifest.json`, { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : { files: [] }))
      .catch(() => ({ files: [] }))
      .then((j) => { manifest = new Set<string>(Array.isArray(j.files) ? j.files : []); subs.forEach((f) => f()); return manifest; });
  }
  return loading;
}

export const artUrl = (name: string) => `${import.meta.env.BASE_URL}illustrations/${name}`;

/** Манифестте бар файлды тексереді (бірнеше нұсқадан біріншісін қайтарады) */
export function useArt(...names: string[]): string | null {
  const [, force] = useState(0);
  useEffect(() => { const f = () => force((x) => x + 1); subs.add(f); loadManifest(); return () => { subs.delete(f); }; }, []);
  if (!manifest) return null;
  return names.find((n) => manifest!.has(n)) || null;
}

/** Берілген бумадағы барлық суреттер (мысалы, аватарлар) */
export function useArtList(prefix: string): string[] {
  const [, force] = useState(0);
  useEffect(() => { const f = () => force((x) => x + 1); subs.add(f); loadManifest(); return () => { subs.delete(f); }; }, []);
  return manifest ? [...manifest].filter((f) => f.startsWith(prefix)) : [];
}

export function Art({ name, alt, fallback, className = '', imgClassName = '', eager }: { name: string | string[]; alt: string; fallback: ReactNode; className?: string; imgClassName?: string; eager?: boolean }) {
  const list = Array.isArray(name) ? name : [name];
  const found = useArt(...list);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  if (!found || failed) return <>{fallback}</>;
  return (
    <span className={`relative block ${className}`}>
      {!ready && <span className="absolute inset-0 skeleton rounded-[inherit]" aria-hidden />}
      <img src={artUrl(found)} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" onLoad={() => setReady(true)} onError={() => setFailed(true)}
        className={`block w-full h-full transition-opacity duration-300 ${ready ? 'opacity-100' : 'opacity-0'} ${imgClassName}`} />
    </span>
  );
}
