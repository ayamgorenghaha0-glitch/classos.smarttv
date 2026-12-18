<script lang="ts">
  import Icon from './Icon.svelte';
  import SectionHead from './SectionHead.svelte';
  import { focusable } from '../nav/focusable';
  import { player, fmtTime, type TrackSource } from '../stores/player.svelte';
  import { savedItemImage, savedPlaylist, type SavedPlaylistItem } from '../stores/playlist.svelte';
  const imgOf = (p?: SavedPlaylistItem | null): string => (p ? savedItemImage(p) : '');
  import {
    playlistQueue,
    sequentialQueue,
    shuffledQueue,
    type PlaylistPreview
  } from '../data/playlistTracks';
  import { playlistFavorites, playlistLatest, playlistMixed } from '../data/menuContent';
  import type { PlaylistEntry } from '../data/menuContent';
  import type { IconName } from '../icons';

  interface Props {
    onaction: (message: string) => void;
    onopen: (detail: {
      title: string;
      meta?: string;
      body?: string;
      icon?: IconName;
      gradient?: string;
      imageUrl?: string;
      primaryLabel?: string;
      action?: string;
      playlist?: PlaylistPreview;
      track?: TrackSource;
    }) => void;
  }
  let { onaction, onopen }: Props = $props();

  const totalCount = playlistFavorites.length + playlistLatest.length + playlistMixed.length;
  const freeCount = [playlistFavorites, playlistLatest, playlistMixed]
    .flat()
    .filter((p) => !p.locked).length;

  /** Buka popup preview playlist (semua kartu, termasuk yang terkunci). */
  function preview(p: PlaylistEntry): void {
    onopen({
      title: p.title,
      meta: `${p.source} · ${p.meta} · ${p.duration}`,
      icon: p.icon,
      gradient: p.gradient,
      playlist: { entry: p, tracks: playlistQueue(p) }
    });
  }

  /** Buka detail item tersimpan — langsung playable lewat tombol Putar. */
  function openSaved(item: SavedPlaylistItem): void {
    onopen({
      title: item.title,
      meta: `${item.category} · ${fmtTime(item.durationSec)}`,
      icon: item.icon,
      gradient: item.gradient,
      imageUrl: imgOf(item) || undefined,
      track: item.track
    });
  }

  let focusedSavedIdx = $state(0);
  const focusedSaved = $derived(savedPlaylist.items[focusedSavedIdx] ?? savedPlaylist.items[0] ?? null);
  const heroImg = $derived(focusedSaved ? imgOf(focusedSaved) : '');
  function playFocusedSaved(): void {
    if (!focusedSaved) return playAll();
    player.load(focusedSaved.track, true, savedPlaylist.items.map((s) => s.track));
    onaction(`Memutar: ${focusedSaved.title}`);
  }
  function playAll(): void {
    const q = sequentialQueue();
    if (q.length === 0) {
      onaction('Belum ada playlist gratis untuk diputar');
      return;
    }
    player.load(q[0], true, q);
    onaction(`Putar semua playlist berurutan (${q.length} trek)`);
  }

  function playShuffle(): void {
    const q = shuffledQueue();
    if (q.length === 0) {
      onaction('Belum ada playlist gratis untuk diputar');
      return;
    }
    player.load(q[0], true, q);
    onaction(`Mode acak: ${q.length} trek diacak`);
  }
</script>

<section class="view">
  <header class="vhead">
    <div class="vt">
      <h1><Icon name="playlist" size={42} /> Playlist Saya</h1>
      <p>Kurasi keluarga dari StikerNews, Lagu Edukasi, Belajar, dan Karakter.</p>
    </div>
    <span class="chip-free"><Icon name="check" size={22} /> Model Freemium</span>
  </header>

  <div class="herorow">
    <div class="hero-panel">
      <span class="hicon">{#if heroImg}<img src={heroImg} alt={focusedSaved?.title ?? ''} style="width:100%;height:100%;object-fit: contain;border-radius:16px" onerror={(e) => { (e.currentTarget as HTMLElement).style.display = 'none'; }} />{:else}<Icon name={focusedSaved?.icon ?? 'playlist'} size={48} />{/if}</span>
      <span class="hcopy">
        {#if focusedSaved}
          <strong>{focusedSaved.title}</strong>
          <span>{focusedSaved.category} · {fmtTime(focusedSaved.durationSec)} · {savedPlaylist.items.length} tersimpan</span>
        {:else}
          <strong>Putar Semua Berurutan</strong>
          <span>{totalCount} playlist · {freeCount} gratis · {savedPlaylist.items.length} tersimpan</span>
        {/if}
      </span>
      {#if focusedSaved}
        <button class="btn btn-primary" use:focusable={{ zone: 'hero', index: 0, onSelect: playFocusedSaved }}>
          <Icon name="play" size={26} /> Putar Audio
        </button>
        <button class="btn btn-ghost" use:focusable={{ zone: 'hero', index: 1, onSelect: () => focusedSaved && openSaved(focusedSaved) }}>
          <Icon name="check" size={24} /> Di Playlist
        </button>
        <button class="btn btn-ghost" use:focusable={{ zone: 'hero', index: 2, onSelect: () => focusedSaved && openSaved(focusedSaved) }}>
          <Icon name="audio" size={24} /> Detail
        </button>
      {:else}
        <button class="btn btn-ghost" use:focusable={{ zone: 'hero', index: 1, onSelect: playShuffle }}>
          <Icon name="audio" size={24} /> Acak
        </button>
        <button class="btn btn-primary" use:focusable={{ zone: 'hero', index: 0, onSelect: playAll }}>
          <Icon name="play" size={26} /> Putar Semua Berurutan
        </button>
      {/if}
    </div>
  </div>

  {#if savedPlaylist.items.length > 0}
    <div class="block">
      <SectionHead icon="check" title="Playlist Pilihan Saya" sub="Lagu dan konten yang baru saja Anda simpan" tone="#4ade80" />
      <div class="row">
        {#each savedPlaylist.items as p, i (p.id)}
          <button
            class="pcard"
            class:hero-synced={focusedSaved?.id === p.id}
            style:background={p.gradient ?? 'linear-gradient(140deg,#1b2260,#121c4d)'}
            use:focusable={{ zone: 'saved', index: i, onSelect: () => openSaved(p) }}
            onmouseenter={() => (focusedSavedIdx = i)}
            onfocusin={() => (focusedSavedIdx = i)}
          >
            <span class="pthumb">{#if imgOf(p)}<img src={imgOf(p)} alt={p.title} style="width:100%;height:100%;object-fit: contain;border-radius:14px" onerror={(e) => { (e.currentTarget as HTMLElement).style.display = 'none'; }} />{:else}<Icon name={p.icon ?? 'playlist'} size={36} strokeWidth={1.6} />{/if}</span>
            <span class="ptext">
              <strong>{p.title}</strong>
              <span>{p.category} · {fmtTime(p.durationSec)}</span>
            </span>
            <span class="pplay"><Icon name="play" size={22} /></span>
          </button>
        {/each}
      </div>
    </div>
  {/if}

  <div class="block">
    <SectionHead icon="star" title="Favorit Keluarga" sub="Playlist yang paling sering diputar" tone="#facc15" />
    <div class="row">
      {#each playlistFavorites as p, i (p.id)}
        <button
          class="pcard"
          style:background={p.gradient}
          use:focusable={{ zone: 'category', index: i, onSelect: () => preview(p) }}
        >
          <span class="pthumb"><Icon name={p.icon} size={36} strokeWidth={1.6} /></span>
          <span class="ptext">
            <strong>{p.title}</strong>
            <span>{p.source} · {p.meta} · {p.duration}</span>
          </span>
          {#if p.locked}
            <span class="plock"><Icon name="lock" size={20} /> Login Akun</span>
          {:else}
            <span class="pplay"><Icon name="play" size={22} /></span>
          {/if}
        </button>
      {/each}
    </div>
  </div>

  <div class="block">
    <SectionHead icon="clock" title="Terbaru Ditambahkan" sub="Konten baru dari semua menu" tone="#5eead4" />
    <div class="row">
      {#each playlistLatest as p, i (p.id)}
        <button
          class="pcard"
          style:background={p.gradient}
          use:focusable={{ zone: 'news', index: i, onSelect: () => preview(p) }}
        >
          <span class="pthumb"><Icon name={p.icon} size={36} strokeWidth={1.6} /></span>
          <span class="ptext">
            <strong>{p.title}</strong>
            <span>{p.source} · {p.meta} · {p.duration}</span>
          </span>
          {#if p.locked}
            <span class="plock"><Icon name="lock" size={20} /> Login Akun</span>
          {:else}
            <span class="pplay"><Icon name="play" size={22} /></span>
          {/if}
        </button>
      {/each}
    </div>
  </div>

  <div class="block">
    <SectionHead icon="playlist" title="Koleksi Campuran" sub="Gabungan materi dari semua menu" tone="#a78bfa" />
    <div class="row">
      {#each playlistMixed as p, i (p.id)}
        <button
          class="pcard"
          style:background={p.gradient}
          use:focusable={{ zone: 'playlist', index: i, onSelect: () => preview(p) }}
        >
          <span class="pthumb"><Icon name={p.icon} size={36} strokeWidth={1.6} /></span>
          <span class="ptext">
            <strong>{p.title}</strong>
            <span>{p.source} · {p.meta} · {p.duration}</span>
          </span>
          {#if p.locked}
            <span class="plock"><Icon name="lock" size={20} /> Login Akun</span>
          {:else}
            <span class="pplay"><Icon name="play" size={22} /></span>
          {/if}
        </button>
      {/each}
    </div>
  </div>
</section>

<style>
  .view {
    display: flex;
    flex-direction: column;
    gap: 28px;
    padding: 4px 6px 120px 2px;
  }
  .vhead {
    display: grid;
    grid-template-columns: 1fr auto;
    grid-column-gap: 24px;
    align-items: center;
  }
  .vt h1 {
    font-size: 42px;
    font-weight: 800;
    display: inline-grid;
    grid-auto-flow: column;
    grid-column-gap: 16px;
    align-items: center;
  }
  .vt p {
    margin-top: 4px;
    font-size: 19px;
    font-weight: 500;
    color: var(--muted);
  }
  .chip-free {
    height: 46px;
    padding: 0 22px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    grid-column-gap: 10px;
    font-size: 18px;
    font-weight: 700;
    color: #fde68a;
    background: rgba(180, 83, 9, 0.45);
    border: 2px solid rgba(251, 191, 36, 0.6);
  }

  .herorow {
    display: grid;
    min-height: 120px;
  }
  .hero-panel {
    width: 100%;
    border-radius: 20px;
    padding: 18px 24px;
    display: grid;
    grid-template-columns: auto 1fr auto auto;
    grid-column-gap: 18px;
    align-items: center;
    background: linear-gradient(120deg, rgba(124, 58, 237, 0.55), rgba(236, 72, 153, 0.35));
    border: 2px solid rgba(168, 85, 247, 0.55);
  }
  .hicon {
    width: 66px;
    height: 66px;
    border-radius: 16px;
    display: grid;
    place-items: center;
    background: rgba(8, 13, 36, 0.45);
    color: #e9d5ff;
  }
  .hcopy {
    display: grid;
    justify-items: start;
    grid-row-gap: 4px;
  }
  .hcopy strong {
    font-size: 24px;
    font-weight: 800;
  }
  .hcopy span {
    font-size: 18px;
    font-weight: 600;
    color: #e4e8ff;
  }

  .block {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .row {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 20px;
  }
  .pcard {
    min-height: 178px;
    border-radius: 18px;
    padding: 18px 20px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    align-items: flex-start;
    gap: 12px;
    border: 2px solid rgba(255, 255, 255, 0.14);
    text-align: left;
  }
  .pthumb {
    width: 52px;
    height: 52px;
    border-radius: 14px;
    display: grid;
    place-items: center;
    background: rgba(8, 13, 36, 0.4);
    color: #fff;
    flex-shrink: 0;
    overflow: hidden;
  }
  .ptext {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    width: 100%;
    min-width: 0;
  }
  .ptext strong {
    font-size: 19px;
    line-height: 1.25;
    font-weight: 700;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .ptext span {
    font-size: 14.5px;
    font-weight: 500;
    color: #dfe3ff;
    line-height: 1.3;
  }
  .plock {
    height: 34px;
    padding: 0 12px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    grid-column-gap: 7px;
    font-size: 14.5px;
    font-weight: 800;
    color: #fde68a;
    background: rgba(8, 13, 36, 0.55);
    border: 2px solid rgba(250, 204, 21, 0.6);
    flex-shrink: 0;
  }
  .pplay {
    width: 42px;
    height: 42px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: rgba(8, 13, 36, 0.45);
    border: 2px solid rgba(255, 255, 255, 0.6);
    flex-shrink: 0;
  }
</style>
