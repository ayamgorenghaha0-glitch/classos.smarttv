<script lang="ts">
  import { tick } from 'svelte';
  import Icon from './Icon.svelte';
  import type { MediaItem, SimStep } from '../types';

  interface SlideTab {
    id: string;
    label: string;
  }

  interface Props {
    item: MediaItem;
    steps: SimStep[];
    index: number;
    coverSrc: string;
    focusedRow: number;
    focusedCol: number;
    tabs: ReadonlyArray<SlideTab>;
    activeTab: string;
    onClose: () => void;
    onFocusCell: (row: number, col: number) => void;
    onSelectTab: (id: string) => void;
  }

  let {
    item,
    steps,
    index,
    coverSrc,
    focusedRow,
    focusedCol,
    tabs,
    activeTab,
    onClose,
    onFocusCell,
    onSelectTab
  }: Props = $props();

  const TABS_ROW = 2;

  let coverFailed = $state(false);
  $effect(() => {
    void coverSrc;
    coverFailed = false;
  });

  const showCover = $derived(Boolean(coverSrc) && !coverFailed);
  const activeStep = $derived(steps[index] ?? steps[0]);
  const slideCount = $derived(Math.max(steps.length, 1));

  let detailOpen = $state(false);
  let photoButton: HTMLButtonElement | undefined = $state();
  let lightboxCloseButton: HTMLButtonElement | undefined = $state();

  $effect(() => {
    if (detailOpen) {
      lightboxCloseButton?.focus();
    }
  });

  export async function closeDetail() {
    detailOpen = false;
    await tick();
    photoButton?.focus();
  }

  export function openDetail() {
    detailOpen = true;
  }

  export function toggleDetail() {
    if (detailOpen) void closeDetail();
    else detailOpen = true;
  }

  function portal(node: HTMLElement) {
    document.body.appendChild(node);
    return {
      destroy() {
        node.remove();
      },
    };
  }

  function handleLightboxKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape' || event.key === 'ArrowUp' || event.key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      void closeDetail();
    }
  }
</script>

<!-- Slide tab: panggung penuh 10-foot TV. Latar gambar + scrim berada di lapisan
     dasar, sedangkan top bar, fokus langkah, dan tab bawah mengambang di atasnya. -->
<div
  class="slide-shell h-full flex flex-col overflow-hidden"
  class:stage-focus={focusedRow === 1}
  style="display: flex; flex-direction: column; height: 100%; max-height: 100%; overflow: hidden;"
>
  <div class="slide-bg" aria-hidden="true">
    {#each steps as _, i (i)}
      {@const offset = i - index}
      {@const far = Math.abs(offset) > 1}
      <div
        class="slide-bg-layer"
        class:is-active={offset === 0}
        class:is-prev={offset === -1}
        class:is-next={offset === 1}
        class:is-far={far}
      >
        <div class="slide-scrim"></div>
      </div>
    {/each}
  </div>

  <header class="slide-topbar shrink-0" style="flex-shrink: 0;">
    <div class="slide-titles">
      <span class="slide-eyebrow">SLIDE {index + 1}/{slideCount}</span>
      <h2 class="slide-title" title={item.title}>{item.title}</h2>
    </div>
    <button
      type="button"
      class="slide-close"
      class:focused={focusedRow === 0 && focusedCol === 0}
      onclick={onClose}
      onmouseenter={() => onFocusCell(0, 0)}
      aria-label="Tutup modal Belajar"
    >
      × Tutup
    </button>
  </header>

  <div
    class="slide-stage flex-1 min-h-0 flex flex-row items-center justify-between gap-8 px-12 py-4 overflow-hidden"
    style="flex: 1; min-height: 0; display: grid; grid-template-columns: 1fr 1fr; align-items: center; gap: 32px; padding: 16px 48px; overflow: hidden;"
    aria-live="polite"
  >
    <div class="w-[46%] flex flex-col justify-center gap-4" style="display: flex; flex-direction: column; justify-content: center; gap: 16px; min-width: 0;">
      {#if activeStep}
        <span class="slide-icon">
          <Icon name={activeStep.icon} size={48} strokeWidth={1.5} />
        </span>
        <h3 class="slide-heading">{activeStep.label}</h3>
        <p class="slide-desc">{activeStep.hint}</p>
        <div class="slide-pills pointer-events-none" aria-hidden="true" style="pointer-events: none;">
          {#each steps as _, pi (pi)}
            <span class="slide-pill" class:is-active={pi === index}></span>
          {/each}
        </div>
      {/if}
    </div>

    <div
      class="w-[50%] h-full min-h-0 flex items-center justify-end relative"
      style="height: 100%; min-height: 0; display: flex; align-items: center; justify-content: flex-end; position: relative;"
    >
      {#if showCover}
        <button
          type="button"
          bind:this={photoButton}
          class="relative h-full max-h-full aspect-square max-w-full shrink-0 rounded-3xl focus:outline-none focus:ring-4 focus:ring-[#A78BFA]"
          style="position: relative; height: 100%; max-height: 100%; max-width: 100%; aspect-ratio: 1 / 1; flex-shrink: 0; border-radius: 24px; padding: 0; border: 0; background: transparent; cursor: pointer;"
          onclick={() => (detailOpen = true)}
          aria-label="Lihat detail foto"
          aria-haspopup="dialog"
        >
          <img
            class="w-full h-full object-contain rounded-3xl"
            style="display: block; width: 100%; height: 100%; max-height: 100%; max-width: 100%; aspect-ratio: 1 / 1; object-fit: contain; border-radius: 24px;"
            src={coverSrc}
            alt={item.title}
            loading="eager"
            decoding="async"
            draggable="false"
            onerror={() => (coverFailed = true)}
          />
          <span
            class="pointer-events-none absolute bottom-4 right-4 inline-flex items-center rounded-full bg-[#0D1021]/80 px-4 py-2 text-[18px] font-semibold leading-none text-white shadow-lg"
            style="position: absolute; bottom: 16px; right: 16px; pointer-events: none;"
          >
            OK · Detail
          </span>
        </button>
      {/if}
    </div>
  </div>

  <footer class="slide-footer shrink-0" style="flex-shrink: 0;">
    <p class="slide-hint">← → Ganti Slide · OK Lihat Detail · ↓ Menu Tab · ↑ Tutup</p>
    <div class="slide-tabs" role="tablist" aria-label="Mode Belajar">
      {#each tabs as tab, tabIdx (tab.id)}
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === tab.id}
          class="slide-tab"
          class:selected={activeTab === tab.id}
          class:focused={focusedRow === TABS_ROW && focusedCol === tabIdx}
          onclick={() => onSelectTab(tab.id)}
          onmouseenter={() => onFocusCell(TABS_ROW, tabIdx)}
        >
          {tab.label}
        </button>
      {/each}
    </div>
  </footer>
</div>

{#if detailOpen}
    <div
      use:portal
      class="fixed inset-0 z-50 flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-label="Detail foto"
      tabindex="-1"
      style="position: fixed; inset: 0; z-index: 9999; background: rgba(6, 8, 16, 0.92); display: flex; align-items: center; justify-content: center; padding: 0 !important;"
      onkeydown={handleLightboxKeydown}
      onclick={(event) => {
        if (event.target === event.currentTarget) void closeDetail();
      }}
    >
      <img
        style="height: 88vh; width: 88vh; max-width: 92vw; max-height: 92vh; object-fit: contain; border-radius: 16px;"
        src={coverSrc}
        alt={`${item.title} — detail foto`}
        decoding="async"
        draggable="false"
      />
      <button
        type="button"
        bind:this={lightboxCloseButton}
        style="position: fixed; top: 24px; right: 24px; width: 56px; height: 56px; border-radius: 9999px; display: flex; align-items: center; justify-content: center; padding: 0; line-height: 1; font-size: 28px; color: #FFFFFF; background: rgba(255,255,255,0.16); border: 1px solid rgba(255,255,255,0.28);"
        onclick={() => void closeDetail()}
        aria-label="Tutup detail foto"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M6 6L18 18M18 6L6 18" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" />
        </svg>
      </button>
    </div>
  {/if}

<style>
  .slide-shell {
    position: relative;
    isolation: isolate;
    width: 100%;
    height: 100%;
    border-radius: 24px;
    overflow: hidden;
    background: #0d1021;
    border: 1px solid rgba(167, 139, 250, 0.28);
    color: #f8fafc;
    font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
    display: flex;
    flex-direction: column;
  }

  /* ---------- Full-bleed background + scrim ---------- */

  .slide-bg {
    position: absolute;
    inset: 0;
    z-index: 0;
    overflow: hidden;
    pointer-events: none;
  }

  .slide-bg-layer {
    position: absolute;
    inset: 0;
    background: #0d1021;
    opacity: 0;
    transform: translate3d(18px, 0, 0);
    transition: opacity 250ms ease-out, transform 250ms ease-out;
    will-change: opacity, transform;
  }

  .slide-bg-layer.is-prev {
    transform: translate3d(-18px, 0, 0);
  }

  .slide-bg-layer.is-next {
    transform: translate3d(18px, 0, 0);
  }

  .slide-bg-layer.is-active {
    opacity: 1;
    transform: translate3d(0, 0, 0);
    z-index: 1;
  }

  .slide-bg-layer.is-far {
    display: none;
  }

  .slide-scrim {
    position: absolute;
    inset: 0;
    background: linear-gradient(90deg, #0d1021 0%, rgba(13, 16, 33, 0) 32%);
  }

  /* ---------- Top bar ---------- */

  .slide-topbar {
    position: relative;
    z-index: 3;
    flex-shrink: 0;
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 32px;
    padding: 36px 56px 0;
  }

  .slide-titles {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .slide-eyebrow {
    font-size: 1.25rem;
    font-weight: 700;
    line-height: 1.2;
    letter-spacing: 0.1em;
    color: #f59e0b;
  }

  .slide-title {
    font-size: 2rem;
    font-weight: 600;
    line-height: 1.25;
    color: #f8fafc;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .slide-close {
    flex-shrink: 0;
    height: 52px;
    padding: 0 24px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 1.25rem;
    font-weight: 600;
    line-height: 1;
    white-space: nowrap;
    color: #f8fafc;
    background: rgba(13, 16, 33, 0.84);
    border: 2px solid rgba(248, 250, 252, 0.34);
    transition: transform 180ms ease-out, opacity 180ms ease-out;
  }

  .slide-close.focused {
    transform: scale(1.04);
    background: #7c3aed;
    border-color: #a78bfa;
    box-shadow: 0 0 0 3px rgba(167, 139, 250, 0.35), 0 8px 20px rgba(0, 0, 0, 0.35);
  }

  /* ---------- Focal step content ---------- */

  .slide-stage {
    position: relative;
    z-index: 2;
    min-width: 0;
  }

  .slide-icon {
    width: 48px;
    height: 48px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: #a78bfa;
    flex-shrink: 0;
  }

  .slide-heading {
    margin: 0;
    font-size: 4.5rem;
    font-weight: 800;
    line-height: 1.05;
    letter-spacing: -0.02em;
    color: #f8fafc;
  }

  .slide-desc {
    margin: 0;
    max-width: 18ch;
    font-size: 2.25rem;
    font-weight: 500;
    line-height: 1.35;
    color: #f8fafc;
  }

  .slide-pills {
    margin: 0;
    display: flex;
    align-items: center;
    gap: 12px;
    height: 14px;
    pointer-events: none;
  }

  .slide-pill {
    width: 28px;
    height: 14px;
    border-radius: 999px;
    background: #64748b;
    flex-shrink: 0;
  }

  .slide-pill.is-active {
    width: 72px;
    background: #7c3aed;
  }

  .stage-focus .slide-pill.is-active {
    box-shadow: 0 0 0 2px rgba(167, 139, 250, 0.9);
  }

  /* ---------- Remote hint + bottom tabs ---------- */

  .slide-footer {
    position: relative;
    z-index: 3;
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
    padding: 0 56px 34px;
  }

  .slide-hint {
    font-size: 1.125rem;
    font-weight: 600;
    line-height: 1.3;
    letter-spacing: 0.01em;
    color: #cbd5e1;
    text-align: center;
    white-space: nowrap;
  }

  .slide-tabs {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 14px;
    width: 100%;
  }

  .slide-tab {
    height: 4rem;
    border-radius: 1rem;
    display: flex;
    align-items: center;
    justify-content: center;
    text-align: center;
    font-size: 1.375rem;
    font-weight: 700;
    line-height: 1;
    letter-spacing: 0.005em;
    color: #cbd5e1;
    background: rgba(22, 27, 46, 0.82);
    border: 2px solid rgba(248, 250, 252, 0.1);
    transition: transform 160ms ease-out, opacity 160ms ease-out;
  }

  .slide-tab.selected {
    color: #ffffff;
    background: #7c3aed;
    border-color: rgba(167, 139, 250, 0.55);
  }

  .slide-tab.focused {
    transform: scale(1.03);
    border-color: #a78bfa;
    box-shadow: 0 0 0 3px rgba(167, 139, 250, 0.38);
    z-index: 1;
  }

  @media (prefers-reduced-motion: reduce) {
    .slide-bg-layer,
    .slide-close,
    .slide-tab {
      transition-duration: 1ms;
    }
  }
</style>
