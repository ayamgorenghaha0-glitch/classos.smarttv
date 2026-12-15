<script lang="ts">
  import Icon from './Icon.svelte';
  import { focusable } from '../nav/focusable';
  import type { SimItem } from '../data/menuContent';

  interface Props {
    sim: SimItem;
    onstart: () => void;
    onclose: () => void;
  }
  let { sim, onstart, onclose }: Props = $props();
</script>

<div class="overlay">
  <div class="modal" role="dialog" aria-modal="true" aria-label={`Preview ${sim.title}`}>
    <!-- Kolom Kiri: cover visual gradien + ikon -->
    <div class="cover-col" style:background={sim.gradient}>
      <div class="art-ring outer"></div>
      <div class="art-ring inner"></div>
      <span class="art-icon"><Icon name={sim.icon} size={140} strokeWidth={1.3} /></span>
      <span class="art-tag">
        <Icon name="rocket" size={20} />
        Simulasi TV
      </span>
    </div>

    <!-- Kolom Kanan: info + panduan kontrol + aksi -->
    <div class="detail-col">
      <div class="top-row">
        <div class="badges">
          <span class="badge-main">Proyek &amp; Eksplorasi</span>
          <span class="badge-sub"><Icon name="clock" size={16} /> {sim.minutes}</span>
        </div>
        <button
          class="close-btn"
          use:focusable={{ zone: 'detail', index: 2, onSelect: onclose }}
        >
          ✕ Tutup
        </button>
      </div>

      <div class="titles">
        <h2>{sim.title}</h2>
        <p class="desc">{sim.desc}</p>
      </div>

      <div class="guide">
        <p class="guide-head"><Icon name="dpad" size={22} strokeWidth={1.6} /> Panduan Kontrol D-Pad</p>
        <p class="guide-text">{sim.controls}</p>
        <p class="guide-note">Navigasi: panah kiri/kanan/atas/bawah · OK untuk memilih · ESC/Kembali untuk keluar.</p>
      </div>

      <div class="footer-controls">
        <div class="btn-row">
          <button
            class="ctrl-btn primary"
            use:focusable={{ zone: 'detail', index: 0, onSelect: onstart }}
          >
            <Icon name="play" size={24} /> Mulai Simulasi TV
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
    background: linear-gradient(90deg, #0e7490, #22d3ee);
  }
  .badge-sub {
    padding: 6px 14px;
    border-radius: 999px;
    font-size: 15px;
    font-weight: 700;
    color: #bae6fd;
    background: rgba(14, 116, 144, 0.3);
    border: 1px solid rgba(34, 211, 238, 0.5);
    display: inline-flex;
    align-items: center;
    grid-column-gap: 6px;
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
  .desc {
    margin-top: 12px;
    font-size: 21px;
    line-height: 1.5;
    font-weight: 500;
    color: #dfe3ff;
  }

  .guide {
    padding: 22px 26px;
    border-radius: 20px;
    background: rgba(9, 14, 38, 0.55);
    border: 1px solid rgba(255, 255, 255, 0.12);
    display: grid;
    justify-items: start;
    grid-row-gap: 10px;
  }
  .guide-head {
    display: inline-flex;
    align-items: center;
    grid-column-gap: 10px;
    font-size: 18px;
    font-weight: 800;
    letter-spacing: 0.6px;
    color: #67e8f9;
  }
  .guide-text {
    font-size: 20px;
    font-weight: 600;
    color: #eef1ff;
  }
  .guide-note {
    font-size: 16px;
    font-weight: 500;
    color: var(--muted);
  }

  .footer-controls {
    display: flex;
    flex-direction: column;
    gap: 14px;
    flex-shrink: 0;
  }
  .btn-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px;
  }
  .ctrl-btn {
    height: 60px;
    padding: 0 20px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    grid-column-gap: 12px;
    font-size: 20px;
    font-weight: 800;
    color: #e2e8f0;
    background: rgba(255, 255, 255, 0.08);
    border: 2px solid rgba(255, 255, 255, 0.22);
  }
  .ctrl-btn.primary {
    color: #ffffff;
    background: linear-gradient(90deg, #7c3aed, #a855f7);
    border-color: rgba(255, 255, 255, 0.65);
  }
</style>
