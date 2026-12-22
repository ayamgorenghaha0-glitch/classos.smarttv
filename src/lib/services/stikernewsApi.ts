import type {
  CardTheme,
  ContentRowData,
  LearnQuizQuestion,
  LearnSlide,
  MediaItem,
  MediaLearnExtras
} from '../types';

/**
 * ClassOS Core API client (auth + auto-refresh + normalisasi konten).
 *
 * Semua akses token dilakukan di memori. Token rahasia TIDAK pernah ditulis
 * di source code — hanya dibaca dari `import.meta.env.VITE_SITE_TOKEN`.
 */

export const BASE_DASHBOARD: string = import.meta.env.DEV
  ? '/api'
  : 'https://classos.isn-speed.com/api';

const BASE_URL = BASE_DASHBOARD.replace(/\/+$/, '');
const SITE_TOKEN = (import.meta.env.VITE_SITE_TOKEN ?? '').trim();

const REQUEST_TIMEOUT_MS = 20_000;

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface StudentChannel {
  id: string;
  name: string;
  raw: Record<string, unknown>;
}

export interface StikerNewsBundle {
  channelId: string;
  news: MediaItem[];
  songs: MediaItem[];
  newsRows: ContentRowData[];
  songRows: ContentRowData[];
}

export class ClassosApiError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'ClassosApiError';
    this.status = status;
  }
}

export function hasSiteToken(): boolean {
  return SITE_TOKEN.length > 0;
}
export function getSiteToken(): string { return SITE_TOKEN; }
export type StikerNewsChannel = StudentChannel & { category?: number };
export type LoncengResult = StikerNewsBundle & { data: MediaItem[]; edukasiSongs: MediaItem[] };

// ---------------------------------------------------------------------------
// Token manager
// ---------------------------------------------------------------------------

let tokens: AuthTokens | null = null;
let tokensSiteToken = '';
let loginInFlight: Promise<AuthTokens> | null = null;
let loginInFlightToken = '';
let refreshInFlight: Promise<AuthTokens> | null = null;

function asRecord(value: unknown): Record<string, any> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, any>)
    : null;
}

function pickString(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  }
  return '';
}

function extractTokens(payload: unknown): AuthTokens | null {
  const root = asRecord(payload);
  if (!root) return null;

  const candidates = [
    asRecord(asRecord(root.data)?.tokens),
    root.tokens,
    asRecord(root.data),
    root
  ];

  for (const candidate of candidates) {
    if (!candidate) continue;
    const accessToken = pickString(
      candidate.accessToken,
      candidate.access_token,
      candidate.access,
      candidate.token
    );
    if (!accessToken) continue;
    return {
      accessToken,
      refreshToken: pickString(candidate.refreshToken, candidate.refresh_token, candidate.refresh)
    };
  }
  return null;
}

async function postJson(path: string, body: unknown, accessToken?: string): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'Content-Type': 'application/json'
    };
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

    return await fetch(`${BASE_URL}${path}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body ?? {}),
      signal: controller.signal
    });
  } finally {
    clearTimeout(timer);
  }
}

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

/** Login memakai site token (parameter atau VITE_SITE_TOKEN). Hasil token disimpan di memori. */
export async function loginWithSiteToken(siteToken?: string): Promise<AuthTokens> {
  const clean = (siteToken ?? SITE_TOKEN).trim();
  if (!clean) {
    throw new ClassosApiError('VITE_SITE_TOKEN kosong — login ClassOS API dilewati.');
  }
  if (tokens && tokensSiteToken === clean) return tokens;
  if (loginInFlight && loginInFlightToken === clean) return loginInFlight;

  loginInFlightToken = clean;
  loginInFlight = (async () => {
    const response = await postJson('/v1/login', { token: clean });
    const payload = await readJson(response);

    if (!response.ok) {
      const serverMsg = asRecord(payload)?.message ?? asRecord(payload)?.error;
      const detail = typeof serverMsg === 'string' && serverMsg.trim() ? `: ${serverMsg.trim()}` : '';
      throw new ClassosApiError(
        `Login ClassOS gagal (HTTP ${response.status})${detail}`,
        response.status
      );
    }

    const next = extractTokens(payload);
    if (!next?.accessToken) {
      throw new ClassosApiError('Respons login tidak memuat accessToken.');
    }

    tokens = next;
    tokensSiteToken = clean;
    return next;
  })();

  try {
    return await loginInFlight;
  } finally {
    loginInFlight = null;
    loginInFlightToken = '';
  }
}

/** Refresh access token sekali memakai refreshToken yang tersimpan. */
export async function refreshAccessToken(): Promise<AuthTokens> {
  if (refreshInFlight) return refreshInFlight;

  const current = tokens ?? (await loginWithSiteToken());
  if (!current.refreshToken) {
    throw new ClassosApiError('refreshToken tidak tersedia — tidak dapat memperbarui sesi.');
  }

  refreshInFlight = (async () => {
    const response = await postJson('/v1/refresh-token', { refreshToken: current.refreshToken });
    const payload = await readJson(response);

    if (!response.ok) {
      tokens = null;
      throw new ClassosApiError(`Refresh token gagal (HTTP ${response.status}).`, response.status);
    }

    const next = extractTokens(payload);
    if (!next?.accessToken) {
      tokens = null;
      throw new ClassosApiError('Respons refresh tidak memuat accessToken.');
    }

    tokens = {
      accessToken: next.accessToken,
      refreshToken: next.refreshToken || current.refreshToken
    };
    return tokens;
  })();

  try {
    return await refreshInFlight;
  } finally {
    refreshInFlight = null;
  }
}

/**
 * POST terautentikasi. Saat menerima HTTP 401, coba refreshAccessToken() satu kali
 * lalu ulangi request yang sama. Kegagalan kedua diteruskan ke pemanggil.
 */
export async function fetchWithAuth<T>(path: string, body: unknown = {}): Promise<T> {
  let current = await loginWithSiteToken();
  let response = await postJson(path, body, current.accessToken);

  if (response.status === 401) {
    console.warn('[ClassOS API] HTTP 401 — mencoba refresh token satu kali.');
    current = await refreshAccessToken();
    response = await postJson(path, body, current.accessToken);
  }

  const payload = await readJson(response);
  if (!response.ok) {
    throw new ClassosApiError(`Request ${path} gagal (HTTP ${response.status}).`, response.status);
  }
  return payload as T;
}

// ---------------------------------------------------------------------------
// Channel StikerNews
// ---------------------------------------------------------------------------

function unwrapData(payload: unknown): unknown {
  const root = asRecord(payload);
  if (root && 'data' in root) return root.data;
  return payload;
}

function pickArray(source: unknown, keys: string[]): unknown[] {
  if (Array.isArray(source)) return source;
  const record = asRecord(source);
  if (!record) return [];
  for (const key of keys) {
    if (Array.isArray(record[key])) return record[key] as unknown[];
  }
  const wanted = new Set(keys.map((key) => key.toLowerCase()));
  for (const [key, value] of Object.entries(record)) {
    if (Array.isArray(value) && wanted.has(key.toLowerCase())) return value;
  }
  return [];
}

/** Ambil channel StikerNews siswa (hanya category === 2). */
export async function fetchStudentChannels(): Promise<StudentChannel[]> {
  if (!hasSiteToken()) return [];

  const payload = await fetchWithAuth<unknown>('/v1/getChannelStikerNews', {});
  const data = unwrapData(payload);
  const rawChannels = pickArray(data, ['channels', 'channel', 'data']);

  return rawChannels
    .map((item, index): StudentChannel | null => {
      const record = asRecord(item);
      if (!record) return null;

      const category = Number(record.category ?? record.kategori ?? record.category_id ?? -1);
      if (category !== 2) return null;

      const id = pickString(
        record.id,
        record.channel_id,
        record.id_channel,
        record.idChannel,
        record.value,
        index + 1
      );
      const name = pickString(
        record.name,
        record.nama,
        record.channel,
        record.nama_channel,
        record.title,
        `StikerNews ${id}`
      );

      return { id, name, raw: record };
    })
    .filter((channel): channel is StudentChannel => channel !== null);
}

// ---------------------------------------------------------------------------
// Normalisasi StikerNews + EdukasiSongs ke tipe UI
// ---------------------------------------------------------------------------

const NEWS_THEMES: CardTheme[] = [
  {
    gradient: 'linear-gradient(135deg, #102563 0%, #1d4ed8 55%, #0ea5e9 100%)',
    accent: '#60a5fa',
    secondary: '#38bdf8',
    pattern: 'waves',
    icon: 'sun'
  },
  {
    gradient: 'linear-gradient(135deg, #271b4b 0%, #9a3412 58%, #f97316 100%)',
    accent: '#fb923c',
    secondary: '#facc15',
    pattern: 'rays',
    icon: 'flame'
  },
  {
    gradient: 'linear-gradient(135deg, #090e26 0%, #1e3a8a 58%, #4f46e5 100%)',
    accent: '#818cf8',
    secondary: '#60a5fa',
    pattern: 'orbits',
    icon: 'planet'
  },
  {
    gradient: 'linear-gradient(135deg, #0b2e26 0%, #15803d 58%, #4ade80 100%)',
    accent: '#4ade80',
    secondary: '#a3e635',
    pattern: 'botanical',
    icon: 'leaf'
  },
  {
    gradient: 'linear-gradient(135deg, #13193d 0%, #0e7490 55%, #22d3ee 100%)',
    accent: '#22d3ee',
    secondary: '#a855f7',
    pattern: 'prism',
    icon: 'robot'
  }
];

const SONG_THEMES: CardTheme[] = [
  {
    gradient: 'linear-gradient(135deg, #2e1065 0%, #7c3aed 55%, #c084fc 100%)',
    accent: '#c084fc',
    secondary: '#f472b6',
    pattern: 'notes',
    icon: 'music'
  },
  {
    gradient: 'linear-gradient(135deg, #1e1b4b 0%, #92400e 55%, #facc15 100%)',
    accent: '#facc15',
    secondary: '#fb923c',
    pattern: 'notes',
    icon: 'star'
  },
  {
    gradient: 'linear-gradient(135deg, #0c2c47 0%, #0f766e 55%, #2dd4bf 100%)',
    accent: '#2dd4bf',
    secondary: '#60a5fa',
    pattern: 'notes',
    icon: 'audio'
  }
];

function stripHtml(value: string): string {
  return value
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function toDurationSec(value: unknown, fallback = 180): number {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return value > 10_000 ? Math.round(value / 1000) : Math.round(value);
  }
  const text = pickString(value);
  if (!text) return fallback;
  const clock = /^(\d{1,2}):(\d{1,2})$/.exec(text);
  if (clock) return Number(clock[1]) * 60 + Number(clock[2]);
  const numeric = Number.parseFloat(text);
  return Number.isFinite(numeric) && numeric > 0 ? Math.round(numeric) : fallback;
}

function formatDuration(totalSec: number): string {
  const sec = Math.max(0, Math.floor(totalSec));
  return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
}

function textList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (typeof item === 'string') return item.trim();
        const record = asRecord(item);
        return pickString(record?.text, record?.question, record?.pertanyaan, record?.q, record?.isi);
      })
      .filter(Boolean);
  }
  const single = pickString(value);
  return single ? [single] : [];
}

function quizList(value: unknown): LearnQuizQuestion[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item, index): LearnQuizQuestion | null => {
      const record = asRecord(item);
      if (!record) return null;
      const options = Array.isArray(record.options)
        ? record.options.map((option) => pickString(option)).filter(Boolean)
        : textList(record.pilihan ?? record.answers);
      const answerRaw = Number(record.answer ?? record.jawaban ?? 0);
      const answer =
        Number.isInteger(answerRaw) && answerRaw >= 0 && answerRaw < Math.max(options.length, 1)
          ? answerRaw
          : 0;
      return {
        q: pickString(record.q, record.question, record.pertanyaan, `Pertanyaan ${index + 1}`),
        options: options.length > 1 ? options : ['Benar', 'Belum tepat'],
        answer
      };
    })
    .filter((question): question is LearnQuizQuestion => question !== null);
}

function slideList(value: unknown, fallbackBody: string): LearnSlide[] {
  if (!Array.isArray(value)) return [];
  return value.map((item, index) => {
    if (typeof item === 'string') {
      return { title: `Slide ${index + 1}`, body: stripHtml(item) };
    }
    const record = asRecord(item) ?? {};
    return {
      title: pickString(record.title, record.judul, record.heading, `Slide ${index + 1}`),
      body: stripHtml(
        pickString(record.body, record.isi, record.text, record.content, record.description) ||
          fallbackBody
      )
    };
  });
}

/** Bangun field tab BELAJAR dengan fallback aman bila server belum mengirimnya. */
function buildLearnExtras(record: Record<string, any>, title: string, body: string): MediaLearnExtras {
  const questions = textList(record.question ?? record.questions ?? record.pertanyaan);
  const quiz = quizList(record.quiz ?? record.kuis ?? record.quizzes);
  const slides = slideList(record.slide_urls ?? record.slide ?? record.slides ?? record.slideshow, body);
  const projek = textList(record.projek ?? record.project ?? record.projects ?? record.aktivitas);

  return {
    question: questions.length ? questions : [`Apa hal paling menarik dari "${title}"?`],
    quiz: quiz.length
      ? quiz
      : [
          {
            q: `Apa topik utama dari "${title}"?`,
            options: [title, 'Bukan topik ini', 'Tidak diketahui'],
            answer: 0
          }
        ],
    slides: slides.length ? slides : [{ title: 'Ringkasan', body: body || title }],
    projek: projek.length ? projek : [`Ceritakan kembali "${title}" dengan kata-katamu sendiri.`]
  };
}

function lyricsFromText(text: string, durationSec: number): { at: number; text: string }[] | undefined {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 2);
  if (lines.length < 2) return undefined;
  const step = Math.max(4, Math.floor(durationSec / lines.length));
  return lines.map((line, index) => ({ at: index * step, text: line }));
}

function articleToMedia(raw: unknown, index: number): MediaItem {
  const record = asRecord(raw) ?? {};
  const title = pickString(record.judul, record.title, record.name, `StikerNews ${index + 1}`);
  const body = stripHtml(
    pickString(
      record.isi,
      record.content,
      record.description,
      record.synopsis,
      record.ringkasan,
      record.text
    )
  );
  const audio = pickString(
    record.audio_url,
    record.podcast_url,
    record.url_audio,
    record.audioUrl,
    record.audio,
    record.urlAudio,
    record.src
  );
  const thumbnail = pickString(record.gambar_url, record.img_url, record.thumbnail, record.imageUrl);
  const durationSec = toDurationSec(
    record.duration ?? record.durasi ?? record.duration_sec ?? record.durationSec,
    180
  );
  const rawCategory = pickString(record.category, record.kategori, record.channel, record.newsChannel);
  const category = rawCategory
    ? rawCategory.toLowerCase().startsWith('stikernews')
      ? rawCategory
      : `StikerNews · ${rawCategory}`
    : 'StikerNews';

  return {
    id: pickString(record.id_lonceng, record.id, record.news_id, record.id_news, record.slug, `news-${index + 1}`),
    title,
    description: body,
    summary: body,
    thumbnail,
    imageUrl: thumbnail,
    audioUrl: audio,
    podcastUrl: pickString(record.podcast_url),
    channelId: record.channel != null ? String(record.channel) : undefined,
    createdAt: pickString(record.waktu, record.datetime) || undefined,
    synopsis: body || title,
    category,
    duration: formatDuration(durationSec),
    durationSec,
    badge: pickString(record.badge, record.label, 'STIKERNEWS'),
    meta: pickString(record.meta, record.usia, record.age, 'Artikel Audio'),
    kind: 'news',
    theme: NEWS_THEMES[index % NEWS_THEMES.length],
    podcastText: body || title,
    src: audio || undefined,
    belajar: buildLearnExtras(record, title, body || title)
  };
}

function songToMedia(raw: unknown, index: number): MediaItem {
  const record = asRecord(raw) ?? {};
  const title = pickString(record.judul, record.title, record.name, `Lagu Edukasi ${index + 1}`);
  const body = stripHtml(
    pickString(record.isi, record.content, record.description, record.lyrics, record.lirik)
  );
  const audio = pickString(
    record.url_audio,
    record.audio_url,
    record.audioUrl,
    record.audio,
    record.urlAudio,
    record.src
  );
  const thumbnail = pickString(record.img_url, record.gambar_url, record.thumbnail, record.imageUrl);
  const durationSec = toDurationSec(
    record.duration ?? record.durasi ?? record.duration_sec ?? record.durationSec,
    180
  );

  const rawId = pickString(record.id_lonceng, record.id, record.song_id, record.id_song, record.slug);
  const level = audio.includes('/SD/')
    ? 'SD'
    : audio.includes('/SMP/')
      ? 'SMP'
      : audio.includes('/SMA/')
        ? 'SMA'
        : 'Umum';

  return {
    id: rawId ? `song-${rawId}` : `song-${index + 1}`,
    title,
    description: body,
    summary: body,
    thumbnail,
    imageUrl: thumbnail,
    audioUrl: audio,
    level,
    podcastUrl: pickString(record.podcast_url),
    channelId: record.channel != null ? String(record.channel) : undefined,
    createdAt: pickString(record.waktu, record.datetime) || undefined,
    belajar: buildLearnExtras(record, title, body || title),
    synopsis: body || `Lagu edukasi "${title}" untuk keluarga.`,
    category: 'Lagu Edukasi',
    duration: formatDuration(durationSec),
    durationSec,
    badge: `LAGU EDUKASI · ${level}`,
    meta: level,
    kind: 'song',
    theme: SONG_THEMES[index % SONG_THEMES.length],
    podcastText: body || title,
    lyrics: body ? lyricsFromText(body, durationSec) : undefined,
    src: audio || undefined
  };
}

function chunk<T>(items: T[], size: number): T[][] {
  const groups: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    groups.push(items.slice(index, index + size));
  }
  return groups;
}

/**
 * Ambil bundle StikerNews + EdukasiSongs untuk satu channel dan normalisasi
 * menjadi MediaItem/ContentRowData yang siap dipakai UI.
 */
export async function fetchStikerNewsBundle(
  channelId: string,
  lastid = 0
): Promise<StikerNewsBundle> {
  const payload = await fetchWithAuth<unknown>('/v1/getStikernews', {
    jenis: 2,
    lastid,
    news: 1,
    newsChannel: channelId,
    filter: ''
  });

  const first = unwrapData(payload);
  const firstRecord = asRecord(first);
  const hasBundleKeys =
    firstRecord !== null &&
    ['stikernews', 'news', 'articles', 'edukasiSongs', 'songs', 'items', 'posts'].some(
      (key) => key in firstRecord
    );
  const data = firstRecord && !hasBundleKeys && 'data' in firstRecord ? firstRecord.data : first;
  const newsRaw = pickArray(data, [
    'stikernews',
    'stikerNews',
    'news',
    'articles',
    'items',
    'posts',
    'data'
  ]);
  // EKSKLUSIF res.edukasiSongs — API produksi mengirim `data` sebagai array artikel
  // dan `edukasiSongs` di root respons; cari juga di nested data bila tersedia.
  const songKeys = ['edukasiSongs', 'edukasi_songs', 'edukasiSong', 'songs', 'lagu', 'laguEdukasi'];
  let songsRaw = pickArray(data, songKeys);
  if (songsRaw.length === 0 && firstRecord) {
    const nested = asRecord(firstRecord.data) ?? asRecord(asRecord(first)?.data);
    if (nested) songsRaw = pickArray(nested, songKeys);
  }
  if (songsRaw.length === 0) {
    const rootRecord = asRecord(payload);
    if (rootRecord) songsRaw = pickArray(rootRecord, songKeys);
  }
  // Guard kebocoran: array lagu tidak boleh merupakan array artikel yang sama.
  if (songsRaw.length > 0 && songsRaw === (newsRaw as unknown)) songsRaw = [];

  const news = newsRaw.map(articleToMedia);
  const mappedSongs = songsRaw.map(songToMedia);
  // Intro jingle (id === 2) ditaruh di akhir daftar lagu utama.
  const songs = [...mappedSongs.filter((s) => s.id !== 'song-2'), ...mappedSongs.filter((s) => s.id === 'song-2')];

  const newsRows: ContentRowData[] = news.length
    ? [
        {
          id: 'news-api',
          title: 'StikerNews Terbaru',
          subtitle: 'Artikel audio dari channel ClassOS',
          items: news
        }
      ]
    : [];

  // Tanpa limit 5: satu baris per jenjang (SMA/SMP/SD/Umum), isi penuh.
  const songRows: ContentRowData[] = (['SMA', 'SMP', 'SD', 'Umum'] as const)
    .map((level, index) => ({
      id: `songs-api-${level.toLowerCase()}`,
      title: `Lagu Edukasi ${level}`,
      subtitle: 'Audio asli dari ClassOS · fallback lokal bila kosong',
      items: songs.filter((s) => (s.level ?? 'Umum') === level)
    }))
    .filter((row) => row.items.length > 0)
    .map((row, index) => (index === 0 ? { ...row, title: 'Lagu Edukasi Terbaru' } : row));

  return { channelId, news, songs, newsRows, songRows };
}

// ---------------------------------------------------------------------------
// Official StikerNews API surface (W13-PROD-SYNC)
// ---------------------------------------------------------------------------
export const StikerNewsApiError = ClassosApiError;

/** Login resmi: `login(token)` → tukar site token via /v1/login dan simpan access token di memori. */
export async function login(token: string): Promise<AuthTokens> {
  const trimmed = (token ?? '').trim();
  if (!trimmed) throw new ClassosApiError('Token sekolah kosong — login StikerNews dilewati.');
  return loginWithSiteToken(trimmed);
}

/** Ambil channel, hanya `category === 2`. */
export async function fetchChannels(): Promise<StikerNewsChannel[]> {
  const channels = await fetchStudentChannels();
  return channels.map((c) => ({
    ...c,
    category: Number((c.raw as any)?.category ?? (c.raw as any)?.kategori ?? 2)
  }));
}

/** `fetchLoncengWithLink({ id_user, newsChannel })` → map `data` + `edukasiSongs`. */
export async function fetchLoncengWithLink(params: {
  id_user: number;
  jenis?: number;
  lastid?: number;
  news?: number;
  newsChannel: string;
}): Promise<LoncengResult> {
  const rawPayload = await fetchWithAuth<unknown>('/v1/getStikernews', {
    jenis: params.jenis ?? 2,
    lastid: params.lastid ?? 0,
    news: params.news ?? 1,
    newsChannel: params.newsChannel,
    filter: ''
  });

  const bundle = await fetchStikerNewsBundle(params.newsChannel, params.lastid ?? 0);
  // Preserve raw edukasiSongs from the root API response
  const rawSongs = asRecord(rawPayload)?.edukasiSongs ?? asRecord(asRecord(rawPayload)?.data)?.edukasiSongs;
  return { ...bundle, data: bundle.news, edukasiSongs: rawSongs ?? bundle.songs };
}

export const stikernewsApi = { login, fetchChannels, fetchLoncengWithLink, hasSiteToken };
export default stikernewsApi;
