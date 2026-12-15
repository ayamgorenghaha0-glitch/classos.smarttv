<script lang="ts">
  import Icon from './Icon.svelte';
  import { player, fmtTime } from '../stores/player.svelte';

  interface Props {
    active: boolean;
    focusedCol: number;
    isSaved: boolean;
    onToggleSave: () => void;
    onOpenFullscreen: () => void;
    onFocusCol: (col: number) => void;
  }
  let { active, focusedCol, isSaved, onToggleSave, onOpenFullscreen, onFocusCol }: Props = $props();

  const info = $derived(player.info);
  const playing = $derived(player.status === 'playing');
  const progress = $derived(
    player.duration > 0 ? Math.min(100, (player.time / player.duration) * 100) : 0
  );

  function openCoverOverlay(): void {
    onFocusCol(1);
    onOpenFullscreen();
  }

  export function activateCurrent(): void {
    if (!active) return;
    switch (focusedCol) {
      case 0:
        player.dismissBar();
        break;
      case 1:
        openCoverOverlay();
        break;
      case 2:
        onToggleSave();
        break;
      case 3:
        player.prev();
        break;
      case 4:
        player.seek(player.time - 10);
        break;
      case 5:
        player.toggle();
        break;
      case 6:
        player.seek(player.time + 10);
        break;
      case 7:
        player.next();
        break;
      case 8:
        player.toggleMute();
        break;
    }
  }
</script>

<footer
  class="bar"
  class:bar-active={active}
  class:dismissed={player.barDismissed}
  aria-label="Pemutar Audio Aktif"
  aria-hidden={player.barDismissed}
>
  <!-- Left: Dismiss + Track art + Title + Category + +Playlist -->
  <div class="bar-left">
    <button
      type="button"
      class="ctrl-icon dismiss-btn"
      class:focused={active && focusedCol === 0}
      aria-label="Tutup Pemutar Audio"
      onclick={() => player.dismissBar()}
      onmouseenter={() => onFocusCol(0)}
    >
      <Icon name="close" size={17} />
    </button>

    <button
      type="button"
      class="art-badge"
      class:focused={active && focusedCol === 1}
      aria-label={`Buka lirik atau visualizer: ${info?.title ?? 'Audio aktif'}`}
      onclick={openCoverOverlay}
      onmouseenter={() => onFocusCol(1)}
      style:background={info?.gradient ?? 'linear-gradient(135deg, var(--violet), var(--blue-accent))'}
    >
      <Icon name={info?.icon ?? 'music'} size={22} />
      {#if active && focusedCol === 1}
        <span class="expand-badge" aria-hidden="true">
          <Icon name="expand" size={12} strokeWidth={2.5} />
        </span>
      {/if}
    </button>

    <div class="track-meta">
      <strong class="track-title">{info?.title ?? 'Jejak Digitalku'}</strong>
      <span class="track-sub">{info?.subtitle ?? info?.category ?? 'Lagu Edukasi · Siap Diputar'}</span>
    </div>

    <button
      type="button"
      class="pill-btn"
      class:saved={isSaved}
      class:focused={active && focusedCol === 2}
      onclick={onToggleSave}
      onmouseenter={() => onFocusCol(2)}
    >
      <Icon name={isSaved ? 'check' : 'plus'} size={15} strokeWidth={2.4} />
      <span>{isSaved ? 'Tersimpan' : '+ Playlist'}</span>
    </button>
  </div>

  <!-- Center: Transport Controls + Progress Bar -->
  <div class="bar-center">
    <div class="transport">
      <button
        type="button"
        class="ctrl-icon"
        class:focused={active && focusedCol === 3}
        aria-label="Sebelumnya"
        onclick={() => player.prev()}
        onmouseenter={() => onFocusCol(3)}
      >
        <Icon name="skipBack" size={18} />
      </button>

      <button
        type="button"
        class="ctrl-step"
        class:focused={active && focusedCol === 4}
        aria-label="Mundur 10 detik"
        onclick={() => player.seek(player.time - 10)}
        onmouseenter={() => onFocusCol(4)}
      >
        <Icon name="chevLeft" size={14} />
        <span>10d</span>
      </button>

      <button
        type="button"
        class="ctrl-play"
        class:focused={active && focusedCol === 5}
        aria-label={playing ? 'Jeda' : 'Putar'}
        onclick={() => player.toggle()}
        onmouseenter={() => onFocusCol(5)}
      >
        <Icon name={playing ? 'pause' : 'play'} size={20} />
      </button>

      <button
        type="button"
        class="ctrl-step"
        class:focused={active && focusedCol === 6}
        aria-label="Maju 10 detik"
        onclick={() => player.seek(player.time + 10)}
        onmouseenter={() => onFocusCol(6)}
      >
        <span>10d</span>
        <Icon name="chevRight" size={14} />
      </button>

      <button
        type="button"
        class="ctrl-icon"
        class:focused={active && focusedCol === 7}
        aria-label="Berikutnya"
        onclick={() => player.next()}
        onmouseenter={() => onFocusCol(7)}
      >
        <Icon name="skipForward" size={18} />
      </button>
    </div>

    <div class="progress-row">
      <span class="ts">{fmtTime(player.time)}</span>
      <div class="track">
        <div class="fill" style:width={`${progress}%`}></div>
      </div>
      <span class="ts">{fmtTime(player.duration)}</span>
    </div>
  </div>

  <!-- Right: Mute -->
  <div class="bar-right">
    <button
      type="button"
      class="ctrl-icon mute-btn"
      class:muted={player.muted}
      class:focused={active && focusedCol === 8}
      aria-label={player.muted ? 'Bunyikan Audio' : 'Senyapkan Audio'}
      onclick={() => player.toggleMute()}
      onmouseenter={() => onFocusCol(8)}
    >
      <Icon name="volume" size={19} />
    </button>
  </div>
</footer>

<style>
  .bar {
    height: 88px;
    flex-shrink: 0;
    border-radius: 16px;
    padding: 0 22px;
    display: grid;
    grid-template-columns: 1.05fr 1.25fr 0.8fr;
    align-items: center;
    gap: 20px;
    background: linear-gradient(90deg, rgba(18, 25, 61, 0.96) 0%, rgba(13, 19, 50, 0.96) 100%);
    border: 1px solid rgba(255, 255, 255, 0.14);
    box-shadow: 0 -4px 24px rgba(6, 9, 26, 0.55);
    overflow: hidden;
    opacity: 1;
    transform: translate3d(0, 0, 0);
    transition:
      height 220ms cubic-bezier(0.22, 1, 0.36, 1),
      padding 220ms cubic-bezier(0.22, 1, 0.36, 1),
      opacity 180ms ease-out,
      transform 220ms cubic-bezier(0.22, 1, 0.36, 1),
      margin 220ms cubic-bezier(0.22, 1, 0.36, 1),
      border-width 220ms ease-out;
  }

  .bar.dismissed {
    height: 0;
    padding-top: 0;
    padding-bottom: 0;
    margin-top: -14px;
    border-width: 0;
    opacity: 0;
    transform: translate3d(0, 18px, 0);
    pointer-events: none;
  }

  .bar.bar-active {
    border-color: rgba(168, 85, 247, 0.55);
  }

  .bar-left {
    display: flex;
    align-items: center;
    gap: 14px;
    min-width: 0;
  }

  .art-badge {
    position: relative;
    width: 56px;
    height: 56px;
    border-radius: 14px;
    display: grid;
    place-items: center;
    color: #ffffff;
    border: 1px solid rgba(255, 255, 255, 0.22);
    flex-shrink: 0;
    transition: transform 140ms ease-out, box-shadow 140ms ease-out;
  }

  .art-badge.focused {
    transform: translate3d(0, 0, 0) scale(1.08);
    border-color: var(--focus);
    box-shadow: 0 0 0 3px var(--focus), 0 6px 16px rgba(124, 58, 237, 0.4);
    z-index: 4;
  }

  .expand-badge {
    position: absolute;
    right: -7px;
    bottom: -7px;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    color: var(--text);
    background: var(--panel);
    border: 1px solid rgba(255, 255, 255, 0.32);
    box-shadow: 0 3px 8px rgba(6, 9, 26, 0.65);
  }

  .track-meta {
    display: flex;
    flex-direction: column;
    min-width: 0;
    flex: 1;
  }

  .track-title {
    font-size: 16px;
    font-weight: 800;
    color: var(--text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .track-sub {
    font-size: 13px;
    font-weight: 600;
    color: var(--muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .pill-btn {
    height: 36px;
    padding: 0 14px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    font-weight: 700;
    color: var(--text);
    background: rgba(255, 255, 255, 0.08);
    border: 2px solid rgba(255, 255, 255, 0.18);
    flex-shrink: 0;
    transition: transform 140ms ease-out, box-shadow 140ms ease-out;
  }

  .pill-btn.saved {
    color: var(--green);
    background: var(--green-soft);
    border-color: rgba(74, 222, 128, 0.55);
  }

  .bar-center {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 7px;
    min-width: 0;
  }

  .transport {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .ctrl-icon,
  .ctrl-step {
    height: 36px;
    padding: 0 11px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 3px;
    font-size: 12px;
    font-weight: 700;
    color: var(--text);
    background: rgba(255, 255, 255, 0.08);
    border: 2px solid rgba(255, 255, 255, 0.16);
    transition: transform 140ms ease-out, box-shadow 140ms ease-out;
  }

  .ctrl-play {
    width: 44px;
    height: 44px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    color: #ffffff;
    background: linear-gradient(135deg, var(--violet), var(--violet-2));
    border: 2px solid rgba(255, 255, 255, 0.24);
    transition: transform 140ms ease-out, box-shadow 140ms ease-out;
  }

  .progress-row {
    width: 100%;
    max-width: 460px;
    display: grid;
    grid-template-columns: 44px 1fr 44px;
    gap: 10px;
    align-items: center;
  }

  .ts {
    font-size: 12px;
    font-weight: 700;
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }

  .ts:last-child {
    text-align: right;
  }

  .track {
    height: 5px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.16);
    overflow: hidden;
  }

  .fill {
    height: 100%;
    border-radius: 999px;
    background: linear-gradient(90deg, var(--violet-2), var(--blue-accent));
  }

  .bar-right {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 10px;
  }

  .mute-btn.muted {
    color: #fb7185;
    border-color: rgba(251, 113, 133, 0.5);
  }

  .focused {
    transform: translate3d(0, 0, 0) scale(1.08);
    border-color: var(--focus) !important;
    box-shadow: 0 0 0 3px var(--focus), 0 0 18px rgba(168, 85, 247, 0.55);
    z-index: 4;
  }
</style>
