<script lang="ts">
  import CategoryArt from './CategoryArt.svelte';
  import Icon from './Icon.svelte';
  import type { MediaItem } from '../types';

  interface Props {
    item: MediaItem;
    focused: boolean;
    /** True saat fokus D-Pad berada di pill "+ Playlist" kartu ini. */
    subFocused?: boolean;
    isLeftEdge: boolean;
    saved?: boolean;
    onSelect: () => void;
    onTogglePlaylist?: (item: MediaItem) => void;
    onFocusMouse?: () => void;
  }
  let {
    item,
    focused,
    subFocused = false,
    isLeftEdge,
    saved = false,
    onSelect,
    onTogglePlaylist,
    onFocusMouse
  }: Props = $props();

  const badgeText = $derived(
    item.locked ? 'Terkunci' : item.level ? `${item.level} · ${item.duration}` : item.duration
  );

  let cardEl = $state<HTMLDivElement | null>(null);
  let imgFailed = $state(false);
  const thumbSrc = $derived(item.thumbnail || (item as {coverUrl?:string}).coverUrl || (item as {image?:string}).image || item.imageUrl || '');
  $effect(() => { void thumbSrc; imgFailed = false; });
  // Fokus D-Pad tidak memicu scroll halaman (grid statis 6 kolom).

  function togglePlaylist(e: MouseEvent): void {
    e.stopPropagation();
    onTogglePlaylist?.(item);
  }
</script>

<div
  bind:this={cardEl}
  class="card"
  class:focused
  class:sub-focused={subFocused}
  class:edge-left={isLeftEdge}
  role="group"
  aria-label={item.title}
  onmouseenter={onFocusMouse}
>
  <button
    type="button"
    class="card-hit"
    onclick={onSelect}
    aria-label={`Buka ${item.title}`}
  >
    <div class="thumb">
      {#if thumbSrc && !imgFailed}
        <img src={thumbSrc} alt={item.title} loading="lazy" class="thumb-img" onerror={() => (imgFailed = true)} />
      {:else}
        <CategoryArt theme={item.theme} variant="card" />
        <div
          class="thumb-glow"
          style:background={`radial-gradient(circle at 78% 18%, ${item.theme.accent}55 0%, transparent 55%), radial-gradient(circle at 12% 88%, ${item.theme.secondary}40 0%, transparent 50%)`}
          aria-hidden="true"
        ></div>
      {/if}

      <div class="thumb-scrim"></div>

      <div class="thumb-top">
        {#if saved}
          <span class="saved-dot" title="Tersimpan di Playlist">
            <Icon name="check" size={12} strokeWidth={3} />
          </span>
        {/if}
        <span class="pill" class:locked={item.locked}>
          {#if item.locked}
            <Icon name="lock" size={12} strokeWidth={2.3} />
          {/if}
          {badgeText}
        </span>
      </div>

      {#if typeof item.progress === 'number' && item.progress > 0}
        <div class="progress-track">
          <div class="progress-fill" style:width={`${Math.min(100, item.progress)}%`}></div>
        </div>
      {/if}
    </div>

    <div class="caption">
      <span class="title">{item.title}</span>
    </div>
  </button>

  {#if onTogglePlaylist}
    <button
      type="button"
      class="playlist-pill"
      class:saved
      class:sub-focused={subFocused}
      aria-pressed={saved}
      aria-label={saved ? 'Hapus dari Playlist Saya' : 'Tambah ke Playlist Saya'}
      data-nav-stop
      tabindex="-1"
      onclick={togglePlaylist}
    >
      {#if saved}
        <span class="tick" aria-hidden="true">✓</span>
        <span>Tersimpan</span>
      {:else}
        <span>+ Playlist</span>
      {/if}
    </button>
  {/if}
</div>

<style>
  .card {
    position: relative;
    width: 100%;
    min-width: 0;
    flex-shrink: 1;
    transform-origin: center center;
    transform: translate3d(0, 0, 0) scale(1);
    transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
    will-change: transform;
  }

  .card-hit {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 10px;
    text-align: left;
  }

  .card.edge-left {
    transform-origin: left center;
  }

  .card.focused {
    transform: translate3d(0, 0, 0) scale(1.03);
    z-index: 6;
  }

  /* Fokus pindah ke pill: ring kartu ditenangkan, ring tegas ada di pill. */
  .card.sub-focused .thumb {
    border-color: rgba(99, 102, 241, 0.75);
    box-shadow: 0 0 0 2px rgba(99, 102, 241, 0.55), 0 12px 28px rgba(11, 16, 38, 0.7);
  }

  .thumb {
    position: relative;
    width: 100%;
    aspect-ratio: 1 / 1;
    border-radius: 12px;
    overflow: hidden;
    background: var(--panel);
    border: 2px solid rgba(255, 255, 255, 0.14);
    transition: border-color 150ms ease-out, box-shadow 220ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .card.focused .thumb {
    border-color: #6366f1;
    box-shadow: 0 0 0 3px #6366f1, 0 12px 28px rgba(11, 16, 38, 0.7);
  }

  .thumb-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .thumb-glow {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }

  .thumb-scrim {
    position: absolute;
    inset: 0;
    background: linear-gradient(180deg, rgba(6, 9, 26, 0.08) 0%, rgba(6, 9, 26, 0.45) 100%);
    pointer-events: none;
  }

  .thumb-top {
    position: absolute;
    top: 10px;
    right: 10px;
    left: 10px;
    display: flex;
    justify-content: flex-end;
    align-items: center;
    gap: 6px;
    z-index: 2;
  }

  .saved-dot {
    width: 22px;
    height: 22px;
    border-radius: 999px;
    display: grid;
    place-items: center;
    background: var(--green-2);
    color: #ffffff;
    margin-right: auto;
  }

  /* Badge aksi cepat di pojok kanan bawah thumbnail: muncul saat kartu fokus/hover. */
  .playlist-pill {
    position: absolute;
    right: 9px;
    bottom: 44px;
    z-index: 5;
    height: 30px;
    padding: 0 10px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    white-space: nowrap;
    font-size: 0.78125rem;
    font-weight: 800;
    letter-spacing: 0.1px;
    color: #f8fafc;
    background: rgba(11, 16, 38, 0.92);
    border: 1.5px solid rgba(255, 255, 255, 0.55);
    box-shadow: 0 3px 12px rgba(0, 0, 0, 0.5);
    opacity: 0;
    transform: translate3d(0, 4px, 0);
    pointer-events: none;
    transition:
      opacity 160ms ease-out,
      transform 160ms ease-out,
      background 160ms ease-out,
      border-color 160ms ease-out;
  }

  .card.focused .playlist-pill,
  .card.sub-focused .playlist-pill,
  .card:hover .playlist-pill {
    opacity: 1;
    transform: translate3d(0, 0, 0);
    pointer-events: auto;
  }

  .playlist-pill.saved {
    background: linear-gradient(135deg, #16a34a, #22c55e);
    border-color: #bbf7d0;
    box-shadow: 0 3px 14px rgba(34, 197, 94, 0.55);
  }

  .playlist-pill:hover,
  .playlist-pill:focus-visible,
  .playlist-pill.sub-focused {
    border-color: #ffffff;
    box-shadow:
      0 0 0 2px #ffffff,
      0 0 0 5px rgba(99, 102, 241, 0.6),
      0 4px 16px rgba(0, 0, 0, 0.5);
  }

  .playlist-pill.sub-focused {
    transform: translate3d(0, 0, 0) scale(1.08);
    background: #6366f1;
    box-shadow:
      0 0 0 2px #ffffff,
      0 0 0 5px rgba(99, 102, 241, 0.7),
      0 0 20px rgba(99, 102, 241, 0.75);
  }

  .playlist-pill.saved.sub-focused {
    background: linear-gradient(135deg, #16a34a, #22c55e);
  }

  .playlist-pill .tick {
    font-size: 0.75rem;
    line-height: 1;
  }

  .pill {
    height: 24px;
    padding: 0 9px;
    border-radius: 6px;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 0.75rem;
    font-weight: 800;
    color: #ffffff;
    background: rgba(11, 16, 38, 0.9);
    border: 1px solid rgba(255, 255, 255, 0.35);
    text-shadow: 0 1px 4px rgba(0, 0, 0, 0.8);
  }

  .pill.locked {
    color: var(--gold);
    border-color: rgba(250, 204, 21, 0.45);
  }

  .progress-track {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 5px;
    background: rgba(11, 16, 38, 0.55);
    z-index: 2;
  }

  .progress-fill {
    height: 100%;
    background: linear-gradient(90deg, #6366f1, #f59e0b);
  }

  .caption {
    padding: 0 2px;
    min-height: 24px;
  }

  .title {
    display: -webkit-box;
    -webkit-line-clamp: 1;
    line-clamp: 1;
    -webkit-box-orient: vertical;
    overflow: hidden;
    font-size: 1rem;
    font-weight: 700;
    line-height: 1.3;
    color: var(--muted);
    transition: color 140ms ease-out;
  }

  .card.focused .title {
    color: var(--text);
  }
</style>
