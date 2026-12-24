<script lang="ts">
  import CategoryArt from './CategoryArt.svelte';
  import Icon from './Icon.svelte';
  import type { MediaItem } from '../types';

  interface Props {
    item: MediaItem;
    focused: boolean;
    /** True saat fokus D-Pad berada di sub-elemen kartu (rowSub legacy). */
    subFocused?: boolean;
    isLeftEdge: boolean;
    saved?: boolean;
    /** Kartu di baris "Tersimpan di Playlist Saya": 16:9, hanya badge durasi. */
    savedCard?: boolean;
    /** Kartu baris Beranda: tanpa centang hijau, hanya badge durasi translusen. */
    homeCard?: boolean;
    quietBadge?: boolean;
    /** Kartu "Lanjutkan Belajar" di Beranda: cover persegi 1:1. */
    wideThumb?: boolean;
    onSelect: () => void;
    onFocusMouse?: () => void;
  }
  let {
    item,
    focused,
    subFocused = false,
    isLeftEdge,
    saved = false,
    savedCard = false,
    homeCard = false,
    quietBadge = false,
    wideThumb = false,
    onSelect,
    onFocusMouse
  }: Props = $props();

  const badgeText = $derived(
    item.locked ? 'Terkunci' : item.level ? `${item.level} · ${item.duration}` : item.duration
  );
  // Beranda: badge tunggal hanya durasi ("03:00"), tanpa prefiks level.
  const pillText = $derived(
    quietBadge || (homeCard && !item.locked) ? item.duration || badgeText : badgeText
  );
  /** Badge diamond premium: flag API boleh snake_case maupun camelCase. */
  const isPremium = $derived(Boolean(item.is_premium ?? item.isPremium));

  let cardEl = $state<HTMLDivElement | null>(null);
  let imgFailed = $state(false);
  const thumbSrc = $derived(item.thumbnail || (item as {coverUrl?:string}).coverUrl || (item as {image?:string}).image || item.imageUrl || '');
  $effect(() => { void thumbSrc; imgFailed = false; });
  // Fokus D-Pad tidak memicu scroll halaman (grid statis 6 kolom).
</script>

<div
  bind:this={cardEl}
  class="card"
  class:focused
  class:sub-focused={subFocused}
  class:edge-left={isLeftEdge}
  class:saved-card={savedCard}
  class:home-card={homeCard}
  class:quiet-badge={quietBadge}
  class:wide-thumb={wideThumb}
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
        {#if saved && !savedCard && !homeCard && !quietBadge}
          <span class="saved-dot" title="Tersimpan di Playlist">
            <Icon name="check" size={12} strokeWidth={3} />
          </span>
        {/if}
        <span class="pill" class:locked={item.locked}>
          {#if item.locked}
            <Icon name="lock" size={12} strokeWidth={2.3} />
          {/if}
          {pillText}
        </span>
      </div>

      {#if isPremium}
        <span class="premium-badge" title="Konten Premium" aria-label="Konten Premium">
          <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true">
            <path d="M12 1.8 21.2 12 12 22.2 2.8 12Z" />
            <path d="M12 1.8 16.6 12 12 22.2 7.4 12Z" opacity="0.45" />
          </svg>
          <span class="premium-text">Premium</span>
        </span>
      {/if}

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

  /* Fokus pindah ke sub-elemen (rowSub): ring kartu ditenangkan. */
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

  /* Varian kartu Playlist Saya: rasio 16:9 + ring halus saat hover
     (fokus D-Pad tetap memakai ring .focused di atas). */
  .card.saved-card .thumb {
    aspect-ratio: 16 / 9;
  }

  /* "Lanjutkan Belajar" di Beranda: cover persegi 1:1 agar artwork tidak terpotong. */
  .card.wide-thumb .thumb {
    aspect-ratio: 1 / 1;
  }

  /* Beranda: badge durasi satu-satunya — gelap translusen, tanpa garis tegas. */
  .card.home-card .pill {
    height: 22px;
    padding: 0 8px;
    border-radius: 6px;
    font-size: 0.6875rem;
    font-weight: 700;
    background: rgba(6, 9, 26, 0.55);
    border-color: rgba(255, 255, 255, 0.16);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
  }

  .card.quiet-badge .pill {
    height: 22px;
    padding: 0 8px;
    border-radius: 6px;
    font-size: 0.6875rem;
    font-weight: 700;
    background: rgba(6, 9, 26, 0.55);
    border-color: rgba(255, 255, 255, 0.16);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
  }

  .card.saved-card:hover .thumb {
    border-color: rgba(99, 102, 241, 0.75);
    box-shadow: 0 0 0 2px rgba(99, 102, 241, 0.4), 0 12px 28px rgba(11, 16, 38, 0.7);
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

  /* Badge diamond premium di pojok KIRI-ATAS thumbnail (top-2 left-2): pill
     amber + ikon diamond tajam + label PREMIUM. Di luar .thumb-top agar tidak
     menabrak pill durasi di kanan; tidak ikut sorotan fokus D-Pad. */
  .premium-badge {
    position: absolute;
    top: 8px;
    left: 8px;
    z-index: 3;
    height: 24px;
    padding: 0 10px 0 8px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    flex-shrink: 0;
    font-size: 0.625rem;
    font-weight: 800;
    letter-spacing: 0.6px;
    text-transform: uppercase;
    color: #451a03;
    background: linear-gradient(135deg, #fde68a 0%, #f59e0b 55%, #d97706 100%);
    border: 1px solid rgba(255, 255, 255, 0.55);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
  }

  .premium-text {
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
