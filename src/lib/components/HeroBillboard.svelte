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
  <section class="hero" class:compressed aria-label="Sorotan Konten">
    <div class="backdrop">
      {#key item.id}
        <div class="backdrop-layer">
          {#if heroSrc && !imgFailed}
            <img class="hero-bg-image" src={heroSrc} alt="" aria-hidden="true" onerror={() => (imgFailed = true)} />
            <div class="hero-img-fade" aria-hidden="true"></div>
          {:else}
            <CategoryArt theme={item.theme} variant="hero" />
          {/if}
        </div>
      {/key}
      <div class="vignette-left"></div>
      <div class="vignette-bottom"></div>
    </div>

    <div class="content">
      {#key item.id}
        <div class="content-slide">
          <div class="pills">
            {#if item.badge}
              <span class="badge">{item.badge}</span>
            {/if}
            {#if item.category && !/^stikernews\s*·/i.test(item.category.trim())}
              <span class="meta-pill">
                <Icon name={item.theme.icon} size={15} />
                {item.category}
              </span>
            {/if}
            <span class="dur-pill">
              <Icon name="clock" size={14} />
              {item.duration}
            </span>
          </div>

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
    height: 410px;
    max-height: 410px;
    border-radius: 20px;
    overflow: hidden;
    background: var(--bg-top);
    border: 1px solid rgba(255, 255, 255, 0.08);
    display: flex;
    align-items: flex-end;
    transition: height 240ms cubic-bezier(0.22, 1, 0.36, 1);
    flex-shrink: 0;
  }

  .hero.compressed {
    height: 184px;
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
    top: 0;
    right: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center;
    z-index: 0;
    -webkit-mask-image: linear-gradient(to right, transparent 0%, black 45%, black 100%);
    mask-image: linear-gradient(to right, transparent 0%, black 45%, black 100%);
  }

  .hero .content {
    position: relative;
    z-index: 2;
  }

  .hero-img-fade {
    position: absolute;
    inset: 0;
    background: linear-gradient(
      90deg,
      #0f172a 0%,
      rgba(15, 23, 42, 0.85) 45%,
      transparent 100%
    );
  }

  .vignette-left {
    position: absolute;
    inset: 0;
    background: linear-gradient(
      90deg,
      var(--bg-base) 0%,
      rgba(6, 9, 26, 0.94) 36%,
      rgba(6, 9, 26, 0.55) 66%,
      rgba(6, 9, 26, 0.14) 100%
    );
  }

  .vignette-bottom {
    position: absolute;
    inset: 0;
    background: linear-gradient(0deg, var(--bg-base) 0%, rgba(6, 9, 26, 0.58) 32%, transparent 72%);
  }

  .content {
    position: relative;
    z-index: 2;
    width: min(960px, 100%);
    min-width: 0;
    max-width: 100%;
    overflow: hidden;
    padding: 36px 44px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    transition: padding 220ms ease-out, gap 220ms ease-out;
  }

  .content-slide {
    display: flex;
    flex-direction: column;
    gap: 12px;
    animation: fadeSlide 360ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .hero.compressed .content {
    padding: 16px 34px;
    gap: 8px;
  }

  .hero.compressed .content-slide {
    gap: 8px;
  }

  .pills {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
  }

  .badge {
    height: 28px;
    padding: 0 12px;
    border-radius: 6px;
    display: inline-flex;
    align-items: center;
    font-size: 0.75rem;
    font-weight: 800;
    letter-spacing: 0.6px;
    color: #090e26;
    background: var(--gold);
  }

  .meta-pill,
  .dur-pill {
    height: 28px;
    padding: 0 12px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 0.8125rem;
    font-weight: 700;
    color: var(--text);
    background: rgba(18, 25, 61, 0.85);
    border: 1px solid rgba(255, 255, 255, 0.16);
  }

  .dur-pill {
    color: var(--muted);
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
    height: 50px;
    padding: 0 24px;
    border-radius: 10px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    font-size: 1.0625rem;
    font-weight: 700;
    transition: transform 150ms ease-out, box-shadow 150ms ease-out, background-color 150ms ease-out;
    will-change: transform;
  }

  .btn.primary {
    background: linear-gradient(90deg, var(--violet), var(--violet-2));
    color: #ffffff;
    border: 2px solid rgba(255, 255, 255, 0.16);
  }

  .btn.secondary {
    background: rgba(24, 33, 78, 0.85);
    color: var(--text);
    border: 2px solid rgba(255, 255, 255, 0.22);
  }

  .btn.nav {
    width: 50px;
    padding: 0;
    font-size: 1.125rem;
    background: rgba(24, 33, 78, 0.85);
    color: var(--text);
    border: 2px solid rgba(255, 255, 255, 0.22);
  }

  .btn.secondary.saved {
    background: var(--green-soft);
    border-color: rgba(74, 222, 128, 0.55);
    color: var(--green);
  }

  .btn.focused {
    transform: translate3d(0, 0, 0) scale(1.06);
    border-color: var(--focus);
    box-shadow: 0 0 0 3px var(--focus), 0 10px 24px rgba(124, 58, 237, 0.45);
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
