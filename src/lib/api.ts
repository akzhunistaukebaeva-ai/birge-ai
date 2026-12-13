import { localHandle } from './localBackend';
import { sound } from './sound';

// AI генерациясы сәтті аяқталғанда — ортақ «материал дайын» дыбысы
const GENERATION = /^\/api\/ai\/(adapt|section|assignment|recommendation|image)/;
const done = <T,>(path: string, method: string, data: T) => { if (method === 'POST' && GENERATION.test(path)) sound('generated'); return data; };

export const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === '1';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

let onUnauthorized: (() => void) | null = null;
export const setUnauthorizedHandler = (fn: () => void) => { onUnauthorized = fn; };

export async function api<T = any>(method: string, path: string, body?: unknown): Promise<T> {
  if (DEMO_MODE) {
    try {
      return done(path, method, (await localHandle(method, path, body)) as T);
    } catch (e: any) {
      if (e?.status === 401 && onUnauthorized) onUnauthorized();
      throw new ApiError(e?.message || 'Қате', e?.status || 400);
    }
  }
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      credentials: 'same-origin',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Серверге қосылу мүмкін болмады. Интернетті немесе серверді тексеріңіз.', 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith('/api/auth/login') && onUnauthorized) onUnauthorized();
    throw new ApiError(data?.error || `Қате (${res.status})`, res.status);
  }
  return done(path, method, data as T);
}

export const get = <T = any>(p: string) => api<T>('GET', p);
export const post = <T = any>(p: string, b?: unknown) => api<T>('POST', p, b ?? {});
export const put = <T = any>(p: string, b?: unknown) => api<T>('PUT', p, b ?? {});
export const del = <T = any>(p: string) => api<T>('DELETE', p);

// Ресурс көмекшілері
const qs = (q?: Record<string, any>) => {
  if (!q) return '';
  const e = Object.entries(q).filter(([, v]) => v !== undefined && v !== null && v !== '');
  return e.length ? '?' + e.map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&') : '';
};
export const R = {
  list: <T = any>(name: string, q?: Record<string, any>) => get<T[]>(`/api/r/${name}${qs(q)}`),
  one: <T = any>(name: string, id: number | string) => get<T>(`/api/r/${name}/${id}`),
  create: <T = any>(name: string, body: any) => post<T>(`/api/r/${name}`, body),
  update: <T = any>(name: string, id: number, body: any) => put<T>(`/api/r/${name}/${id}`, body),
  remove: (name: string, id: number) => del(`/api/r/${name}/${id}`),
};

// ---- Типтер ----
export interface Teacher { id: number; username: string; email?: string; full_name: string; school?: string; role: string; settings: Record<string, any> }
export interface ClassRow { id: number; name: string; grade?: string; description?: string; student_count?: number }
export interface Student { id: number; class_id: number | null; class_name?: string; full_name: string; avatar?: string; preferences?: string; needs: string[]; supports: string[]; notes?: string; created_at: string }
export interface Lesson { id: number; class_id: number | null; class_name?: string; title: string; subject?: string; grade?: string; topic?: string; story_id?: string; source_text?: string; objective?: string; scheduled_at?: string; status: string; created_at: string; video_count?: number }
export interface MaterialContent {
  adaptedText?: string; simplified?: string; shortVersion?: string; syllables?: string;
  vocabulary?: { word: string; meaning: string }[]; visualSuggestions?: string[];
  questions?: { type: string; q: string; options?: string[]; pics?: string[]; answer?: string }[];
  assignments?: string[]; activities?: string[]; teacherGuidance?: string[];
}
export interface Material { id: number; student_id: number | null; student_name?: string; lesson_id: number | null; title: string; subject?: string; grade?: string; topic?: string; needs: string[]; supports: string[]; formats: string[]; content: MaterialContent; source: string; model?: string; assigned: number; created_at: string; updated_at: string }
export interface Task { type: string; prompt: string; options?: string[]; pics?: string[]; answer?: string; sentence?: string; bank?: string[]; items?: { id: string; text: string; icon?: string }[]; pairs?: { left: string; right: string }[] }
export interface Assignment { id: number; student_id: number | null; student_name?: string; lesson_id: number | null; objective?: string; difficulty?: string; tasks: Task[]; status: string; source: string; answers: Record<string, any>; score: number | null; created_at: string }
export interface VideoQuestion { q: string; options?: string[]; answer?: string; at?: number | null }
export interface VideoSettings { subtitles: boolean; subtitlesVerified: boolean; showText: boolean; textExplanation: string; shortDescription: string; showPreview: boolean; questions: VideoQuestion[]; start: number; end: number; segments: number[] }
export interface Video { id: number; title: string; url: string; video_id: string; subject?: string; grade?: string; topic?: string; description?: string; settings: VideoSettings; status: string; created_at: string; lesson_count?: number }
export interface LessonVideo { id: number; lesson_id: number; video_id: number; stage: string; position: number; lesson_title?: string; video_title?: string }
