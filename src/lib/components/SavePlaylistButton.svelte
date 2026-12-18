<script lang="ts">
  import { focusable } from '../nav/focusable';
  import { savedPlaylist, type SavedPlaylistItem } from '../stores/playlist.svelte';
  import type { Zone } from '../types';

  interface Props {
    /** Item Playlist Saya yang di-toggle (lihat toSavedItem / toEduSong). */
    item: SavedPlaylistItem;
    onaction: (message: string) => void;
    zone: Zone;
    index?: number;
    row?: number;
    col?: number;
  }

  let { item, onaction, zone, index, row, col }: Props = $props();

  const saved = $derived(savedPlaylist.has(item.id));

  function toggleSave(): void {
    const added = savedPlaylist.toggle(item);
    onaction(added ? 'Ditambahkan ke Playlist Saya' : 'Dihapus dari Playlist Saya');
  }
</script>

<button
  type="button"
  class="save-pill"
  class:saved
  aria-pressed={saved}
  aria-label={saved ? 'Tersimpan di Playlist Saya' : 'Tambah ke Playlist Saya'}
  data-nav-stop
  onclick={(e) => e.stopPropagation()}
  onkeydown={(e) => {
    // Cegah double-toggle: Enter/Space pada tombol terfokus memicu klik native
    // (→ nav.activate → toggleSave) SEALAH keydown window sudah memanggil
    // nav.select → toggleSave. preventDefault menekan klik native tanpa
    // menghentikan propagasi keydown ke window.
    if (e.key === 'Enter' || e.key === ' ') e.preventDefault();
  }}
  use:focusable={{ zone, index, row, col, onSelect: toggleSave }}
>
  {saved ? '✓ Tersimpan' : '+ Playlist'}
</button>

<style>
  .save-pill {
    height: 28px;
    padding: 0 12px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    white-space: nowrap;
    font-size: 12.5px;
    font-weight: 800;
    letter-spacing: 0.1px;
    color: #f8fafc;
    background: rgba(0, 0, 0, 0.5);
    border: 1.5px solid rgba(255, 255, 255, 0.55);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
    transition: background 160ms ease, border-color 160ms ease, color 160ms ease;
  }
  .save-pill.saved {
    color: #ffffff;
    background: linear-gradient(135deg, #16a34a, #22c55e);
    border-color: #bbf7d0;
    box-shadow: 0 2px 10px rgba(34, 197, 94, 0.55);
  }

  /* Focus ring tegas: D-Pad (.is-focused), keyboard (:focus-visible), dan mouse (:hover).
     Hanya satu elemen .is-focused aktif per waktu — kartu induk melepas ring-nya
     saat pill disorot, jadi sorotan selalu eksklusif di tombol ini. */
  .save-pill:global(.is-focused),
  .save-pill:focus-visible {
    transform: scale(1.08);
    border-color: #ffffff;
    box-shadow:
      0 0 0 2px #ffffff,
      0 0 0 5px rgba(124, 58, 237, 0.6),
      0 0 16px rgba(255, 255, 255, 0.7);
  }
  .save-pill:hover {
    border-color: rgba(255, 255, 255, 0.9);
  }
</style>
