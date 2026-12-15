import type { IconName } from '../icons';
import { fmtTime, type TrackSource } from './player.svelte';

/** Baris lirik tersinkron (detik) yang ikut tersimpan bersama lagu. */
export interface LyricCue {
  at: number;
  text: string;
}

/**
 * Daftar "Playlist Saya" buatan pengguna: item dari tombol "+ Playlist"
 * (Lagu Edukasi & popup detail). Persisten di localStorage dan selalu
 * membawa TrackSource playable (disintesis bila detail tak punya trek).
 */
export interface SavedPlaylistItem {
  /** Kunci unik toggle: id trek bila ada, jika tidak slug judul. */
  id: string;
  title: string;
  /** Kategori/sumber singkat (meta detail). */
  category: string;
  durationSec: number;
  /** Label durasi, mis. "02:48". */
  duration?: string;
  icon?: IconName;
  gradient?: string;
  imageUrl?: string;
  thumbnail?: string;
  coverUrl?: string;
  image?: string;
  artwork?: string;
  lyrics?: LyricCue[];
  /** Trek playable — diputar dari halaman Playlist Saya. */
  track: TrackSource;
}

/** Data lagu edukasi yang bisa disimpan utuh ke Playlist Saya. */
export interface EduSongInput {
  id: string;
  title: string;
  duration: number;
  gradient?: string;
  icon?: IconName;
  lyrics?: LyricCue[];
  imageUrl?: string;
  src?: string;
  subtitle?: string;
}

/** Objek lagu lengkap untuk savedPlaylist (kategori selalu Lagu Edukasi). */
export function toEduSong(input: EduSongInput): SavedPlaylistItem {
  const lyrics = input.lyrics ?? [];
  const track: TrackSource = {
    id: input.id,
    kind: 'song',
    title: input.title,
    subtitle: input.subtitle,
    category: 'Lagu Edukasi',
    duration: input.duration,
    src: input.src,
    icon: input.icon,
    gradient: input.gradient,
    imageUrl: input.imageUrl,
    lyrics
  };
  return {
    id: input.id,
    title: input.title,
    category: 'Lagu Edukasi',
    durationSec: input.duration,
    duration: fmtTime(input.duration),
    icon: input.icon,
    gradient: input.gradient,
    imageUrl: input.imageUrl,
    lyrics,
    track
  };
}

/** Input longgar untuk membangun item tersimpan dari kartu konten mana pun. */
export interface SavedItemParts {
  /** id eksplisit; default: id trek atau `detail:<judul>`. */
  id?: string;
  title: string;
  category?: string;
  /** Durasi detik; default 150. */
  durationSec?: number;
  /** Label durasi siap tampil (mis. "04:12", "± 5 menit"); default fmtTime. */
  duration?: string;
  icon?: IconName;
  gradient?: string;
  imageUrl?: string;
  thumbnail?: string;
  coverUrl?: string;
  image?: string;
  artwork?: string;
  description?: string;
  /** Trek playable asli; bila diisi, dipakai apa adanya. */
  track?: TrackSource;
}

/** Builder generik: kartu konten -> SavedPlaylistItem (trek disintesis bila perlu). */
export const savedItemImage = (s: {imageUrl?:string;thumbnail?:string;coverUrl?:string;image?:string;artwork?:string;track?:TrackSource}): string =>
  s.thumbnail || s.coverUrl || s.image || s.artwork || s.imageUrl || s.track?.thumbnail || s.track?.coverUrl || s.track?.image || s.track?.artwork || s.track?.imageUrl || '';

/** Fallback untuk item lama localStorage tanpa gambar: lookup katalog by id lalu judul. */
export function resolveSavedImage(s: SavedPlaylistItem, catalog: {id?:string;title?:string;thumbnail?:string;imageUrl?:string;coverUrl?:string;image?:string}[]): string {
  const own = savedItemImage(s); if (own) return own;
  const m = catalog.find(c => c.id === s.id) ?? catalog.find(c => c.title === s.title);
  return m ? (m.thumbnail || m.coverUrl || m.image || m.imageUrl || '') : '';
}

export function toSavedItem(parts: SavedItemParts): SavedPlaylistItem {
  const id = parts.track?.id ?? parts.id ?? `detail:${parts.title}`;
  const img = parts.thumbnail || parts.coverUrl || parts.image || parts.artwork || parts.imageUrl || parts.track?.thumbnail || parts.track?.coverUrl || parts.track?.image || parts.track?.artwork || parts.track?.imageUrl || undefined;
  const track: TrackSource = parts.track ? { ...parts.track, ...(img ? { thumbnail: img, coverUrl: img, image: img, artwork: img, imageUrl: img } : {}) } : {
    id,
    kind: 'news',
    title: parts.title,
    subtitle: parts.category,
    category: parts.category ?? 'Konten',
    duration: parts.durationSec ?? 150,
    icon: parts.icon,
    gradient: parts.gradient,
    imageUrl: img, thumbnail: img, coverUrl: img, image: img, artwork: img,
    description: parts.description
  };
  return {
    id,
    title: parts.title,
    category: parts.category ?? track.category ?? 'Konten',
    durationSec: track.duration,
    duration: parts.duration ?? fmtTime(track.duration),
    icon: parts.icon ?? track.icon,
    gradient: parts.gradient ?? track.gradient,
    imageUrl: img, thumbnail: img, coverUrl: img, image: img, artwork: img,
    lyrics: track.lyrics,
    track
  };
}

const STORAGE_KEY = 'classos.savedPlaylist.v1';

function load(): SavedPlaylistItem[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedPlaylistItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

class SavedPlaylistStore {
  items = $state<SavedPlaylistItem[]>(load());

  has(id: string): boolean {
    return this.items.some((i) => i.id === id);
  }

  /** Toggle lagu edukasi. Mengembalikan true bila lagu kini tersimpan. */
  toggleEdu(input: EduSongInput): boolean {
    return this.toggle(toEduSong(input));
  }

  /** Toggle simpan/hapus. Mengembalikan true bila item kini tersimpan. */
  toggle(item: SavedPlaylistItem): boolean {
    if (this.has(item.id)) {
      this.items = this.items.filter((i) => i.id !== item.id);
      this.persist();
      return false;
    }
    this.items = [item, ...this.items];
    this.persist();
    return true;
  }

  private persist(): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.items));
      }
    } catch {
      /* storage penuh / mode privat: abaikan */
    }
  }
}

export const savedPlaylist = new SavedPlaylistStore();
