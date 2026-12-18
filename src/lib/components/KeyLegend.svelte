<script lang="ts">
  import Icon from './Icon.svelte';
</script>

<footer class="legend">
  <span class="k"><span class="key"><Icon name="dpad" size={24} strokeWidth={1.6} /></span> Navigasi</span>
  <span class="k"><span class="key ok">OK</span> Pilih</span>
  <span class="k"><span class="key"><Icon name="back" size={18} /></span> Kembali</span>
  <span class="k"><span class="key"><Icon name="home" size={18} /></span> Beranda</span>
</footer>

<style>
  .legend {
    position: absolute;
    left: 272px;
    right: 0;
    bottom: 0;
    height: 52px;
    display: grid;
    grid-auto-flow: column;
    grid-column-gap: 64px;
    justify-content: center;
    align-items: center;
    background: rgba(6, 9, 26, 0.96);
    border-top: 1px solid var(--line);
    font-size: 16px;
    font-weight: 600;
    color: #dfe3ff;
    z-index: 28;
  }
  .k {
    display: inline-grid;
    grid-auto-flow: column;
    grid-column-gap: 10px;
    align-items: center;
  }
  .key {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    border: 1.5px solid rgba(255, 255, 255, 0.55);
  }
  .key.ok {
    width: 46px;
    border-radius: 999px;
    font-size: 14px;
    font-weight: 800;
  }
</style>
