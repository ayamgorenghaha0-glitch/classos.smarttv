/**
 * ClassOS Family — Two-step auth (school site token + teacher uniq_id) and
 * read-only Playlist / Favorite library client.
 *
 * NF-01: strictly read-only. No add/remove favorite or playlist mutations.
 */

const DEFAULT_BASE_URL = 'https://classos.isn-speed.com/api';
const ENV_BASE_URL = (
  (import.meta.env.VITE_BASE_DASHBOARD as string | undefined) || DEFAULT_BASE_URL
).trim().replace(/\/+$/, '');
// In dev, route API calls through the Vite `/api` proxy (`/api` -> `https://classos.isn-speed.com/api`)
// so POST `/api/v1/login` hits upstream `/api/v1/login` without CORS or rewrite 404s.
const DEV_PROXY_BASE = '/api';
const BASE_URL = import.meta.env.DEV
  ? ENV_BASE_URL.startsWith('/')
    ? ENV_BASE_URL
    : DEV_PROXY_BASE
  : ENV_BASE_URL;
const DEFAULT_SITE_TOKEN = ((import.meta.env.VITE_SITE_TOKEN as string | undefined) ?? '').trim();

const AUTH_STORAGE_KEY = 'classos.teacher.auth.v1';
const DURATION_STORAGE_KEY = 'classos.audio.duration.v1';
const REQUEST_TIMEOUT_MS = 20_000;

export interface TeacherSession {
  accessToken: string;
  refreshToken: string;
  siteToken: string;
  teacherUserId: string;
  teacherName: string;
  teacherPhoto: string;
  schoolName: string;
}

export interface TeacherPlaylist {
  id: string;
  name: string;
  contentCount: number;
  thumbnailUrl: string;
  thumbnailTitle: string;
}

export interface TeacherContentItem {
  id_lonceng: number | string;
  id_stikernews: number | string | null;
  id_channel: number | string | null;
  title: string;
  isi: string;
  image_url: string;
  /** Cover alternatif yang dipakai sebagian endpoint guru (`gambar_url`). */
  gambar_url: string;
  audio_url: string;
  podcast_url: string;
  jenis: number | string;
  channel_name: string;
  created_at: string;
}

export class TeacherApiError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'TeacherApiError';
    this.status = status;
  }
}

export function isAuthError(error: unknown): boolean {
  return error instanceof TeacherApiError && error.status === 401;
}

export function defaultSiteToken(): string {
  return DEFAULT_SITE_TOKEN;
}

// ---------------------------------------------------------------------------
// Storage helpers
// ---------------------------------------------------------------------------

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function pickString(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  }
  return '';
}

export function loadTeacherSession(): TeacherSession | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = asRecord(JSON.parse(raw));
    if (!parsed) return null;
    return {
      accessToken: pickString(parsed.accessToken),
      refreshToken: pickString(parsed.refreshToken),
      siteToken: pickString(parsed.siteToken) || DEFAULT_SITE_TOKEN,
      teacherUserId: pickString(parsed.teacherUserId),
      teacherName: pickString(parsed.teacherName),
      teacherPhoto: pickString(parsed.teacherPhoto),
      schoolName: pickString(parsed.schoolName)
    };
  } catch {
    return null;
  }
}

function saveTeacherSession(session: TeacherSession | null): void {
  try {
    if (session) localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
    else localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    // storage unavailable (private mode) — session stays in memory caller-side
  }
}

export function clearTeacherSession(): void {
  saveTeacherSession(null);
}

// ---------------------------------------------------------------------------
// HTTP + auth
// ---------------------------------------------------------------------------

async function postJson(
  path: string,
  body: Record<string, unknown>,
  accessToken?: string
): Promise<{ status: number; payload: unknown }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'Content-Type': 'application/json'
    };
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
    const response = await fetch(`${BASE_URL}${path}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: controller.signal
    });
    const text = await response.text();
    let payload: unknown = null;
    if (text) {
      try {
        payload = JSON.parse(text) as unknown;
      } catch {
        payload = text;
      }
    }
    return { status: response.status, payload };
  } catch (error) {
    if (error instanceof TeacherApiError) throw error;
    throw new TeacherApiError(
      `Tidak dapat terhubung ke server ClassOS (${error instanceof Error ? error.message : 'jaringan bermasalah'}).`
    );
  } finally {
    clearTimeout(timer);
  }
}

function ensureSuccess(payload: unknown, fallback: string): Record<string, unknown> {
  const root = asRecord(payload);
  if (!root) throw new TeacherApiError(fallback);
  if (root.success === false) {
    throw new TeacherApiError(pickString(root.message) || fallback);
  }
  return root;
}

function unwrapData(root: Record<string, unknown>): unknown {
  return 'data' in root ? root.data : root;
}

function extractTokens(root: Record<string, unknown>): { accessToken: string; refreshToken: string } {
  const data = asRecord(root.data) ?? root;
  const tokens = asRecord(data.tokens) ?? data;
  const accessToken = pickString(tokens.accessToken, tokens.access_token, tokens.access);
  const refreshToken = pickString(tokens.refreshToken, tokens.refresh_token, tokens.refresh);
  if (!accessToken) throw new TeacherApiError('Respons login tidak memuat accessToken.');
  return { accessToken, refreshToken };
}

/** Step 1: POST /v1/login { token: site_token } -> accessToken + refreshToken. */
export async function loginWithSchoolToken(siteToken: string): Promise<TeacherSession> {
  const token = siteToken.trim() || DEFAULT_SITE_TOKEN;
  if (!token) throw new TeacherApiError('Token sekolah (site_token) wajib diisi.');

  const { status, payload } = await postJson('/v1/login', { token });
  if (status === 401) throw new TeacherApiError('Token sekolah tidak valid (401).', 401);
  if (status < 200 || status >= 300) {
    throw new TeacherApiError(`Login sekolah gagal (HTTP ${status}).`, status);
  }
  const root = ensureSuccess(payload, 'Login sekolah ditolak.');
  const { accessToken, refreshToken } = extractTokens(root);
  const data = asRecord(root.data) ?? {};

  const prev = loadTeacherSession();
  const session: TeacherSession = {
    accessToken,
    refreshToken,
    siteToken: token,
    teacherUserId: prev?.siteToken === token ? prev.teacherUserId : '',
    teacherName: prev?.siteToken === token ? prev.teacherName : '',
    teacherPhoto: prev?.siteToken === token ? prev.teacherPhoto : '',
    schoolName: pickString(data.name_site, data.school_name)
  };
  saveTeacherSession(session);
  return session;
}

async function refreshAccessToken(session: TeacherSession): Promise<TeacherSession> {
  if (!session.refreshToken) throw new TeacherApiError('Sesi berakhir — silakan login ulang.', 401);
  const { status, payload } = await postJson('/v1/refresh-token', {
    refreshToken: session.refreshToken
  });
  if (status === 401 || status < 200 || status >= 300) {
    throw new TeacherApiError('Sesi berakhir — silakan login ulang.', 401);
  }
  const root = ensureSuccess(payload, 'Refresh token gagal.');
  const next = extractTokens(root);
  const updated: TeacherSession = {
    ...session,
    accessToken: next.accessToken,
    refreshToken: next.refreshToken || session.refreshToken
  };
  saveTeacherSession(updated);
  return updated;
}

async function authedPost(
  path: string,
  body: Record<string, unknown>,
  session: TeacherSession
): Promise<{ root: Record<string, unknown>; session: TeacherSession }> {
  let current = session;
  if (!current.accessToken) throw new TeacherApiError('Access token belum tersedia — login dulu.', 401);

  let result = await postJson(path, body, current.accessToken);
  if (result.status === 401) {
    try {
      current = await refreshAccessToken(current);
    } catch {
      try {
        current = await loginWithSchoolToken(current.siteToken || DEFAULT_SITE_TOKEN);
      } catch {
        throw new TeacherApiError('Sesi berakhir (401) — silakan login ulang.', 401);
      }
    }
    result = await postJson(path, body, current.accessToken);
  }
  if (result.status === 401) {
    throw new TeacherApiError('Sesi tidak sah (401) — silakan login ulang.', 401);
  }
  if (result.status < 200 || result.status >= 300) {
    throw new TeacherApiError(`Request ${path} gagal (HTTP ${result.status}).`, result.status);
  }
  return { root: ensureSuccess(result.payload, `Request ${path} gagal.`), session: current };
}

/**
 * POST /v1/scan-uniq-id { uniq_id } -> data.user_id (teacher_user_id).
 * Silently ensures a valid school accessToken (via VITE_SITE_TOKEN) when missing.
 */
export async function linkTeacherUniqId(
  uniqId: string,
  session?: TeacherSession | null
): Promise<TeacherSession> {
  const clean = uniqId.trim();
  if (!clean) throw new TeacherApiError('Kode QR / uniq_id guru wajib diisi.');

  let active = session ?? loadTeacherSession();
  if (!active?.accessToken) {
    active = await loginWithSchoolToken(active?.siteToken || DEFAULT_SITE_TOKEN);
  }

  const { root, session: refreshed } = await authedPost(
    '/v1/scan-uniq-id',
    { uniq_id: clean },
    active
  );
  const data = asRecord(root.data);
  const teacherUserId = pickString(data?.user_id);
  if (!data || !teacherUserId) {
    throw new TeacherApiError(pickString(root.message) || 'Respons scan-uniq-id tanpa user_id.');
  }
  const next: TeacherSession = {
    ...refreshed,
    teacherUserId,
    teacherName: pickString(data.name) || refreshed.teacherName,
    teacherPhoto: pickString(data.photo) || refreshed.teacherPhoto
  };
  saveTeacherSession(next);
  return next;
}

// ---------------------------------------------------------------------------
// Read-only library endpoints
// ---------------------------------------------------------------------------

function unwrapArray(root: Record<string, unknown>): unknown[] {
  const data = root.data;
  if (Array.isArray(data)) return data;
  const dataRecord = asRecord(data);
  if (dataRecord && Array.isArray(dataRecord.data)) return dataRecord.data;
  return [];
}

export async function fetchTeacherPlaylists(
  session: TeacherSession
): Promise<{ items: TeacherPlaylist[]; session: TeacherSession }> {
  if (!session.teacherUserId) throw new TeacherApiError('teacher_user_id belum terhubung.');
  const { root, session: current } = await authedPost(
    '/v1/Show_Playlists',
    { user_id: session.teacherUserId },
    session
  );
  const items = unwrapArray(root).map((entry, index): TeacherPlaylist => {
    const r = asRecord(entry) ?? {};
    return {
      id: pickString(r.id, r.playlist_id) || String(index + 1),
      name: pickString(r.name, r.title, `Playlist ${index + 1}`),
      contentCount: Number(r.content_count ?? 0) || 0,
      thumbnailUrl: pickString(r.thumbnail_url),
      thumbnailTitle: pickString(r.thumbnail_title)
    };
  });
  return { items, session: current };
}

function mapContent(entry: unknown): TeacherContentItem {
  const r = asRecord(entry) ?? {};
  return {
    id_lonceng: (r.id_lonceng as number | string) ?? pickString(r.id_lonceng),
    id_stikernews: (r.id_stikernews as number | string | null) ?? null,
    id_channel: (r.id_channel as number | string | null) ?? null,
    title: pickString(r.title, r.judul, 'Konten'),
    isi: pickString(r.isi),
    image_url: pickString(r.image_url, r.gambar_url),
    gambar_url: pickString(r.gambar_url, r.image_url),
    audio_url: pickString(r.audio_url),
    podcast_url: pickString(r.podcast_url),
    jenis: (r.jenis as number | string) ?? '',
    channel_name: pickString(r.channel_name),
    created_at: pickString(r.created_at)
  };
}

export async function fetchTeacherPlaylistDetail(
  playlistId: string,
  session: TeacherSession
): Promise<{ items: TeacherContentItem[]; session: TeacherSession }> {
  const { root, session: current } = await authedPost(
    '/v1/Show_Playlist',
    { playlist_id: playlistId },
    session
  );
  return { items: unwrapArray(root).map(mapContent), session: current };
}

export async function fetchTeacherFavorites(
  session: TeacherSession
): Promise<{ items: TeacherContentItem[]; session: TeacherSession }> {
  if (!session.teacherUserId) throw new TeacherApiError('teacher_user_id belum terhubung.');
  const { root, session: current } = await authedPost(
    '/v1/Show_Favorite_List',
    { user_id: session.teacherUserId },
    session
  );
  return { items: unwrapArray(root).map(mapContent), session: current };
}

// ---------------------------------------------------------------------------
// Client-side audio duration derivation + persistent cache
// ---------------------------------------------------------------------------

const durationMem = new Map<string, number>();
const durationInflight = new Map<string, Promise<number | null>>();
let persistedDurations: Record<string, number> | null = null;

function readPersistedDurations(): Record<string, number> {
  if (persistedDurations) return persistedDurations;
  try {
    const raw = localStorage.getItem(DURATION_STORAGE_KEY);
    persistedDurations = raw ? (JSON.parse(raw) as Record<string, number>) : {};
  } catch {
    persistedDurations = {};
  }
  return persistedDurations;
}

export function getCachedDuration(url: string): number | null {
  if (!url) return null;
  const cached = durationMem.get(url) ?? readPersistedDurations()[url];
  return typeof cached === 'number' && Number.isFinite(cached) && cached > 0
    ? Math.round(cached)
    : null;
}

/** Probe real audio duration via HTMLAudioElement metadata and cache it. */
export function probeAudioDuration(url: string): Promise<number | null> {
  const cached = getCachedDuration(url);
  if (cached !== null) return Promise.resolve(cached);
  const existing = durationInflight.get(url);
  if (existing) return existing;

  const task = new Promise<number | null>((resolve) => {
    if (typeof Audio === 'undefined') {
      resolve(null);
      return;
    }
    const audio = new Audio();
    audio.preload = 'metadata';
    let settled = false;
    const finish = (value: number | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      audio.ontimeupdate = null;
      audio.onloadedmetadata = null;
      audio.onerror = null;
      audio.src = '';
      if (value !== null) {
        const rounded = Math.round(value);
        durationMem.set(url, rounded);
        const store = readPersistedDurations();
        store[url] = rounded;
        try {
          localStorage.setItem(DURATION_STORAGE_KEY, JSON.stringify(store));
        } catch {
          // ignore quota errors
        }
      }
      resolve(value);
    };
    const timer = setTimeout(() => finish(null), 12_000);
    audio.onloadedmetadata = () => {
      const d = audio.duration;
      finish(Number.isFinite(d) && d > 0 ? d : null);
    };
    audio.onerror = () => finish(null);
    audio.src = url;
  }).finally(() => {
    durationInflight.delete(url);
  });

  durationInflight.set(url, task);
  return task;
}

export function formatAudioDuration(totalSec: number | null): string {
  if (totalSec === null || !Number.isFinite(totalSec) || totalSec <= 0) return '--:--';
  const sec = Math.floor(totalSec);
  return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
}
