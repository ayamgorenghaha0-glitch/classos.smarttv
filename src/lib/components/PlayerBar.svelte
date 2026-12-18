<script lang="ts">
  import Icon from './Icon.svelte';
  import { focusable } from '../nav/focusable';
  import { player } from '../audio/player.svelte';
  import { songCues } from '../data/songSources';
  import type { SongOfDay } from '../types';

  interface Props {
    /** Dimuat bila tombol putar ditekan saat belum ada trek aktif. */
    fallback: SongOfDay;
    onaction: (message: string) => void;
  }
  let { fallback, onaction }: Props = $props();

  const info = $derived(player.info);
  const playing = $derived(player.status === 'playing');
  const progress = $derived(player.duration > 0 ? Math.min(100, (player.time / player.duration) * 100) : 0);

  function fmt(sec: number): string {
    const s = Math.max(0, Math.floor(sec));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  function toggle(): void {
    if (player.trackId) {
      player.toggle();
      return;
    }
    player.load(
      {
        id: fallback.id,
        title: fallback.title,
        subtitle: fallback.artist,
        src: fallback.src,
        duration: fallback.duration,
        gradient: fallback.gradient,
        imageUrl: fallback.imageUrl,
        lyrics: songCues[fallback.id] ?? []
      },
      true
    );
    onaction(`Memutar: ${fallback.title}`);
  }

  function skip(delta: number): void {
    if (!player.trackId) return;
    player.seek(player.time + delta);
  }
</script>

<footer class="bar">
  <div class="now">
    {#if info}
      <span class="art" style:background={info.gradient ?? 'linear-gradient(135deg,#334155,#0f172a)'}>
        {#if info.imageUrl}<img src={info.imageUrl} alt="" />{:else}<Icon name="music" size={20} />{/if}
      </span>
      <span class="meta">
        <strong>{info.title}</strong>
        <small>{info.subtitle ?? 'Sedang diputar'}</small>
      </span>
    {:else}
      <span class="art idle"><Icon name="headphones" size={20} /></span>
      <span class="meta">
        <strong>Belum ada yang diputar</strong>
        <small>Tekan putar untuk mendengarkan lagu hari ini</small>
      </span>
    {/if}
  </div>

  <div class="center">
    <div class="btns">
      <button class="ic" class:on={player.loop} aria-label="Ulangi" use:focusable={{ zone: 'player', index: 0, onSelect: () => player.toggleLoop() }}>
        <Icon name="repeat" size={18} />
      </button>
      <button class="ic" aria-label="Mundur 10 detik" use:focusable={{ zone: 'player', index: 1, onSelect: () => skip(-10) }}>
        <Icon name="skipBack" size={20} />
      </button>
      <button class="main" aria-label={playing ? 'Jeda' : 'Putar'} use:focusable={{ zone: 'player', index: 2, onSelect: toggle }}>
        <Icon name={playing ? 'pause' : 'play'} size={20} strokeWidth={2.6} />
      </button>
      <button class="ic" aria-label="Maju 10 detik" use:focusable={{ zone: 'player', index: 3, onSelect: () => skip(10) }}>
        <Icon name="skipForward" size={20} />
      </button>
      <button class="ic" aria-label="Berhenti" use:focusable={{ zone: 'player', index: 4, onSelect: () => player.stop() }}>
        <Icon name="stop" size={18} />
      </button>
    </div>
    <div class="prog">
      <span>{fmt(player.time)}</span>
      <div class="track"><i style:width={`${progress}%`}></i></div>
      <span>{fmt(player.duration)}</span>
    </div>
  </div>

  <div class="vol">
    <button class="ic" aria-label="Senyap" use:focusable={{ zone: 'player', index: 5, onSelect: () => player.toggleMute() }}>
      <Icon name="volume" size={20} />
    </button>
    <div class="slider"><i style:width={`${player.muted ? 0 : player.volume * 100}%`}></i></div>
  </div>
</footer>

<style>
  .bar {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 84px;
    padding: 0 40px 0 296px;
    display: grid;
    grid-template-columns: 1fr 660px 1fr;
    align-items: center;
    background: rgba(8, 12, 32, 0.96);
    border-top: 1px solid var(--line);
    z-index: 30;
  }
  .now {
    display: grid;
    grid-template-columns: 50px 1fr;
    grid-column-gap: 14px;
    align-items: center;
    min-width: 0;
  }
  .art {
    width: 50px;
    height: 50px;
    border-radius: 10px;
    overflow: hidden;
    display: grid;
    place-items: center;
    color: rgba(255, 255, 255, 0.9);
  }
  .art.idle {
    background: var(--panel-2);
    color: var(--muted);
  }
  .art img {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
  .meta {
    display: grid;
    min-width: 0;
  }
  .meta strong {
    font-size: 17px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .meta small {
    font-size: 14px;
    color: var(--muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .center {
    display: grid;
    grid-row-gap: 6px;
    justify-items: center;
  }
  .btns {
    display: grid;
    grid-auto-flow: column;
    grid-column-gap: 18px;
    align-items: center;
  }
  .ic {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    color: #9aa5af;
  }
  .ic.on {
    color: var(--violet-2);
  }
  .main {
    width: 44px;
    height: 44px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    color: #090e26;
    background: #fff;
  }
  .prog {
    width: 100%;
    display: grid;
    grid-template-columns: 46px 1fr 46px;
    grid-column-gap: 10px;
    align-items: center;
    font-size: 13px;
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }
  .prog span:first-child { text-align: right; }
  .track,
  .slider {
    height: 5px;
    border-radius: 3px;
    background: rgba(255, 255, 255, 0.16);
  }
  .track i,
  .slider i {
    display: block;
    height: 100%;
    border-radius: 2px;
    background: linear-gradient(90deg, var(--violet), var(--violet-2));
  }
  .vol {
    justify-self: end;
    display: grid;
    grid-auto-flow: column;
    grid-column-gap: 10px;
    align-items: center;
  }
  .slider {
    width: 110px;
  }
</style>
