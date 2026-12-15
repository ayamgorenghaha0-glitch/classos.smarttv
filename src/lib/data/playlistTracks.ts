import {
  newsEpisodes,
  songItems,
  learnRecs,
  learnContinue,
  storyItems,
  storyPicks,
  storySerials,
  playlistFavorites,
  playlistLatest,
  playlistMixed,
  type PlaylistEntry
} from './menuContent';
import { songSources, songCues } from './songSources';
import { parseDurationSec, type TrackSource } from '../stores/player.svelte';

/** Payload preview playlist untuk modal detail (App -> PlaylistModal). */
export interface PlaylistPreview {
  entry: PlaylistEntry;
  tracks: TrackSource[];
}

function newsQueue(p: PlaylistEntry): TrackSource[] {
  return newsEpisodes.map((ep, i) => ({
    id: `${p.id}-n${i}`,
    kind: 'news',
    title: ep.title,
    subtitle: `${p.title} · ${ep.topic}`,
    category: `StikerNews · ${ep.topic} · Usia ${ep.age}`,
    duration: parseDurationSec(ep.duration),
    icon: ep.icon,
    gradient: ep.gradient,
    description: `Tahukah kamu tentang ${ep.title}? ${ep.topic} seru untuk anak usia ${ep.age} tahun — penjelasan singkat penuh fakta yang mudah dipahami seluruh keluarga.`
  }));
}

function songQueue(p: PlaylistEntry): TrackSource[] {
  return songItems.map((s) => {
    const src = songSources[s.id];
    return {
      id: `${p.id}-${s.id}`,
      kind: 'song',
      title: s.title,
      subtitle: `${p.title} · ${s.artist}`,
      category: 'Lagu Edukasi',
      duration: src?.duration ?? parseDurationSec(s.duration),
      src: src?.src,
      icon: s.icon,
      gradient: s.gradient,
      lyrics: songCues[s.id] ?? []
    };
  });
}

function learnQueue(p: PlaylistEntry): TrackSource[] {
  const recs = [...learnRecs, ...learnContinue];
  return recs.map((r, i) => ({
    id: `${p.id}-l${i}`,
    kind: 'news',
    title: r.title,
    subtitle: `${p.title} · ${'meta' in r ? r.meta : r.label}`,
    category: `Belajar · ${'meta' in r ? r.meta : r.label}`,
    duration: 150,
    icon: r.icon,
    gradient: r.gradient,
    description: r.desc
  }));
}

function characterQueue(p: PlaylistEntry): TrackSource[] {
  return [...storyItems, ...storyPicks, ...storySerials].map((s, i) => ({
    id: `${p.id}-c${i}`,
    kind: 'news',
    title: s.title,
    subtitle: `${p.title} · Pesan moral: ${s.moral}`,
    category: `Karakter & Habit · ${s.moral}`,
    duration: parseDurationSec(s.duration),
    icon: s.icon,
    gradient: s.gradient,
    description: `Cerita ${s.title} mengajarkan pesan moral ${s.moral} — dongeng animasi pendek yang seru ditonton bersama seluruh keluarga.`
  }));
}

/** Trek playable sebuah playlist berdasarkan sumbernya (StikerNews/Lagu/Belajar/Karakter). */
export function playlistQueue(entry: PlaylistEntry): TrackSource[] {
  switch (entry.source) {
    case 'StikerNews':
      return newsQueue(entry);
    case 'Lagu Edukasi':
      return songQueue(entry);
    case 'Belajar':
      return learnQueue(entry);
    case 'Karakter':
      return characterQueue(entry);
    default:
      return [];
  }
}

/** Semua trek playlist gratis, berurutan sesuai daftar (Favorit -> Terbaru -> Campuran). */
export function sequentialQueue(): TrackSource[] {
  return [playlistFavorites, playlistLatest, playlistMixed]
    .flat()
    .filter((p) => !p.locked)
    .flatMap(playlistQueue);
}

/** Salinan acak dari antrean berurutan. */
export function shuffledQueue(): TrackSource[] {
  const q = sequentialQueue();
  for (let i = q.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [q[i], q[j]] = [q[j], q[i]];
  }
  return q;
}
