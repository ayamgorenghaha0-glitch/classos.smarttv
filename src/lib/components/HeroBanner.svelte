<script lang="ts">
  import Icon from './Icon.svelte';
  import { focusable } from '../nav/focusable';
  import type { HeroSlide } from '../types';

  interface Props {
    slides: HeroSlide[];
    onaction: (message: string) => void;
  }
  let { slides, onaction }: Props = $props();

  let index = $state(0);
  const slide = $derived(slides[index]);
  let imgError = $state(false);
  $effect(() => { void slide?.imageUrl; void slide?.id; imgError = false; });

  function go(delta: number): void {
    const n = slides.length;
    index = (index + delta + n) % n;
  }

  // Auto-advance 8 dtk; timer di-reset setiap `index` berubah.
  $effect(() => {
    void index;
    const t = setTimeout(() => go(1), 8000);
    return () => clearTimeout(t);
  });
</script>

<section class="hero">
  <div class="copy">
    <span class="badge">{slide.badge}</span>
    <h1>{slide.titleTop} <span class="accent">{slide.titleAccent}</span></h1>
    <p>{slide.description}</p>
    <div class="ctas">
      <button
        class="btn btn-primary play"
        use:focusable={{
          zone: 'hero',
          index: 1,
          onSelect: () => onaction(`Memutar: ${slide.titleTop} ${slide.titleAccent}`)
        }}
      >
        <Icon name="play" size={18} /> Play Sekarang
      </button>
      <button
        class="btn btn-ghost detail"
        use:focusable={{ zone: 'hero', index: 2, onSelect: () => onaction('Detail konten') }}
      >
        <Icon name="info" size={20} /> Detail
      </button>
    </div>
  </div>

  <div class="visual">
    {#if slide.imageUrl && !imgError}
      <img src={slide.imageUrl} alt={slide.titleTop} loading="lazy" onerror={() => (imgError = true)} />
      <div class="hero-mask" aria-hidden="true"></div>
    {:else}
      <div class="thumb" style:background={slide.gradient ?? 'linear-gradient(135deg,#0ea5e9,#1e3a8a)'}>
        <span class="g1"><Icon name={slide.visualIcons[0]} size={84} strokeWidth={1.4} /></span>
        <span class="g2"><Icon name={slide.visualIcons[1]} size={40} strokeWidth={1.6} /></span>
      </div>
    {/if}
  </div>

  <button class="arrow left" use:focusable={{ zone: 'hero', index: 0, onSelect: () => go(-1) }}>
    <Icon name="chevLeft" size={22} />
  </button>
  <button class="arrow right" use:focusable={{ zone: 'hero', index: 3, onSelect: () => go(1) }}>
    <Icon name="chevRight" size={22} />
  </button>

  <div class="dots">
    {#each slides as s, i (s.id)}
      <span class="d" class:on={i === index}></span>
    {/each}
  </div>
</section>

<style>
  .hero {
    position: relative;
    height: 100%;
    padding: 32px 440px 54px 96px;
    border-radius: 14px;
    overflow: hidden;
    background:
      radial-gradient(circle at 82% 45%, rgba(168, 85, 247, 0.26), transparent 50%),
      linear-gradient(115deg, #223082 0%, #37257c 55%, #4c217a 100%);
    border: 1px solid var(--line);
  }
  .copy {
    position: relative;
    z-index: 1;
    display: grid;
    justify-items: start;
  }
  .badge {
    height: 30px;
    padding: 0 14px;
    border-radius: 8px;
    display: inline-flex;
    align-items: center;
    font-size: 14px;
    font-weight: 800;
    letter-spacing: 0.7px;
    background: var(--green-2);
    color: #ffffff;
  }
  h1 {
    margin-top: 16px;
    font-size: 42px;
    line-height: 1.15;
    font-weight: 800;
  }
  h1 .accent {
    color: var(--gold);
  }
  p {
    margin-top: 14px;
    max-width: 880px;
    font-size: 20px;
    line-height: 1.45;
    font-weight: 500;
    color: #cbd5f0;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .ctas {
    margin-top: 24px;
    display: grid;
    grid-auto-flow: column;
    grid-column-gap: 16px;
  }
  .btn.play,
  .btn.detail {
    height: 52px;
    padding: 0 28px;
    font-size: 19px;
    grid-column-gap: 10px;
  }
  .btn.detail {
    background: transparent;
    border: 1px solid rgba(255, 255, 255, 0.35);
  }

  .visual {
    position: absolute;
    right: 0;
    top: 0;
    width: 60%;
    height: 100%;
  }
  .hero-mask { position: absolute; inset: 0; background: linear-gradient(90deg, #0F172A 0%, rgba(15,23,42,.85) 45%, transparent 100%); pointer-events: none; }
  .visual img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    mask-image: linear-gradient(90deg, transparent, #000 40%);
  }
  .thumb {
    position: absolute;
    right: 150px;
    top: 50%;
    transform: translateY(-50%);
    width: 280px;
    height: 190px;
    border-radius: 14px;
    overflow: hidden;
    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5);
    display: grid;
    place-items: center;
    color: rgba(255, 255, 255, 0.9);
  }
  .g1 { display: grid; }
  .g2 {
    position: absolute;
    right: 18px;
    bottom: 14px;
    opacity: 0.8;
  }

  .arrow {
    position: absolute;
    top: 50%;
    margin-top: -24px;
    width: 48px;
    height: 48px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: rgba(10, 15, 38, 0.82);
    border: 1px solid rgba(255, 255, 255, 0.25);
  }
  .arrow.left { left: 16px; }
  .arrow.right { right: 16px; }

  .dots {
    position: absolute;
    left: 50%;
    bottom: 16px;
    transform: translateX(-50%);
    display: grid;
    grid-auto-flow: column;
    grid-column-gap: 10px;
    align-items: center;
  }
  .d {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.35);
  }
  .d.on {
    width: 28px;
    border-radius: 6px;
    background: var(--violet-2);
  }
</style>
