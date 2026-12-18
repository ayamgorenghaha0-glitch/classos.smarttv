<script lang="ts">
  import Icon from './Icon.svelte';
  import SavePlaylistButton from './SavePlaylistButton.svelte';
  import { focusable } from '../nav/focusable';
  import { player } from '../audio/player.svelte';
  import { toEduSong, type SavedPlaylistItem } from '../stores/playlist.svelte';
  import { toneStyle } from '../tones';
  import { songCues } from '../data/songSources';
  import type { CharacterItem, MenuId, SongOfDay } from '../types';
  import type { IconName } from '../icons';

  interface Props {
    song: SongOfDay;
    characters: CharacterItem[];
    onaction: (message: string) => void;
    onnavigate: (id: MenuId) => void;
    onopen: (detail: {
      title: string;
      meta?: string;
      body?: string;
      icon?: IconName;
      gradient?: string;
      primaryLabel?: string;
      action?: string;
    }) => void;
  }
  let { song, characters, onaction, onnavigate, onopen }: Props = $props();

  const active = $derived(player.trackId === song.id);
  const playing = $derived(active && player.status === 'playing');
  const progress = $derived(active && player.duration > 0 ? Math.min(100, (player.time / player.duration) * 100) : 0);

  function fmt(sec: number): string {
    const s = Math.max(0, Math.floor(sec));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  const eduSong = $derived<SavedPlaylistItem>(
    toEduSong({
      id: song.id,
      title: song.title,
      subtitle: song.artist,
      duration: song.duration,
      gradient: song.gradient,
      icon: song.icon,
      imageUrl: song.imageUrl,
      src: song.src,
      lyrics: songCues[song.id] ?? []
    })
  );

  function togglePlay(): void {
    if (active) {
      player.toggle();
      return;
    }
    player.load(
      {
        id: song.id,
        kind: 'song',
        title: song.title,
        subtitle: song.artist,
        category: 'Lagu Edukasi',
        src: song.src,
        duration: song.duration,
        icon: song.icon,
        gradient: song.gradient,
        imageUrl: song.imageUrl,
        lyrics: songCues[song.id] ?? []
      },
      true
    );
    onaction(`Memutar: ${song.title}`);
  }
</script>

<div class="row">
  <section class="card song">
    <div class="head">
      <h2><Icon name="music" size={24} /> LAGU EDUKASI HARI INI</h2>
      <button class="more" use:focusable={{ zone: 'category', index: 1, onSelect: () => onnavigate('songs') }}>
        Lihat Semua →
      </button>
    </div>
    <div class="body">
      <div class="cover" style:background={song.gradient}>
        {#if song.imageUrl}
          <img src={song.imageUrl} alt="" />
        {:else}
          <Icon name={song.icon} size={42} strokeWidth={1.6} />
        {/if}
      </div>
      <div class="info">
        <strong>{song.title}</strong>
        <span class="artist">{song.artist}</span>
        <div class="track"><i style:width={`${progress}%`}></i></div>
        <div class="ctl">
          <button
            class="play"
            aria-label={playing ? 'Jeda' : 'Putar'}
            use:focusable={{ zone: 'category', index: 0, onSelect: togglePlay }}
          >
            <Icon name={playing ? 'pause' : 'play'} size={20} strokeWidth={2.4} />
          </button>
          <span class="time">{active ? fmt(player.time) : fmt(song.duration)}</span>
          <SavePlaylistButton item={eduSong} {onaction} zone="category" index={0.5} />
        </div>
      </div>
    </div>
  </section>

  <section class="card chars">
    <div class="head">
      <h2><span class="gold"><Icon name="star" size={24} /></span> KARAKTER & HABIT</h2>
      <button
        class="more"
        use:focusable={{ zone: 'category', index: 2 + characters.length, onSelect: () => onnavigate('character') }}
      >
        Lihat Semua →
      </button>
    </div>
    <div class="grid">
      {#each characters as c, i (c.id)}
        <article
          class="ch"
          use:focusable={{
            zone: 'category',
            index: 2 + i,
            onSelect: () =>
              onopen({
                title: c.title,
                meta: 'Karakter & Habit',
                body: c.description,
                icon: c.icon,
                gradient: toneStyle[c.tone].gradient,
                primaryLabel: 'Mulai Kebiasaan',
                action: `Kebiasaan dipilih: ${c.title}`
              })
          }}
        >
          <button class="ch-open">
            <span class="tile" style:background={toneStyle[c.tone].bg} style:color={toneStyle[c.tone].fg}>
              <Icon name={c.icon} size={30} />
            </span>
            <strong>{c.title}</strong>
            <span class="desc">{c.description}</span>
          </button>
        </article>
      {/each}
    </div>
  </section>
</div>

<style>
  .row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    grid-column-gap: 20px;
  }
  .card {
    padding: 20px 26px;
    border-radius: 16px;
    background: var(--panel);
    border: 1px solid var(--line);
    display: grid;
    grid-template-rows: auto 1fr;
    min-height: 0;
  }
  .head {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  h2 {
    display: flex;
    align-items: center;
    grid-column-gap: 10px;
    font-size: 20px;
    font-weight: 800;
    letter-spacing: 0.6px;
  }
  .gold {
    color: #fbbf24;
    display: grid;
  }
  .more {
    padding: 6px 10px;
    border-radius: 8px;
    font-size: 17px;
    font-weight: 600;
    color: var(--green);
  }

  .body {
    margin-top: 16px;
    display: grid;
    grid-template-columns: 104px 1fr;
    grid-column-gap: 20px;
    align-items: center;
  }
  .cover {
    width: 104px;
    height: 104px;
    border-radius: 12px;
    overflow: hidden;
    display: grid;
    place-items: center;
    color: rgba(255, 255, 255, 0.92);
  }
  .cover img {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
  .info {
    display: grid;
    grid-row-gap: 5px;
  }
  .info strong {
    font-size: 22px;
  }
  .artist {
    font-size: 16px;
    color: var(--muted);
  }
  .track {
    margin-top: 8px;
    height: 5px;
    border-radius: 3px;
    background: rgba(255, 255, 255, 0.14);
  }
  .track i {
    display: block;
    height: 100%;
    border-radius: 3px;
    background: linear-gradient(90deg, var(--violet), var(--violet-2));
  }
  .ctl {
    margin-top: 6px;
    width: 100%;
    display: flex;
    align-items: center;
    gap: 14px;
  }
  .ctl :global(.save-pill) {
    margin-left: auto;
  }
  .play {
    width: 44px;
    height: 44px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: linear-gradient(135deg, var(--violet), var(--violet-2));
    color: #ffffff;
  }
  .time {
    font-size: 16px;
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }

  .grid {
    margin-top: 16px;
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    grid-column-gap: 12px;
    align-items: start;
  }
  .ch {
    padding: 8px 6px 8px;
    border-radius: 12px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 6px;
    min-height: 0;
  }
  .ch-open {
    flex: 1;
    min-height: 0;
    width: 100%;
    display: grid;
    justify-items: center;
    text-align: center;
    grid-row-gap: 6px;
  }
  .tile {
    width: 56px;
    height: 56px;
    border-radius: 14px;
    display: grid;
    place-items: center;
  }
  .ch strong {
    margin-top: 2px;
    font-size: 18px;
  }
  .desc {
    font-size: 14.5px;
    line-height: 1.35;
    color: var(--muted);
  }
</style>
