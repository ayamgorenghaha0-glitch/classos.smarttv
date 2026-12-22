import { MENU_CATALOG } from '../data/mockContent';
import { loadTeacherSession } from '../services/teacherLibrary';
import {
  fetchChannels,
  fetchLoncengWithLink,
  login,
  type LoncengResult,
  type StikerNewsChannel
} from '../services/stikernewsApi';

type StikerNewsBundle = LoncengResult;
import type { ContentRowData, MediaItem, MenuId } from '../types';

type CatalogMenu = Exclude<MenuId, 'settings'>;

export interface ContentStatus {
  loading: boolean;
  source: 'dummy' | 'api';
  error: string | null;
}

/**
 * Sumber data katalog reaktif untuk seluruh UI.
 * Nilai awal = dummy lokal, lalu ditimpa sebagian saat API ClassOS berhasil.
 */
export const contentCatalog = $state<Record<CatalogMenu, ContentRowData[]>>({
  ...MENU_CATALOG
});

export const contentStatus = $state<ContentStatus>({
  loading: false,
  source: 'dummy',
  error: null
});

/** Pagination StikerNews berbasis `lastid` (`id_lonceng` terakhir) + multi-channel. */
export const newsPager = $state<{
  channels: StikerNewsChannel[];
  activeChannelId: string | null;
  lastId: number;
  hasMore: boolean;
  loadingMore: boolean;
}>({
  channels: [],
  activeChannelId: null,
  lastId: 0,
  hasMore: true,
  loadingMore: false
});

/**
 * Isi murni & terpisah — JANGAN digabung:
 * - `stikernewsItems` ← eksklusif `res.data` (via bundle.news), id `sn-<id_lonceng>`
 * - `laguItems` ← eksklusif `res.edukasiSongs` (via bundle.songs), id `song-<id>`
 * `res.combinedAdsEdu` diabaikan sepenuhnya agar iklan tidak bocor ke rak konten.
 */
export const stikernewsItems = $state<MediaItem[]>([]);
export const laguItems = $state<MediaItem[]>([]);

function withPrefix(item: MediaItem, prefix: 'sn-' | 'song-'): MediaItem {
  const raw = item.id.startsWith(prefix)
    ? item.id.slice(prefix.length)
    : item.id.replace(/^(sn-|song-)/, '');
  return { ...item, id: `${prefix}${raw}` };
}

/** Riwayat continue-watching: hanya ID (`sn-`/`song-`) yang ada di item API aktif. */
function purgedHistory(): MediaItem[] {
  const active = new Map<string, MediaItem>();
  for (const item of [...stikernewsItems, ...laguItems]) active.set(item.id, item);
  const keys = ['continueWatching', 'classos-history', 'history', 'continue-watching'];
  const found: MediaItem[] = [];
  for (const key of keys) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) continue;
      for (const entry of parsed) {
        const id = (entry as { id?: unknown })?.id;
        if (typeof id === 'string' && active.has(id)) found.push(active.get(id)!);
      }
    } catch { /* riwayat rusak → abaikan */ }
  }
  return uniqueById(found);
}

let loadPromise: Promise<void> | null = null;

/** Site token dari parameter/env, fallback ke sesi guru yang sudah tersimpan. */
function resolveSiteToken(override?: string): string {
  const preferred = (override ?? '').trim() || (import.meta.env.VITE_SITE_TOKEN ?? '').trim();
  if (preferred) return preferred;
  try {
    return (loadTeacherSession()?.siteToken ?? '').trim();
  } catch {
    return '';
  }
}

function uniqueById(items: MediaItem[]): MediaItem[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

function mergeHome(rows: ContentRowData[], bundle: StikerNewsBundle): ContentRowData[] {
  // Baris StikerNews HANYA dari stikernewsItems; baris Lagu HANYA dari laguItems.
  const news = stikernewsItems.length > 0 ? stikernewsItems : bundle.news;
  const songs = laguItems.length > 0 ? laguItems : bundle.songs;

  return rows.map((row) => {
    if (row.id === 'home-stikernews' && news.length > 0) {
      return { ...row, items: news };
    }

    if (row.id === 'home-continue') {
      // Purge stale history: hanya item API aktif; kosong → 4 pertama stikernewsItems.
      const history = purgedHistory();
      const items = history.length > 0 ? history : news.slice(0, 4);
      if (items.length === 0) return row;
      return { ...row, items };
    }

    if (row.id === 'home-songs-learn' && songs.length > 0) {
      return { ...row, items: songs };
    }

    return row;
  });
}

/** Ambil satu batch StikerNews; `reset=false` → append dedup + majukan `lastId`. */
async function fetchBatch(channelId: string, channelName: string, reset: boolean): Promise<StikerNewsBundle> {
  const bundle = await fetchLoncengWithLink({
    id_user: 0,
    jenis: 2,
    lastid: reset ? 0 : newsPager.lastId,
    news: 1,
    newsChannel: channelId
  });

  const last = bundle.news[bundle.news.length - 1];
  const parsed = last ? Number.parseInt(last.id, 10) : NaN;
  if (Number.isFinite(parsed)) newsPager.lastId = parsed;
  if (bundle.news.length === 0) newsPager.hasMore = false;

  const existingNews = reset ? [] : stikernewsItems;
  const mergedNews = uniqueById([...existingNews, ...bundle.news.map((i) => withPrefix(i, 'sn-'))]);
  stikernewsItems.splice(0, stikernewsItems.length, ...mergedNews);
  // Lagu eksklusif dari raw.edukasiSongs yang sudah dipetakan oleh fetchLoncengWithLink.
  // Jika raw.edukasiSongs tersedia, gunakan untuk mapping; fallback ke bundle.songs.
  const raw = bundle as unknown as { edukasiSongs?: unknown[] };
  const songsSource = Array.isArray(raw?.edukasiSongs) ? raw.edukasiSongs : bundle.songs;
  if (songsSource.length > 0) {
    const mappedSongs = songsSource.map((entry, idx) => {
      const s = entry as Record<string, unknown>;
      const rawSongId = String(s.id ?? s.id_lonceng ?? '');
      const base = bundle.songs.find(
        (b) => b.id.replace(/^(sn-|song-)/, '') === rawSongId
      ) ?? bundle.songs[idx];
      const audioUrl = String(s.url_audio ?? s.audioUrl ?? base?.audioUrl ?? base?.src ?? '');
      const level = /SMA/i.test(audioUrl)
        ? 'SMA'
        : /SMP/i.test(audioUrl)
          ? 'SMP'
          : /SD/i.test(audioUrl)
            ? 'SD'
            : (typeof s.level === 'string' ? s.level : (base?.level ?? 'Umum'));
      const judul = String(s.judul ?? s.title ?? base?.title ?? '').trim();
      const isi = String(s.isi ?? s.description ?? s.synopsis ?? base?.description ?? base?.synopsis ?? '').trim();
      return {
        ...(base ?? {}),
        id: `song-${String(s.id ?? base?.id ?? idx).replace(/^(sn-|song-)/, '')}`,
        title: judul,
        description: isi,
        synopsis: isi || base?.synopsis || '',
        thumbnail: (typeof s.img_url === 'string' ? s.img_url : (typeof s.gambar_url === 'string' ? s.gambar_url : (s.thumbnail as string | undefined))) ?? base?.thumbnail,
        imageUrl: (typeof s.img_url === 'string' ? s.img_url : (typeof s.gambar_url === 'string' ? s.gambar_url : undefined)) ?? base?.imageUrl ?? base?.thumbnail,
        audioUrl,
        src: audioUrl || base?.src,
        level,
        meta: level,
        category: base?.category ?? 'Lagu Edukasi',
        duration: base?.duration ?? '',
        durationSec: base?.durationSec ?? 0,
        kind: base?.kind ?? 'song',
        theme: base?.theme ?? {
          icon: 'music',
          gradient: 'linear-gradient(135deg,#7c3aed,#2563eb)',
          accent: '#c084fc',
          secondary: '#f472b6',
          pattern: 'notes'
        }
      } as unknown as MediaItem;
    });
    // Timpa penuh (bukan append) agar lagu dummy tak pernah menimpa data asli.
    laguItems.splice(0, laguItems.length, ...uniqueById(mappedSongs));
  }

  if (mergedNews.length > 0) {
    contentCatalog.news = [
      {
        id: 'news-api',
        title: `StikerNews · ${channelName}`,
        subtitle: 'Artikel audio terbaru dari ClassOS',
        items: mergedNews
      }
    ];
  }

  // Katalog lagu HANYA dari laguItems (res.edukasiSongs), tanpa limit 5,
  // dikelompokkan per jenjang; baris pertama = "Lagu Edukasi Terbaru".
  if (laguItems.length > 0) {
    contentCatalog.songs = (['SMA', 'SMP', 'SD', 'Umum'] as const)
      .map((level) => ({
        id: `songs-api-${level.toLowerCase()}`,
        title: `Lagu Edukasi ${level}`,
        subtitle: 'Audio asli dari ClassOS · hanya dari res.edukasiSongs',
        items: laguItems.filter((i) => (i.level ?? i.meta ?? 'Umum') === level)
      }))
      .filter((row) => row.items.length > 0)
      .map((row, idx) => (idx === 0 ? { ...row, title: 'Lagu Edukasi Terbaru' } : row));
  }

  if (reset) {
    // Karakter & Habit ← lagu/artikel API bertema karakter (fallback: lagu edukasi).
    const charRe = /karakter|moral|habit|kebiasaan|budi|sopan|disiplin|jujur|tanggung|peduli|gotong/i;
    const charPool = laguItems.filter((item) =>
      charRe.test(`${item.title} ${item.description ?? ''} ${item.category}`)
    );
    const charItems = charPool.length > 0 ? charPool : laguItems;
    if (charItems.length > 0) {
      contentCatalog.character = [
        {
          id: 'character-api',
          title: 'Karakter & Habit dari ClassOS',
          subtitle: 'Cerita & lagu bertema nilai karakter dari API',
          items: charItems
        }
      ];
    }
  }

  contentCatalog.home = mergeHome(contentCatalog.home, { ...bundle, news: mergedNews.length ? mergedNews : bundle.news });
  return bundle;
}

/** Ambil 20 item berikutnya via `lastid`. No-op bila token kosong / sudah habis / sedang memuat. */
export async function loadMoreStikernews(): Promise<void> {
  if (newsPager.loadingMore || !newsPager.hasMore || !newsPager.activeChannelId) return;
  if (!resolveSiteToken()) return;
  const channel = newsPager.channels.find((c) => c.id === newsPager.activeChannelId);
  if (!channel) return;
  newsPager.loadingMore = true;
  try {
    await fetchBatch(channel.id, channel.name, false);
  } catch (error) {
    console.warn('[ClassOS] loadMoreStikernews gagal:', error);
  } finally {
    newsPager.loadingMore = false;
  }
}

/** Ganti channel aktif (reset pagination) lalu muat batch pertama channel tsb. */
export async function selectChannel(channelId: string): Promise<void> {
  const token = resolveSiteToken();
  if (!token) return;
  const channel = newsPager.channels.find((c) => c.id === channelId);
  if (!channel) return;
  newsPager.activeChannelId = channelId;
  newsPager.lastId = 0;
  newsPager.hasMore = true;
  contentStatus.loading = true;
  try {
    await login(token);
    await fetchBatch(channel.id, channel.name, true);
    contentStatus.source = 'api';
    contentStatus.error = null;
  } catch (error) {
    contentStatus.error = error instanceof Error ? error.message : String(error);
    console.warn('[ClassOS] selectChannel gagal:', error);
  } finally {
    contentStatus.loading = false;
  }
}

/**
 * Muat konten dari API ClassOS. Aman dipanggil kapan saja:
 * token kosong / offline / CORS / 4xx / 5xx → dummy lokal tetap dipakai.
 */
export async function initContentFromApi(siteToken?: string): Promise<void> {
  if (loadPromise) return loadPromise;
  const token = resolveSiteToken(siteToken);
  if (!token) {
    console.info('[ClassOS] VITE_SITE_TOKEN belum diisi — memakai data dummy lokal.');
    return;
  }

  contentStatus.loading = true;

  loadPromise = (async () => {
    try {
      await login(token);
      const channels = (await fetchChannels()).filter((c) => Number((c as any).category ?? 2) === 2);
      const channel = channels[0];
      if (!channel) {
        throw new Error('Channel StikerNews kategori 2 tidak ditemukan.');
      }

      newsPager.channels = channels;
      newsPager.activeChannelId = channel.id;
      const bundle = await fetchBatch(channel.id, channel.name, true);
      if (bundle.news.length === 0 && bundle.songs.length === 0) {
        throw new Error('Respons API tidak memuat artikel maupun lagu.');
      }

      contentStatus.source = 'api';
      contentStatus.error = null;
      console.info(
        `[ClassOS] Konten API dimuat: ${bundle.news.length} artikel, ${laguItems.length} lagu.`
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      contentStatus.source = 'dummy';
      contentStatus.error = message;
      console.warn(`[ClassOS] Gagal memuat API — fallback dummy lokal: ${message}`);
    } finally {
      contentStatus.loading = false;
      loadPromise = null;
    }
  })();

  return loadPromise;
}

/** Alias kompatibilitas pemanggil lama. */
export const loadContentFromApi = initContentFromApi;
