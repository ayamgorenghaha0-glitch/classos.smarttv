<script lang="ts">
  import CategoryArt from './CategoryArt.svelte';
  import Icon from './Icon.svelte';
  import type { FocusZone } from '../navigation/focusManager.svelte';
  import type { MediaItem } from '../types';

  interface Props {
    items: MediaItem[];
    compressed: boolean;
    heroActive: boolean;
    heroCol: number;
    focusZone: FocusZone;
    overlayOpen: boolean;
    /** Mode Playlist Saya terisi: scrim latar lebih lebar & halus. */
    wideScrim?: boolean;
    isSaved: (id: string) => boolean;
    onPlay: (item: MediaItem) => void;
    onTogglePlaylist: (item: MediaItem) => void;
    onDetail: (item: MediaItem) => void;
    onFocusButton: (col: number) => void;
  }
  let {
    items,
    compressed,
    heroActive,
    heroCol,
    focusZone,
    overlayOpen,
    isSaved,
    onPlay,
    onTogglePlaylist,
    onDetail,
    onFocusButton
  }: Props = $props();

  let heroSlideIndex = $state(0);

  const item = $derived(items[heroSlideIndex] ?? items[0]);
  const heroSrc = $derived(item?.thumbnail || item?.imageUrl || '');
  let imgFailed = $state(false);
  $effect(() => { void heroSrc; imgFailed = false; });
  const saved = $derived(item ? isSaved(item.id) : false);
  // Category API bisa membawa id channel numerik ("StikerNews · 7") — buang
  // segmen angka murni agar metadata tidak berakhir menggantung.
  const heroMeta = $derived.by(() => {
    const category = item?.category
      ?.split('·')
      .map((part) => part.trim())
      .filter((part) => part !== '' && !/^\d+$/.test(part))
      .join(' · ');
    return [category, item?.duration].filter(Boolean).join(' · ');
  });
  const playLabel = $derived(
    item?.kind === 'sim'
      ? 'Mulai Simulasi'
      : item?.kind === 'learn'
        ? 'Mulai Kuis'
        : 'Putar Audio'
  );

  $effect(() => {
    if (items.length < 2 || focusZone === 'hero' || overlayOpen) return;

    const intervalId = window.setInterval(() => {
      heroSlideIndex = (heroSlideIndex + 1) % items.length;
    }, 5500);

    return () => window.clearInterval(intervalId);
  });

  function stepSlide(delta: number): void {
    if (items.length < 2) return;
    heroSlideIndex = (heroSlideIndex + delta + items.length) % items.length;
  }

  export function activateCurrent(): void {
    if (!heroActive || !item) return;
    if (heroCol === 0) onPlay(item);
    else if (heroCol === 1) onTogglePlaylist(item);
    else if (heroCol === 2) onDetail(item);
    else if (heroCol === 3) stepSlide(-1);
    else if (heroCol === 4) stepSlide(1);
  }
</script>

{#if item}
  <section class="hero" class:compressed style="height: 62vh !important; min-height: 540px !important; flex-shrink: 0;" aria-label="Sorotan Konten">
    <div class="backdrop">
      {#key item.id}
        <div class="backdrop-layer">
          {#if heroSrc && !imgFailed}
            <img class="hero-bg-image" src={heroSrc} alt="" aria-hidden="true" onerror={() => (imgFailed = true)} />
          {:else}
            <CategoryArt theme={item.theme} variant="hero" />
          {/if}
        </div>
      {/key}
      <div class="scrim scrim-left"></div>
      <div class="scrim scrim-bottom"></div>
      <div class="scrim scrim-top"></div>
    </div>

    <div class="content">
      {#key item.id}
        <div class="content-slide">
          {#if heroMeta}
            <p class="hero-meta">{heroMeta}</p>
          {/if}

          <h1 class="title">{item.title}</h1>

          {#if !compressed}
            <p class="synopsis">{item.synopsis}</p>
          {/if}

          <div class="actions">
            <button
              type="button"
              class="btn primary"
              class:focused={heroActive && heroCol === 0}
              onclick={() => onPlay(item)}
              onmouseenter={() => onFocusButton(0)}
            >
              <Icon name="play" size={20} />
              <span>{playLabel}</span>
            </button>

            <button
              type="button"
              class="btn secondary"
              class:saved
              class:focused={heroActive && heroCol === 1}
              onclick={() => onTogglePlaylist(item)}
              onmouseenter={() => onFocusButton(1)}
            >
              <Icon name={saved ? 'check' : 'plus'} size={20} />
              <span>{saved ? 'Di Playlist' : 'Playlist'}</span>
            </button>

            <button
              type="button"
              class="btn secondary"
              class:focused={heroActive && heroCol === 2}
              onclick={() => onDetail(item)}
              onmouseenter={() => onFocusButton(2)}
            >
              <Icon name="info" size={20} />
              <span>Detail</span>
            </button>

            {#if items.length > 1}
              <button
                type="button"
                class="btn nav"
                class:focused={heroActive && heroCol === 3}
                aria-label="Slide sebelumnya"
                onclick={() => stepSlide(-1)}
                onmouseenter={() => onFocusButton(3)}
              >
                <span aria-hidden="true">◀</span>
              </button>

              <button
                type="button"
                class="btn nav"
                class:focused={heroActive && heroCol === 4}
                aria-label="Slide berikutnya"
                onclick={() => stepSlide(1)}
                onmouseenter={() => onFocusButton(4)}
              >
                <span aria-hidden="true">▶</span>
              </button>
            {/if}
          </div>
        </div>
      {/key}
    </div>

    {#if items.length > 1}
      <div class="slide-indicators" aria-hidden="true">
        {#each items as slide, index (slide.id)}
          <span class="slide-indicator" class:active={index === heroSlideIndex}></span>
        {/each}
      </div>
    {/if}
  </section>
{/if}

<style>
  .hero {
    position: relative;
    overflow: hidden;
    background: var(--bg-top);
    display: flex;
    align-items: flex-end;
    flex-shrink: 0;
  }

  .backdrop {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }

  .backdrop-layer {
    position: absolute;
    inset: 0;
    animation: fadeSlide 360ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  @keyframes fadeSlide {
    from {
      opacity: 0.35;
      transform: translate3d(18px, 0, 0);
    }
    to {
      opacity: 1;
      transform: translate3d(0, 0, 0);
    }
  }

  .hero-bg-image {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center;
    z-index: 0;
  }

  .hero .content {
    position: relative;
    z-index: 10;
  }

  .scrim {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }

  .scrim-left {
    background: linear-gradient(
      90deg,
      var(--bg-base) 0%,
      rgba(6, 9, 26, 0.92) 30%,
      rgba(6, 9, 26, 0.55) 55%,
      rgba(6, 9, 26, 0.18) 80%,
      transparent 100%
    );
  }

  .scrim-bottom {
    background: linear-gradient(
      0deg,
      var(--bg-base) 0%,
      rgba(6, 9, 26, 0.78) 26%,
      rgba(6, 9, 26, 0.32) 52%,
      transparent 78%
    );
  }

  .scrim-top {
    background: linear-gradient(
      180deg,
      var(--bg-base) 0%,
      rgba(6, 9, 26, 0.5) 14%,
      transparent 32%
    );
  }

  .hero-meta {
    margin: 0;
    font-size: 0.9375rem;
    font-weight: 600;
    letter-spacing: 0.4px;
    color: rgba(226, 232, 255, 0.62);
  }

  .content {
    position: relative;
    z-index: 10;
    width: min(960px, 100%);
    min-width: 0;
    max-width: 100%;
    overflow: hidden;
    height: 100%;
    padding: 72px 44px 48px 3rem;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    gap: 12px;
    transition: padding 220ms ease-out, gap 220ms ease-out;
  }

  @media (min-width: 768px) {
    .content {
      padding-left: 4rem;
    }
  }

  .content-slide {
    display: flex;
    flex-direction: column;
    gap: 12px;
    animation: fadeSlide 360ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .hero.compressed .content {
    padding: 16px 34px 16px 3rem;
    gap: 8px;
  }

  @media (min-width: 768px) {
    .hero.compressed .content {
      padding-left: 4rem;
    }
  }

  .hero.compressed .content-slide {
    gap: 8px;
  }

  .title {
    font-size: 2.375rem;
    font-weight: 800;
    line-height: 1.12;
    letter-spacing: -0.5px;
    color: var(--text);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .hero.compressed .title {
    font-size: 1.875rem;
    -webkit-line-clamp: 1;
    line-clamp: 1;
  }

  .synopsis {
    font-size: 1.1875rem;
    font-weight: 500;
    line-height: 1.45;
    color: rgba(243, 245, 255, 0.82);
    max-width: 780px;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .actions {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 14px;
    margin-top: 6px;
  }

  .btn {
    height: 54px;
    padding: 0 30px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    font-size: 1.0625rem;
    font-weight: 700;
    border: 1px solid transparent;
    transition: transform 150ms ease-out, box-shadow 150ms ease-out, background-color 150ms ease-out, border-color 150ms ease-out;
    will-change: transform;
  }

  .btn.primary {
    background: #ffffff;
    color: #0b0e1a;
    border: none;
    box-shadow: 0 8px 28px rgba(0, 0, 0, 0.35);
  }

  .btn.secondary {
    background: rgba(255, 255, 255, 0.1);
    color: #ffffff;
    border: 1px solid rgba(255, 255, 255, 0.15);
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
  }

  .btn.nav {
    width: 54px;
    padding: 0;
    font-size: 1.125rem;
    background: rgba(255, 255, 255, 0.1);
    color: #ffffff;
    border: 1px solid rgba(255, 255, 255, 0.15);
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
  }

  .btn.focused {
    transform: translate3d(0, 0, 0) scale(1.06);
    border-color: var(--focus);
    box-shadow: 0 0 0 3px var(--focus), 0 10px 24px rgba(0, 0, 0, 0.45);
  }

  .slide-indicators {
    position: absolute;
    z-index: 3;
    right: 32px;
    bottom: 28px;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .slide-indicator {
    width: 8px;
    height: 8px;
    border-radius: 999px;
    background: rgba(243, 245, 255, 0.52);
    transition: width 240ms cubic-bezier(0.22, 1, 0.36, 1), background-color 240ms ease-out;
  }

  .slide-indicator.active {
    width: 24px;
    background: var(--violet-light);
  }
</style>
