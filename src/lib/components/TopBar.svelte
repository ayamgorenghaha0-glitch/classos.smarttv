<script lang="ts">
  import Icon from './Icon.svelte';
  import logoUrl from '../../assets/logo.png';
  import { AUDIO_RESOLUTION_OPTIONS, settings } from '../settings.svelte';

  interface Props {
    active: boolean;
    focusedCol: number;
    profileName: string;
    guestMode: boolean;
    /** Bila true (audio aktif), pill profil disembunyikan agar tidak duplikat dengan sidebar bawah. */
    audioActive?: boolean;
    menuLabel: string;
    onFocusCol: (col: number) => void;
    onOpenLogin: () => void;
    onOpenAccount: () => void;
    onOpenSettings: () => void;
    onOpenPlayer: () => void;
    onRefresh: () => void;
  }
  let {
    active,
    focusedCol,
    profileName,
    guestMode,
    audioActive = false,
    menuLabel,
    onFocusCol,
    onOpenLogin,
    onOpenAccount,
    onOpenSettings,
    onOpenPlayer,
    onRefresh
  }: Props = $props();

  const resShort = $derived(
    AUDIO_RESOLUTION_OPTIONS.find((o) => o.id === settings.audioResolution)?.label ?? '320 kbps'
  );

  export function activateCurrent(): void {
    if (!active) return;
    if (focusedCol === 0) onOpenPlayer();
    else if (guestMode && focusedCol === 1) onOpenLogin();
    // Saat pill profil tersembunyi (audio aktif) kolom 1 langsung ke Refresh.
    else if (!audioActive && focusedCol === 1) onOpenAccount();
    else onRefresh();
  }
</script>

<header class="topbar" aria-label="Header ClassOS">
  <div class="brand">
    <img class="logo-img" src={logoUrl} alt="ClassOS Logo" width="34" height="34" />
    <div class="brand-copy">
      <span class="wordmark">Class<b>OS</b><sup>™</sup></span>
      <span class="sep" aria-hidden="true"></span>
      <span class="section-label">{menuLabel}</span>
    </div>
  </div>

  <div class="top-actions">
    <button
      type="button"
      class="top-pill audio-pill"
      class:focused={active && focusedCol === 0}
      onclick={onOpenPlayer}
      onmouseenter={() => onFocusCol(0)}
    >
      <Icon name="headphones" size={16} />
      <span>Audio First · {resShort}</span>
    </button>

    {#if guestMode}
      <button
        type="button"
        class="top-pill profile-pill"
        class:focused={active && focusedCol === 1}
        onclick={onOpenLogin}
        onmouseenter={() => onFocusCol(1)}
      >
        <span>Mode Tamu · Masuk</span>
      </button>
    {:else if !audioActive}
      <button
        type="button"
        class="top-pill profile-pill"
        class:focused={active && focusedCol === 1}
        onclick={onOpenAccount}
        onmouseenter={() => onFocusCol(1)}
      >
        <span class="mini-avatar">{profileName.slice(0, 1).toUpperCase()}</span>
        <span>{profileName}</span>
      </button>
    {/if}

    <button
      type="button"
      class="top-icon-btn"
      class:focused={active && focusedCol === (audioActive && !guestMode ? 1 : 2)}
      aria-label="Muat ulang konten"
      onclick={onRefresh}
      onmouseenter={() => onFocusCol(audioActive && !guestMode ? 1 : 2)}
    >
      <Icon name="refresh" size={18} />
    </button>
  </div>
</header>

<style>
  .topbar {
    height: 48px;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .logo-img {
    width: 34px;
    height: 34px;
    object-fit: contain;
    display: block;
    filter: drop-shadow(0 4px 12px rgba(124, 58, 237, 0.45));
  }

  .brand-copy {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .wordmark {
    font-size: 23px;
    font-weight: 800;
    letter-spacing: -0.4px;
    color: var(--text);
    line-height: 1;
  }

  .wordmark b {
    color: var(--blue-accent);
  }

  .wordmark sup {
    font-size: 11px;
    font-weight: 700;
    color: var(--muted);
    margin-left: 1px;
  }

  .sep {
    width: 1px;
    height: 20px;
    background: rgba(255, 255, 255, 0.18);
  }

  .section-label {
    font-size: 16px;
    font-weight: 700;
    color: var(--muted);
  }

  .top-actions {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .top-pill {
    height: 36px;
    padding: 0 14px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 14px;
    font-weight: 700;
    color: var(--text);
    background: rgba(18, 25, 61, 0.85);
    border: 2px solid rgba(255, 255, 255, 0.14);
    transition: transform 140ms ease-out, box-shadow 140ms ease-out;
  }

  .audio-pill {
    color: var(--violet-light);
    border-color: rgba(168, 85, 247, 0.35);
  }

  .mini-avatar {
    width: 22px;
    height: 22px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    font-size: 12px;
    font-weight: 800;
    color: #090e26;
    background: linear-gradient(135deg, var(--gold), #fb923c);
  }

  .top-icon-btn {
    width: 36px;
    height: 36px;
    border-radius: 999px;
    display: grid;
    place-items: center;
    color: var(--text);
    background: rgba(18, 25, 61, 0.85);
    border: 2px solid rgba(255, 255, 255, 0.14);
    transition: transform 140ms ease-out, box-shadow 140ms ease-out;
  }

  .focused {
    transform: translate3d(0, 0, 0) scale(1.07);
    border-color: var(--focus) !important;
    box-shadow: 0 0 0 3px var(--focus), 0 0 16px rgba(168, 85, 247, 0.55);
    z-index: 4;
  }
</style>
