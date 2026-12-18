<script lang="ts">
  interface Props {
    src: string;
    alt?: string;
    loading?: 'lazy' | 'eager';
    /** Dipanggil saat gambar utama gagal dimuat (parent biasanya fallback ke CategoryArt). */
    onerror?: () => void;
  }
  let { src, alt = '', loading = 'lazy', onerror }: Props = $props();
</script>

<!-- Pola Netflix/Spotify TV: layer blur ambient mengisi letterbox,
     layer depan contain menjaga gambar utuh 100%. -->
<span class="smart-img">
  <img class="si-blur" src={src} alt="" aria-hidden="true" {loading} />
  <img class="si-fg" src={src} alt={alt} {loading} onerror={onerror} />
</span>

<style>
  .smart-img {
    position: absolute;
    inset: 0;
    display: block;
    overflow: hidden;
  }
  .si-blur {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    filter: blur(18px) brightness(0.45);
    transform: scale(1.15);
  }
  .si-fg {
    position: relative;
    z-index: 1;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
</style>
