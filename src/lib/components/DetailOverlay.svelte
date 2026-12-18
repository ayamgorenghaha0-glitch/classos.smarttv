<script lang="ts">
  import Icon from './Icon.svelte';
  import { focusable } from '../nav/focusable';
  import type { IconName } from '../icons';

  interface Props {
    /** Judul konten. */
    title: string;
    /** Baris kecil di bawah judul (sumber / durasi / usia). */
    meta?: string;
    /** Paragraf isi. */
    body?: string;
    icon?: IconName;
    /** Gradien latar panel visual (opsional). */
    gradient?: string;
    /** URL gambar asli; bila ada, menggantikan ikon. */
    imageUrl?: string;
    /** Label tombol utama. */
    primaryLabel?: string;
    onprimary: () => void;
    onclose: () => void;
    /** Teks tombol sekunder; hilang bila kosong. */
    secondaryLabel?: string;
    onsecondary?: () => void;
  }

  let {
    title,
    meta,
    body,
    icon = 'play',
    gradient = 'linear-gradient(140deg, #4c1d95, #7c3aed)',
    imageUrl,
    primaryLabel = 'Putar',
    onprimary,
    onclose,
    secondaryLabel,
    onsecondary
  }: Props = $props();
</script>

<div class="overlay">
  <div class="sheet" role="dialog" aria-modal="true" aria-label={title}>
    <div class="visual" style:background={gradient}>
      {#if imageUrl}
        <img src={imageUrl} alt="" />
      {:else}
        <span class="glyph"><Icon name={icon} size={120} strokeWidth={1.3} /></span>
      {/if}
    </div>

    <div class="text">
      <h2>{title}</h2>
      {#if meta}<span class="meta">{meta}</span>{/if}
      {#if body}<p class="body">{body}</p>{/if}

      <div class="actions">
        {#if secondaryLabel && onsecondary}
          <button
            class="btn btn-ghost"
            use:focusable={{ zone: 'detail', index: 1, onSelect: onsecondary }}
          >
            {secondaryLabel}
          </button>
        {/if}
        <button
          class="btn btn-primary"
          use:focusable={{ zone: 'detail', index: 0, onSelect: onprimary }}
        >
          <Icon name="play" size={24} /> {primaryLabel}
        </button>
        <button
          class="btn btn-ghost"
          use:focusable={{ zone: 'detail', index: 2, onSelect: onclose }}
        >
          <Icon name="back" size={22} /> Kembali
        </button>
      </div>
      <span class="hint"><Icon name="dpad" size={18} strokeWidth={1.6} /> ESC / Kembali untuk menutup</span>
    </div>
  </div>
</div>

<style>
  .overlay {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    height: 100%;
    z-index: 45;
    display: grid;
    place-items: center;
    padding: 48px 64px;
    background: rgba(4, 7, 22, 0.86); /* tanpa backdrop-filter: hemat GPU di chipset TV */
  }
  .sheet {
    width: 100%;
    max-width: 1560px;
    height: 100%;
    max-height: 780px;
    border-radius: 28px;
    overflow: hidden;
    display: grid;
    grid-template-columns: 520px 1fr;
    grid-column-gap: 44px;
    padding: 40px;
    background: linear-gradient(150deg, #1b2260 0%, #121c4d 60%, #0d1436 100%);
    border: 2px solid rgba(168, 85, 247, 0.55);
    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
  }
  .visual {
    position: relative;
    height: 100%;
    min-height: 0;
    border-radius: 22px;
    overflow: hidden;
    display: grid;
    place-items: center;
    border: 2px solid rgba(255, 255, 255, 0.18);
  }
  .visual img {
    width: 100%;
    height: 100%;
    object-fit: contain; /* isi penuh: tidak ada celah putih di sisi gambar */
    display: block;
  }
  .glyph {
    display: grid;
    place-items: center;
    color: rgba(255, 255, 255, 0.9);
    filter: drop-shadow(0 8px 22px rgba(0, 0, 0, 0.45));
  }

  .text {
    min-width: 0;
    min-height: 0;
    display: grid;
    grid-template-rows: auto auto 1fr auto auto;
    grid-row-gap: 18px;
    align-content: start;
    padding: 8px 8px 4px 0;
  }
  h2 {
    font-size: 46px;
    line-height: 1.14;
    font-weight: 800;
    letter-spacing: -0.4px;
  }
  .meta {
    font-size: 20px;
    font-weight: 700;
    color: #facc15;
  }
  .body {
    font-size: 22px;
    line-height: 1.5;
    font-weight: 500;
    color: #e9ecff;
    overflow: hidden;
  }
  .actions {
    display: grid;
    grid-auto-flow: column;
    grid-column-gap: 20px;
    justify-content: start;
    align-items: center;
  }
  .hint {
    display: inline-flex;
    align-items: center;
    grid-column-gap: 8px;
    font-size: 17px;
    font-weight: 600;
    color: var(--muted);
  }
</style>