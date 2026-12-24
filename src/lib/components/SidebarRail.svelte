<script lang="ts">
  import Icon from './Icon.svelte';
  import logoUrl from '../../assets/logo.png';
  import type { MenuId, MenuItem } from '../types';
  import { type TrackSource } from '../stores/player.svelte';

  interface Props {
    items: MenuItem[];
    activeMenu: MenuId;
    expanded: boolean;
    focusedIndex: number;
    /** Query kolom pencarian di sidebar (controlled dari App). */
    query?: string;
    /** True saat fokus D-Pad berada di kotak input Search (slot sidebar index 0). */
    searchFocused?: boolean;
    onSearchFocus?: () => void;
    onClearSearch?: () => void;
    profileName: string;
    guestMode?: boolean;
    /** User premium -> badge PLUS + tanggal kedaluwarsa di footer profil. */
    premium?: boolean;
    /** Tanggal kedaluwarsa paket (Date/ISO string); kosong = tanpa tanggal. */
    premiumUntil?: Date | string | number | null;
    footFocused?: boolean;
    onOpenLogin?: () => void;
    onOpenAccount?: () => void;
    /** Track aktif; slot bawah hanya dirender bila non-null (Spotify TV pattern). */
    currentTrack?: TrackSource | null;
    /** Posisi putar live (detik) dari player global. */
    currentTime?: number;
    /** Durasi trek aktif (detik). */
    duration?: number;
    isPlaying?: boolean;
    nowPlayingFocused?: boolean;
    npToggleFocused?: boolean;
    npCloseFocused?: boolean;
    onSelectMenu: (id: MenuId, index: number) => void;
    onOpenNowPlaying?: () => void;
    onTogglePlay?: () => void;
    onStop?: () => void;
  }
  let {
    items,
    activeMenu,
    expanded,
    focusedIndex,
    query = '',
    searchFocused = false,
    onSearchFocus,
    onClearSearch,
    profileName,
    guestMode = false,
    premium = false,
    premiumUntil = null,
    footFocused = false,
    onOpenLogin,
    onOpenAccount,
    currentTrack = null,
    currentTime = 0,
    duration = 0,
    isPlaying = false,
    nowPlayingFocused = false,
    npToggleFocused = false,
    npCloseFocused = false,
    onSelectMenu,
    onOpenNowPlaying,
    onTogglePlay,
    onStop
  }: Props = $props();

  /** Radius cincin SVG; keliling dipakai untuk dasharray/dashoffset. */
  const RING_RADIUS = 21;
  const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

  /** Rasio putar 0..1 dari posisi / durasi trek aktif. */
  const progressRatio = $derived.by(() => {
    const total = duration || currentTrack?.duration || 0;
    if (!currentTrack || total <= 0) return 0;
    return Math.min(1, Math.max(0, currentTime / total));
  });
  const ringOffset = $derived(RING_CIRCUMFERENCE * (1 - progressRatio));
  /** Ikon kategori/audio di tengah disc; fallback ikon musik. */
  const discIcon = $derived(currentTrack?.icon ?? 'music');

  let searchInputEl = $state<HTMLInputElement | null>(null);

  /** Nama bulan ringkas Bahasa Indonesia untuk label "Exp: 5 Jul 2027". */
  const MONTHS_SHORT_ID = [
    'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'
  ];

  /** Label kedaluwarsa premium; string kosong bila tanggal tidak valid. */
  const premiumExpiryLabel = $derived.by(() => {
    if (premiumUntil == null) return '';
    const d = premiumUntil instanceof Date ? premiumUntil : new Date(premiumUntil);
    if (Number.isNaN(d.getTime())) return '';
    return `Exp: ${d.getDate()} ${MONTHS_SHORT_ID[d.getMonth()]} ${d.getFullYear()}`;
  });
  // Fokus visual input saat slot Search sidebar aktif (caret & scroll teks).
  $effect(() => {
    if (expanded && searchFocused) searchInputEl?.focus();
  });
</script>

<aside class="rail" class:expanded aria-label="Navigasi Utama">
  <div class="rail-brand" class:visible={expanded}>
    <img class="brand-logo" src={logoUrl} alt="ClassOS" width="32" height="32" />
    <div class="brand-text visible">
      <span class="brand-name">Class<b>OS</b><sup>™</sup></span>
      <span class="brand-sub">Class Family</span>
    </div>
  </div>

  {#if expanded}
    <div class="rail-search">
      <div class="search-field" class:focused={searchFocused}>
        <Icon name="search" size={20} strokeWidth={2.1} />
        <input
          type="text"
          bind:this={searchInputEl}
          value={query}
          readonly
          spellcheck="false"
          autocomplete="off"
          placeholder="Cari konten..."
          aria-label="Cari konten"
          onfocus={onSearchFocus}
          onclick={onSearchFocus}
        />
        {#if query}
          <button
            type="button"
            class="clear-x"
            tabindex="-1"
            onclick={(e) => {
              e.stopPropagation();
              onClearSearch?.();
            }}
            aria-label="Hapus teks pencarian"
          >
            ×
          </button>
        {/if}
      </div>
    </div>
  {:else}
    <button
      type="button"
      class="search-collapsed"
      class:focused={searchFocused}
      onclick={onSearchFocus}
      aria-label="Cari konten"
    >
      <span class="icon-box">
        <Icon name="search" size={23} strokeWidth={1.8} />
      </span>
    </button>
  {/if}

  <nav class="rail-nav">
    {#each items as item, i (item.id)}
      {@const isActive = item.id === activeMenu}
      {@const isFocused = expanded && focusedIndex === i}
      {@const isSettings = item.id === 'settings'}
      <button
        type="button"
        class="rail-item"
        class:active={isActive}
        class:focused={isFocused}
        class:settings-gap={isSettings}
        onclick={() => onSelectMenu(item.id, i)}
        aria-current={isActive ? 'page' : undefined}
      >
        <span class="active-bar" class:on={isActive || isFocused}></span>
        <span class="icon-box">
          <Icon name={item.icon} size={23} strokeWidth={isActive || isFocused ? 2.2 : 1.8} />
        </span>
        <span class="label" class:visible={expanded}>{item.label}</span>
      </button>
    {/each}
  </nav>

  {#if currentTrack}
    <div class="now-playing" class:playing={isPlaying}>
      <button
        type="button"
        class="np-main"
        class:focused={nowPlayingFocused}
        onclick={() => onOpenNowPlaying?.()}
        aria-label={`Sedang diputar: ${currentTrack.title}. Tekan Enter untuk membuka pemutar layar penuh.`}
      >
        <span class="np-art">
          <!-- Cincin progres radial: track redup + busur aktif mengikuti currentTime/duration. -->
          <svg class="np-ring" viewBox="0 0 48 48" aria-hidden="true">
            <circle
              class="np-ring-track"
              cx="24"
              cy="24"
              r={RING_RADIUS}
              stroke="rgba(255,255,255,0.12)"
            />
            <circle
              class="np-ring-progress"
              cx="24"
              cy="24"
              r={RING_RADIUS}
              stroke="#6366F1"
              stroke-dasharray={RING_CIRCUMFERENCE}
              stroke-dashoffset={ringOffset}
            />
          </svg>
          <span class="np-disc" class:spinning={isPlaying} aria-hidden="true">
            <Icon name={discIcon} size={20} strokeWidth={2} />
          </span>
        </span>
        <span class="np-text" class:visible={expanded}>
          <strong class="np-title">{currentTrack.title}</strong>
          <small class="np-status" class:paused={!isPlaying}>
            {isPlaying ? 'Sedang Diputar' : 'Dijeda'}
          </small>
        </span>
      </button>
      {#if expanded}
      <span class="np-controls">
        <button
          type="button"
          class="np-ctl"
          class:focused={npToggleFocused}
          onclick={() => onTogglePlay?.()}
          aria-label={isPlaying ? 'Jeda audio' : 'Putar audio'}
        >
          <Icon name={isPlaying ? 'pause' : 'play'} size={16} strokeWidth={2.4} />
        </button>
        <button
          type="button"
          class="np-ctl np-close"
          class:focused={npCloseFocused}
          onclick={() => onStop?.()}
          aria-label="Hentikan audio dan tutup"
        >
          <Icon name="close" size={15} strokeWidth={2.4} />
        </button>
      </span>
      {/if}
    </div>
  {/if}

  {#if !currentTrack}
    {#if guestMode}
      <button
        type="button"
        class="rail-foot guest"
        class:focused={footFocused}
        onclick={() => onOpenLogin?.()}
        aria-label="Mode Tamu — tekan untuk masuk"
      >
        <span class="avatar"><Icon name="users" size={18} strokeWidth={1.9} /></span>
        <span class="foot-text" class:visible={expanded}>
          <strong>Mode Tamu</strong>
          <span>Tekan untuk masuk</span>
        </span>
      </button>
    {:else}
      <button
        type="button"
        class="rail-foot account"
        class:focused={footFocused}
        onclick={() => onOpenAccount?.()}
        aria-label={`${profileName} — buka menu akun`}
      >
        <span class="avatar">{profileName.slice(0, 1).toUpperCase()}</span>
        <span class="foot-text" class:visible={expanded}>
          <span class="foot-name-row">
            <strong>{profileName}</strong>
            {#if premium}
              <span class="plus-badge" title="Member Premium" aria-label="Member Premium ClassOS">
                <svg viewBox="0 0 24 24" width="8" height="8" fill="currentColor" aria-hidden="true">
                  <path d="M12 1.8 21.2 12 12 22.2 2.8 12Z" />
                  <path d="M12 1.8 16.6 12 12 22.2 7.4 12Z" opacity="0.45" />
                </svg>
                PREMIUM
              </span>
            {/if}
          </span>
          <span>{premium ? (premiumExpiryLabel || 'Premium aktif') : 'Hisense VIDAA'}</span>
        </span>
      </button>
    {/if}
  {/if}
</aside>

<style>
  .rail {
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    width: 76px;
    z-index: 40;
    padding: var(--safe-y) 0;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    background: linear-gradient(90deg, var(--bg-base) 82%, rgba(6, 9, 26, 0.72) 100%);
    border-right: 1px solid rgba(255, 255, 255, 0.06);
    transition: width 220ms cubic-bezier(0.22, 1, 0.36, 1);
    overflow: hidden;
  }

  .rail.expanded {
    width: 240px;
    /* Solid #0B1026 (98%) + blur agar teks sidebar tidak bertabrakan dengan Hero di belakang. */
    background: rgba(11, 16, 38, 0.98);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    border-right: 1px solid rgba(255, 255, 255, 0.1);
    box-shadow: 12px 0 32px rgba(4, 7, 22, 0.45);
  }

  .rail-brand {
    display: flex;
    align-items: center;
    gap: 12px;
    padding-left: 21px;
    height: 44px;
    flex-shrink: 0;
    opacity: 0;
    transform: translate3d(-8px, 0, 0);
    transition: opacity 160ms ease-out, transform 180ms ease-out;
    pointer-events: none;
  }

  .rail-brand.visible {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }

  .brand-logo {
    width: 34px;
    height: 34px;
    object-fit: contain;
    flex-shrink: 0;
  }

  .brand-text {
    display: flex;
    flex-direction: column;
    opacity: 0;
    transform: translate3d(-8px, 0, 0);
    transition: opacity 160ms ease-out, transform 180ms ease-out;
    white-space: nowrap;
    pointer-events: none;
  }

  .brand-text.visible {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }

  .brand-name {
    font-size: 19px;
    font-weight: 800;
    letter-spacing: -0.3px;
    color: var(--text);
    line-height: 1.05;
  }

  .brand-name b {
    color: var(--blue-accent);
  }

  .brand-name sup {
    font-size: 10px;
    color: var(--muted);
  }

  .brand-sub {
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.8px;
    text-transform: uppercase;
    color: var(--violet-light);
  }

  .rail-search {
    padding: 4px 14px 10px;
    flex-shrink: 0;
  }

  .search-field {
    height: 46px;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 0 12px;
    border-radius: 12px;
    color: var(--muted);
    background: rgba(255, 255, 255, 0.05);
    border: 1.5px solid rgba(255, 255, 255, 0.14);
    transition: border-color 150ms ease-out, box-shadow 150ms ease-out, background-color 150ms ease-out;
  }

  .search-field.focused {
    color: var(--text);
    background: rgba(124, 58, 237, 0.16);
    border-color: var(--focus);
    box-shadow: 0 0 0 3px var(--focus), 0 0 18px rgba(168, 85, 247, 0.55);
  }

  .search-field input {
    flex: 1;
    min-width: 0;
    height: 100%;
    background: transparent;
    border: 0;
    outline: none;
    color: var(--text);
    font: inherit;
    font-size: 15px;
    font-weight: 600;
  }

  .search-field input::placeholder {
    color: var(--muted);
    font-weight: 500;
  }

  .clear-x {
    width: 26px;
    height: 26px;
    border-radius: 999px;
    display: grid;
    place-items: center;
    font-size: 17px;
    line-height: 1;
    color: var(--muted);
    background: rgba(255, 255, 255, 0.1);
    flex-shrink: 0;
  }

  .clear-x:hover {
    color: var(--text);
    background: rgba(255, 255, 255, 0.18);
  }

  .search-collapsed {
    display: flex;
    justify-content: center;
    padding: 2px 0 10px;
    flex-shrink: 0;
  }

  .search-collapsed .icon-box {
    width: 72px;
    height: 44px;
  }

  .search-collapsed.focused .icon-box {
    background: rgba(124, 58, 237, 0.48);
    box-shadow: 0 0 0 3px var(--focus), 0 0 18px rgba(168, 85, 247, 0.55);
    color: #ffffff;
  }

  .rail-nav {
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 6px;
    flex: 1;
    min-height: 0;
  }

  .now-playing {
    margin-top: auto;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
    padding-top: 12px;
    /* #131B3A/80 — menyatu dengan rail, tanpa kotak/bulatan putih. */
    background: rgba(19, 27, 58, 0.8);
    border-radius: 0 0 12px 12px;
    margin-left: 14px;
    margin-right: 14px;
    margin-bottom: 10px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    color: var(--muted);
  }

  .np-main {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    min-height: 44px;
    border-radius: 12px;
    color: inherit;
    text-align: left;
    transition: background-color 160ms ease-out, box-shadow 160ms ease-out;
  }

  .np-main.focused {
    color: #ffffff;
    background: rgba(99, 102, 241, 0.28);
    box-shadow: 0 0 0 3px #6366f1, 0 0 18px rgba(99, 102, 241, 0.55);
  }

  .np-controls {
    display: flex;
    gap: 8px;
    padding: 0 2px 2px 50px;
  }

  .rail:not(.expanded) .np-controls {
    padding-left: 6px;
    justify-content: center;
  }

  .np-ctl {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    color: #ffffff;
    background: rgba(99, 102, 241, 0.35);
    border: 1px solid rgba(255, 255, 255, 0.2);
    flex-shrink: 0;
    transition: transform 140ms ease-out, box-shadow 140ms ease-out, background-color 140ms ease-out;
  }

  .np-ctl.np-close {
    background: rgba(255, 255, 255, 0.08);
    color: #fecdd3;
  }

  .np-ctl.focused {
    transform: scale(1.1);
    background: #6366f1;
    border-color: #ffffff;
    box-shadow: 0 0 0 3px #6366f1, 0 0 16px rgba(99, 102, 241, 0.7);
  }

  .np-art {
    position: relative;
    width: 48px;
    height: 48px;
    flex-shrink: 0;
    display: grid;
    place-items: center;
  }

  .np-ring {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    transform: rotate(-90deg);
    overflow: visible;
  }

  .np-ring-track,
  .np-ring-progress {
    fill: none;
    stroke-width: 3;
  }

  .np-ring-progress {
    stroke-linecap: round;
    transition: stroke-dashoffset 320ms linear;
  }

  .np-disc {
    display: grid;
    place-items: center;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    color: #e0e7ff;
    /* Disc gelap menyatu dengan tema, tanpa kotak putih. */
    background: radial-gradient(circle at 35% 30%, #2a3570, #131b3a 72%);
    animation: disc-spin 8s linear infinite;
    animation-play-state: paused;
  }

  .np-disc.spinning {
    animation-play-state: running;
  }

  @keyframes disc-spin {
    to { transform: rotate(360deg); }
  }

  .np-text {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    min-width: 0;
    opacity: 0;
    transform: translate3d(-8px, 0, 0);
    transition: opacity 160ms ease-out, transform 180ms ease-out;
    pointer-events: none;
  }

  .np-text.visible {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }

  .np-title {
    width: 100%;
    max-width: 160px;
    font-size: 14px;
    font-weight: 700;
    color: var(--text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    line-height: 1.3;
  }


  .np-status {
    font-size: 11.5px;
    font-weight: 700;
    letter-spacing: 0.2px;
    color: #86efac;
    white-space: nowrap;
  }

  .np-status.paused {
    color: #fcd34d;
  }

  /* Collapsed (76px): disc 48px + cincin progres radial, tanpa teks timer MM:SS. */
  .rail:not(.expanded) .now-playing {
    width: auto;
    margin: 0 auto 10px;
    padding: 0;
    border: none;
    border-radius: 0;
    background: transparent;
    box-shadow: none;
    overflow: visible;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  /* Root cause W9: `.np-text` hanya opacity 0 sehingga tetap memakan ruang
     dan mendorong disc keluar dari bulatan 48px (ter-clip). */
  .rail:not(.expanded) .np-text {
    display: none;
  }

  .rail:not(.expanded) .np-main {
    width: 48px;
    height: 48px;
    min-height: 48px;
    border-radius: 50%;
    background: #131b3a;
    box-shadow: 0 0 18px rgba(99, 102, 241, 0.35);
    display: grid;
    place-items: center;
    gap: 0;
    padding: 0;
    text-align: center;
  }

  .rail:not(.expanded) .np-main.focused {
    background: #131b3a;
    box-shadow: 0 0 0 3px #6366f1, 0 0 22px rgba(99, 102, 241, 0.7);
  }

  .rail:not(.expanded) .np-art {
    width: 48px;
    height: 48px;
  }

  .rail:not(.expanded) .np-disc {
    width: 32px;
    height: 32px;
  }

  .rail-item {
    position: relative;
    height: 52px;
    width: 100%;
    padding: 0 14px 0 0;
    display: flex;
    align-items: center;
    color: var(--muted);
    transition: color 140ms ease-out, transform 150ms ease-out;
  }

  .rail-item.settings-gap {
    margin-top: 18px;
  }

  .active-bar {
    width: 4px;
    height: 24px;
    border-radius: 0 4px 4px 0;
    background: transparent;
    flex-shrink: 0;
    transition: background-color 150ms ease-out, height 150ms ease-out;
  }

  .active-bar.on {
    background: linear-gradient(180deg, var(--violet-2), var(--blue-accent));
  }

  .rail-item.focused .active-bar.on {
    height: 34px;
    background: var(--focus);
  }

  .icon-box {
    width: 72px;
    height: 44px;
    display: grid;
    place-items: center;
    flex-shrink: 0;
    border-radius: 12px;
    transition: background-color 140ms ease-out;
  }

  .rail-item.active {
    color: var(--text);
  }

  .rail-item.active .icon-box {
    color: var(--violet-light);
  }

  .rail-item.focused {
    color: #ffffff;
    transform: translate3d(4px, 0, 0);
  }

  .rail-item.focused .icon-box {
    background: rgba(124, 58, 237, 0.48);
    box-shadow: 0 0 0 3px var(--focus), 0 0 18px rgba(168, 85, 247, 0.55);
  }

  .label {
    font-size: 17px;
    font-weight: 700;
    white-space: nowrap;
    opacity: 0;
    transform: translate3d(-10px, 0, 0);
    transition: opacity 160ms ease-out, transform 180ms ease-out;
    pointer-events: none;
  }

  .label.visible {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }

  .rail-foot {
    display: flex;
    align-items: center;
    gap: 12px;
    padding-left: 20px;
    height: 40px;
    flex-shrink: 0;
  }

  .rail-foot.guest {
    width: 100%;
    min-height: 44px;
    padding: 4px 8px 4px 20px;
    border-radius: 14px;
    transition: background-color 140ms ease-out, box-shadow 140ms ease-out;
  }

  .rail-foot.guest.focused {
    background: rgba(124, 58, 237, 0.28);
    box-shadow: 0 0 0 3px var(--focus), 0 0 18px rgba(168, 85, 247, 0.55);
  }

  .rail-foot.account {
    width: 100%;
    min-height: 44px;
    padding: 4px 8px 4px 20px;
    border-radius: 14px;
    transition: background-color 140ms ease-out, box-shadow 140ms ease-out;
  }

  .rail-foot.account.focused {
    background: rgba(124, 58, 237, 0.28);
    box-shadow: 0 0 0 3px var(--focus), 0 0 18px rgba(168, 85, 247, 0.55);
  }

  .rail-foot.guest .avatar {
    color: var(--violet-light);
    background: rgba(124, 58, 237, 0.22);
    border: 1.5px solid rgba(168, 85, 247, 0.45);
  }

  .avatar {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    font-size: 16px;
    font-weight: 800;
    color: #090e26;
    background: linear-gradient(135deg, var(--gold), #fb923c);
    flex-shrink: 0;
  }

  .foot-text {
    display: flex;
    flex-direction: column;
    opacity: 0;
    transform: translate3d(-8px, 0, 0);
    transition: opacity 160ms ease-out, transform 180ms ease-out;
    white-space: nowrap;
    pointer-events: none;
  }

  .foot-text.visible {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }

  .foot-name-row {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }

  .foot-text strong {
    font-size: 15px;
    font-weight: 700;
    color: var(--text);
  }

  /* Pill PREMIUM amber + diamond: konsisten dengan .premium-badge di MediaCard,
     diperkecil agar muat sebaris dengan nama profil. */
  .plus-badge {
    height: 15px;
    padding: 0 5px 0 4px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    gap: 2px;
    flex-shrink: 0;
    font-size: 8.5px;
    font-weight: 800;
    letter-spacing: 0.4px;
    line-height: 1;
    color: #451a03;
    background: linear-gradient(135deg, #fde68a 0%, #f59e0b 55%, #d97706 100%);
    border: 1px solid rgba(255, 255, 255, 0.55);
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.4);
  }

  .foot-text > span {
    font-size: 12px;
    color: var(--muted);
  }
</style>
