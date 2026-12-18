<script lang="ts">
  import Icon from './Icon.svelte';
  import { focusable } from '../nav/focusable';
  import { fmtTime } from '../stores/player.svelte';
  import type { PlaylistPreview } from '../data/playlistTracks';

  interface Props {
    playlist: PlaylistPreview;
    onprimary: () => void;
    onclose: () => void;
  }
  let { playlist, onprimary, onclose }: Props = $props();

  const entry = $derived(playlist.entry);
  const tracks = $derived(playlist.tracks);
  const metaLine = $derived(`${entry.meta} · ${entry.duration} · ${tracks.length} trek`);
</script>

<div class="overlay">
  <div class="modal" role="dialog" aria-modal="true" aria-label={entry.title}>
    <!-- Kolom Kiri: cover gradien + ikon -->
    <div class="cover-col" style:background={entry.gradient}>
      <div class="art-ring outer"></div>
      <div class="art-ring inner"></div>
      <span class="art-icon"><Icon name={entry.icon} size={140} strokeWidth={1.3} /></span>
      <span class="art-tag">
        <Icon name="playlist" size={20} />
        {entry.source}
      </span>
    </div>

    <!-- Kolom Kanan: info + daftar isi + kontrol -->
    <div class="detail-col">
      <div class="top-row">
        <div class="badges">
          <span class="badge-main">{entry.source}</span>
          <span class="badge-sub">{entry.meta}</span>
        </div>
        <button
          class="close-btn"
          use:focusable={{ zone: 'detail', index: 2, onSelect: onclose }}
        >
          ✕ Tutup
        </button>
      </div>

      <div class="titles">
        <h2>{entry.title}</h2>
        <p class="meta-acc">{metaLine}</p>
      </div>

      <div class="contents">
        <p class="contents-head">Daftar Isi Playlist</p>
        <ol>
          {#each tracks as t, i (t.id)}
            <li>
              <span class="idx">{String(i + 1).padStart(2, '0')}</span>
              <span class="tname">{t.title}</span>
              <span class="tdur">{fmtTime(t.duration)}</span>
            </li>
          {/each}
        </ol>
      </div>

      <div class="footer-controls">
        {#if entry.locked}
          <p class="lock-note">
            <Icon name="lock" size={20} /> Playlist premium — login akun untuk memutar.
          </p>
        {/if}
        <div class="btn-row">
          <button
            class="ctrl-btn primary"
            use:focusable={{ zone: 'detail', index: 0, onSelect: onprimary }}
          >
            {#if entry.locked}
              <Icon name="lock" size={22} /> Login untuk Memutar
            {:else}
              <Icon name="play" size={22} /> Putar
            {/if}
          </button>
          <button
            class="ctrl-btn"
            use:focusable={{ zone: 'detail', index: 1, onSelect: onclose }}
          >
            <Icon name="back" size={20} /> Kembali
          </button>
        </div>
      </div>
    </div>
  </div>
</div>

<style>
  .overlay {
    position: absolute;
    inset: 0;
    z-index: 46;
    display: grid;
    place-items: center;
    padding: 44px 64px;
    background: rgba(4, 7, 22, 0.88);
  }

  .modal {
    width: 100%;
    max-width: 1280px;
    height: 720px;
    border-radius: 28px;
    padding: 36px;
    display: grid;
    grid-template-columns: 38% 1fr;
    grid-column-gap: 40px;
    background: linear-gradient(145deg, #161d52 0%, #101742 55%, #0c1234 100%);
    border: 2px solid rgba(96, 165, 250, 0.55);
    box-shadow: 0 28px 72px rgba(0, 0, 0, 0.6);
  }

  .cover-col {
    position: relative;
    height: 100%;
    border-radius: 20px;
    overflow: hidden;
    display: grid;
    place-items: center;
    border: 2px solid rgba(255, 255, 255, 0.18);
  }
  .art-ring {
    position: absolute;
    border-radius: 50%;
    border: 2px solid rgba(255, 255, 255, 0.14);
  }
  .art-ring.outer {
    width: 360px;
    height: 360px;
    background: radial-gradient(circle, rgba(255, 255, 255, 0.08), transparent 70%);
  }
  .art-ring.inner {
    width: 240px;
    height: 240px;
    border-color: rgba(255, 255, 255, 0.22);
  }
  .art-icon {
    position: relative;
    z-index: 1;
    color: rgba(255, 255, 255, 0.94);
    filter: drop-shadow(0 12px 28px rgba(0, 0, 0, 0.45));
  }
  .art-tag {
    position: absolute;
    left: 22px;
    bottom: 22px;
    height: 38px;
    padding: 0 16px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    grid-column-gap: 8px;
    font-size: 16px;
    font-weight: 700;
    color: #ffffff;
    background: rgba(8, 13, 36, 0.68);
    border: 1px solid rgba(255, 255, 255, 0.25);
  }

  .detail-col {
    min-width: 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 18px;
  }

  .top-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 16px;
  }
  .badges {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
  }
  .badge-main {
    padding: 6px 16px;
    border-radius: 999px;
    font-size: 15px;
    font-weight: 800;
    color: #ffffff;
    background: linear-gradient(90deg, #2563eb, #38bdf8);
  }
  .badge-sub {
    padding: 6px 16px;
    border-radius: 999px;
    font-size: 15px;
    font-weight: 700;
    color: #fde68a;
    background: rgba(250, 204, 21, 0.16);
    border: 1px solid rgba(250, 204, 21, 0.45);
  }
  .close-btn {
    height: 44px;
    padding: 0 20px;
    border-radius: 999px;
    font-size: 17px;
    font-weight: 700;
    color: #e2e8f0;
    background: rgba(255, 255, 255, 0.08);
    border: 2px solid rgba(255, 255, 255, 0.28);
  }

  .titles h2 {
    font-size: 38px;
    line-height: 1.15;
    font-weight: 800;
    color: #ffffff;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .meta-acc {
    margin-top: 8px;
    font-size: 19px;
    font-weight: 800;
    letter-spacing: 0.4px;
    color: var(--gold);
  }

  .contents {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    padding: 20px 24px;
    border-radius: 20px;
    background: rgba(9, 14, 38, 0.55);
    border: 1px solid rgba(255, 255, 255, 0.12);
  }
  .contents-head {
    flex-shrink: 0;
    font-size: 16px;
    font-weight: 800;
    letter-spacing: 0.8px;
    color: #93c5fd;
    margin-bottom: 10px;
  }
  ol {
    list-style: none;
    margin: 0;
    padding: 0;
    overflow-y: auto;
    display: grid;
    gap: 8px;
    align-content: start;
  }
  li {
    display: grid;
    grid-template-columns: 44px 1fr auto;
    grid-column-gap: 14px;
    align-items: center;
    padding: 10px 14px;
    border-radius: 12px;
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.08);
  }
  .idx {
    font-size: 15px;
    font-weight: 800;
    color: #93c5fd;
    font-variant-numeric: tabular-nums;
  }
  .tname {
    font-size: 18px;
    font-weight: 600;
    color: #eef1ff;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .tdur {
    font-size: 15px;
    font-weight: 700;
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }

  .footer-controls {
    display: flex;
    flex-direction: column;
    gap: 14px;
    flex-shrink: 0;
  }
  .lock-note {
    display: inline-flex;
    align-items: center;
    grid-column-gap: 8px;
    font-size: 17px;
    font-weight: 700;
    color: #fde68a;
  }
  .btn-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px;
  }
  .ctrl-btn {
    height: 58px;
    padding: 0 18px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    grid-column-gap: 10px;
    font-size: 19px;
    font-weight: 800;
    color: #e2e8f0;
    background: rgba(255, 255, 255, 0.08);
    border: 2px solid rgba(255, 255, 255, 0.22);
  }
  .ctrl-btn.primary {
    color: #ffffff;
    background: linear-gradient(90deg, #2563eb, #38bdf8);
    border-color: rgba(255, 255, 255, 0.65);
  }
</style>
