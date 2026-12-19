<script lang="ts">
  import { onDestroy, untrack } from 'svelte';
  import { focusable } from '../nav/focusable';

  export type LoginStatus = 'waiting' | 'verifying' | 'expired';

  interface Props {
    status?: LoginStatus;
    /** Data URL / path gambar QR (hitam-putih murni). Kosong => placeholder QR. */
    qrSrc?: string | null;
    /** Detik sebelum kode QR kedaluwarsa (default 180). */
    ttlSeconds?: number;
    onrefresh?: () => void;
    onexpire?: () => void;
    /** Dipanggil saat login terkonfirmasi (status menjadi 'verifying'). */
    onSuccess?: (token?: string) => void;
    /** Snippet maskot kustom (opsional — default logo ClassOS). */
    mascot?: import('svelte').Snippet;
  }

  const QR_TTL_SECONDS = 180;

  if (import.meta.env.DEV) {
    console.info('QA: Press L or Enter on LoginView to simulate QR login');
  }

  let {
    status = $bindable('waiting' as LoginStatus),
    qrSrc = null,
    ttlSeconds = QR_TTL_SECONDS,
    onrefresh,
    onexpire,
    onSuccess,
    mascot
  }: Props = $props();

  const QR_SIZE = 320;
  const SEGMENTS = Array.from({ length: 16 }, (_, i) => i);

  /** Placeholder QR deterministik untuk preview saat qrSrc belum tersedia. */
  const placeholderModules = $derived.by(() => {
    const n = 25;
    const cells: boolean[] = [];
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let i = 0; i < n * n; i++) cells.push(rand() > 0.52);
    // Finder patterns (3 pojok) selalu solid agar terbaca sebagai QR.
    const finder = (fx: number, fy: number) => {
      for (let y = 0; y < 7; y++) {
        for (let x = 0; x < 7; x++) {
          const edge = x === 0 || x === 6 || y === 0 || y === 6;
          const core = x >= 2 && x <= 4 && y >= 2 && y <= 4;
          cells[(fy + y) * n + (fx + x)] = edge || core;
        }
      }
    };
    finder(0, 0);
    finder(n - 7, 0);
    finder(0, n - 7);
    return { n, cells };
  });

  let remaining = $state(untrack(() => ttlSeconds));
  let qrFading = $state(false);
  let qaSimulating = false;
  let timer: ReturnType<typeof setInterval> | undefined;
  let fadeTimer: ReturnType<typeof setTimeout> | undefined;
  let simTimer: ReturnType<typeof setTimeout> | undefined;

  function resetCountdown(): void {
    remaining = ttlSeconds;
    clearInterval(timer);
    timer = undefined;
    if (status === 'waiting') startTimer();
  }

  // Regenerasi sesi QR: fade halus lalu minta parent mengganti qrSrc.
  function regenerateQr(): void {
    qrFading = true;
    clearTimeout(fadeTimer);
    fadeTimer = setTimeout(() => {
      onrefresh?.();
      qrFading = false;
    }, 260);
  }

  function startTimer(): void {
    clearInterval(timer);
    timer = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        remaining = ttlSeconds;
        regenerateQr();
      }
    }, 1000);
  }

  const progressScale = $derived(Math.max(0, remaining / ttlSeconds));
  const countdownLabel = $derived.by(() => {
    const s = Math.max(0, Math.ceil(remaining));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  });

  // Countdown hanya berjalan saat 'waiting'; reset tiap kali status/qrSrc berubah.
  $effect(() => {
    void status;
    void qrSrc;
    resetCountdown();
    if (status === 'verifying' && !qaSimulating) onSuccess?.();
    return () => {
      clearInterval(timer);
      clearTimeout(fadeTimer);
    };
  });

  function refresh(): void {
    onrefresh?.();
  }

  // Simulasi login QA: 'verifying' 1200ms lalu onSuccess dengan token demo.
  function simulateLogin(): void {
    if (status !== 'waiting') return;
    qaSimulating = true;
    status = 'verifying';
    clearTimeout(simTimer);
    simTimer = setTimeout(() => {
      qaSimulating = false;
      console.log('[LOGIN] simTimer fired, calling onSuccess', Boolean(onSuccess));
      onSuccess?.('qa-demo-token');
    }, 1200);
  }

  // Tombol "Muat Ulang Kode" juga merespons tombol OK/Enter remote.
  function onKeyDown(e: KeyboardEvent): void {
    if (import.meta.env.DEV && status === 'waiting' && (e.key === 'l' || e.key === 'L' || e.key === 'Enter')) {
      e.preventDefault();
      simulateLogin();
      return;
    }
    if (status !== 'expired') return;
    if (e.key === 'Enter' || e.key === 'OK' || e.key === ' ') {
      e.preventDefault();
      refresh();
    }
  }

  onDestroy(() => clearTimeout(simTimer));
</script>

<svelte:window onkeydown={onKeyDown} />

<div
  class="login-root"
  role="dialog"
  aria-modal="true"
  aria-label="Masuk ke ClassOS"
  use:focusable={{ zone: 'modal', index: 0 }}
>
  <!-- Aurora ambient background -->
  <div class="aurora aurora-a" aria-hidden="true"></div>
  <div class="aurora aurora-b" aria-hidden="true"></div>

  <main class="card">
    <!-- Left panel: mascot -->
    <section class="panel panel-left">
      <div class="logo-badge">ClassOS</div>
      <div class="mascot-slot">
        {#if mascot}
          {@render mascot()}
        {:else}
          <img class="mascot" src="/src/assets/logo.png" alt="Maskot ClassOS" draggable="false" />
        {/if}
      </div>
    </section>

    <!-- Right panel: QR login -->
    <section class="panel panel-right">
      <div class="right-inner">
        <div class="heading-group">
          <h1 class="heading">Masuk ke ClassOS</h1>
          <p class="subtitle">Pindai kode QR dengan kamera HP untuk langsung masuk.</p>
        </div>

        {#if status === 'verifying'}
          <div class="qr-stage qr-stage-verify">
            <div class="seg-bar" aria-hidden="true">
              {#each SEGMENTS as i}
                <span class="seg" style:--i={i}></span>
              {/each}
            </div>
            <h2 class="verify-heading">Menghubungkan akunmu...</h2>
            <div class="verify-steps" aria-label="Progres masuk">
              <span class="vstep vstep-done">✓ QR Terbaca</span>
              <span class="vstep vstep-active">● Sinkronisasi</span>
              <span class="vstep">○ Beranda</span>
            </div>
          </div>
        {:else if status === 'expired'}
          <div class="qr-stage qr-stage-expired">
            <button
              class="reload-btn"
              type="button"
              use:focusable={{ zone: 'modal', index: 1, onSelect: refresh }}
              onclick={refresh}
            >
              Muat Ulang Kode
            </button>
          </div>
        {:else}
          <div class="qr-ring">
            <div class="qr-box" class:fading={qrFading}>
              {#if qrSrc}
                <img class="qr-img" src={qrSrc} alt="Kode QR login ClassOS" width={QR_SIZE} height={QR_SIZE} draggable="false" />
              {:else}
                <svg
                  class="qr-svg"
                  viewBox={`0 0 ${placeholderModules.n} ${placeholderModules.n}`}
                  width={QR_SIZE}
                  height={QR_SIZE}
                  shape-rendering="crispEdges"
                  role="img"
                  aria-label="Kode QR login ClassOS"
                >
                  {#each placeholderModules.cells as on, i}
                    {#if on}<rect x={i % placeholderModules.n} y={Math.floor(i / placeholderModules.n)} width="1" height="1" fill="#000" />{/if}
                  {/each}
                </svg>
              {/if}
            </div>
          </div>

          <div class="status-wrap">
            <div class="status-row">
              <div class="status-pill">
                <span class="status-dot" aria-hidden="true"></span>
                <span class="status-text">Menunggu pemindaian...</span>
              </div>
              <span class="countdown-label">{countdownLabel}</span>
            </div>
            <div class="countdown-track" aria-hidden="true">
              <div class="countdown-fill" style:transform={`scaleX(${progressScale})`}></div>
            </div>
          </div>

          <p class="steps"><strong>1.</strong> Buka Kamera &nbsp;•&nbsp; <strong>2.</strong> Pindai QR &nbsp;•&nbsp; <strong>3.</strong> Konfirmasi di HP</p>
        {/if}
      </div>
    </section>
  </main>
</div>

<style>
  .login-root {
    position: absolute;
    inset: 0;
    overflow: hidden;
    background: #0b1020;
    display: grid;
    place-items: center;
    font-family: var(--app-font-family, 'Plus Jakarta Sans', system-ui, sans-serif);
  }

  /* ---------- Aurora background (GPU: transform + opacity saja) ---------- */
  .aurora {
    position: absolute;
    border-radius: 50%;
    filter: blur(9rem);
    pointer-events: none;
    will-change: opacity, transform;
  }
  .aurora-a {
    width: 46rem;
    height: 46rem;
    left: -10rem;
    top: -14rem;
    background: radial-gradient(circle, rgba(124, 58, 237, 0.28), transparent 65%);
    animation: aurora-breathe-a 11s ease-in-out infinite;
  }
  .aurora-b {
    width: 52rem;
    height: 52rem;
    right: -16rem;
    bottom: -18rem;
    background: radial-gradient(circle, rgba(49, 46, 129, 0.5), transparent 65%);
    animation: aurora-breathe-b 14s ease-in-out infinite;
  }
  @keyframes aurora-breathe-a {
    0%, 100% { opacity: 0.45; transform: translate3d(0, 0, 0) scale(1); }
    50% { opacity: 0.9; transform: translate3d(2rem, 1.5rem, 0) scale(1.06); }
  }
  @keyframes aurora-breathe-b {
    0%, 100% { opacity: 0.5; transform: translate3d(0, 0, 0) scale(1.04); }
    50% { opacity: 0.95; transform: translate3d(-2rem, -1rem, 0) scale(0.98); }
  }

  /* ---------- Card ---------- */
  .card {
    position: relative;
    z-index: 1;
    width: min(72rem, 92vw);
    height: min(40rem, 86vh);
    display: grid;
    grid-template-columns: 55fr 45fr;
    border-radius: 1.75rem;
    background: rgba(22, 29, 53, 0.85);
    border: 1px solid rgba(255, 255, 255, 0.1);
    overflow: hidden;
    box-shadow: 0 2rem 6rem rgba(2, 6, 23, 0.55);
  }

  .panel {
    position: relative;
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .panel-left {
    align-items: stretch;
    justify-content: stretch;
    padding: 0;
  }
  .panel-right {
    align-items: center;
    justify-content: center;
    padding: 1.5rem;
  }

  .logo-badge {
    position: absolute;
    top: 1.25rem;
    left: 1.25rem;
    z-index: 2;
    font-weight: 800;
    font-size: 1.375rem;
    letter-spacing: 0.02em;
    color: #f3f5ff;
    padding: 0.5rem 1rem;
    border-radius: 999px;
    background: rgba(11, 16, 32, 0.6);
    backdrop-filter: blur(8px);
    border: 1px solid rgba(255, 255, 255, 0.16);
  }

  /* ---------- Mascot (CSS-only float, GPU) ---------- */
  .mascot-slot {
    width: 100%;
    height: 100%;
    border-radius: 1.25rem;
    overflow: hidden;
    position: relative;
  }
  .mascot-slot :global(img),
  .mascot {
    width: 100%;
    height: 100%;
    object-fit: cover;
    animation: mascot-float 6s ease-in-out infinite;
    will-change: transform;
    filter: drop-shadow(0 1.5rem 3rem rgba(124, 58, 237, 0.35));
  }
  @keyframes mascot-float {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-0.375rem); }
  }

  /* ---------- Right panel ---------- */
  .right-inner {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 0;
    width: 100%;
  }

  .heading-group {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
  }

  .heading {
    font-family: 'Plus Jakarta Sans', var(--app-font-family, system-ui, sans-serif);
    font-weight: 700;
    font-size: 2rem;
    letter-spacing: -0.02em;
    line-height: 1.15;
    color: #f8fafc;
  }
  .subtitle {
    font-family: 'Inter', var(--app-font-family, system-ui, sans-serif);
    font-size: 1rem;
    font-weight: 400;
    line-height: 1.5;
    color: #cbd5e1;
    max-width: 20rem;
  }

  /* ---------- QR stage ---------- */
  .qr-stage {
    display: grid;
    place-items: center;
    min-height: 22rem;
    margin-block: 1.5rem;
  }

  /* Flat QR: no tilt, no glow on the code itself. Shimmer hanya di ring luar. */
  .qr-ring {
    position: relative;
    margin-block: 1.5rem;
    padding: 0.1875rem;
    border-radius: 1.125rem;
    background: rgba(124, 58, 237, 0.35);
    animation: qr-ring-breathe 3.5s ease-in-out infinite;
    will-change: opacity;
  }
  /* Halo conic yang berputar di belakang ring — QR di dalam tetap flat 0deg. */
  .qr-ring::before {
    content: '';
    position: absolute;
    inset: -0.375rem;
    border-radius: 1.375rem;
    background: conic-gradient(
      from 0deg,
      transparent 0deg,
      rgba(124, 58, 237, 0.55) 40deg,
      #c084fc 80deg,
      rgba(124, 58, 237, 0.55) 120deg,
      transparent 160deg,
      transparent 360deg
    );
    filter: blur(0.625rem);
    opacity: 0.6;
    z-index: -1;
    animation: qr-shimmer 5s linear infinite;
    will-change: transform;
  }
  @keyframes qr-shimmer {
    to { transform: rotate(360deg); }
  }
  @keyframes qr-ring-breathe {
    0%, 100% { opacity: 0.8; }
    50% { opacity: 1; }
  }

  .qr-box {
    width: 13rem;
    height: 13rem;
    padding: 0.875rem;
    border-radius: 1rem;
    background: #ffffff;
    display: grid;
    place-items: center;
    transition: opacity 0.26s ease;
  }
  .qr-box.fading {
    opacity: 0;
  }
  .qr-img,
  .qr-svg {
    display: block;
    width: 100%;
    height: 100%;
    image-rendering: pixelated;
  }

  /* ---------- Verifying state ---------- */
  .qr-stage-verify {
    gap: 1.25rem;
  }

  /* Segmented bar: 16 segmen lavender terisi kiri→kanan selama 1200ms. */
  .seg-bar {
    width: 16rem;
    height: 2rem;
    padding: 0.25rem;
    border: 2px solid #a78bfa;
    border-radius: 0.375rem;
    display: flex;
    gap: 0.25rem;
    background: rgba(11, 16, 32, 0.5);
  }
  .seg {
    flex: 1;
    border-radius: 0.15rem;
    background: #a78bfa;
    opacity: 0;
    will-change: opacity;
    animation: seg-fill 75ms linear forwards;
    animation-delay: calc(var(--i, 0) * 75ms);
  }
  @keyframes seg-fill {
    to { opacity: 1; }
  }

  .verify-heading {
    font-family: 'Plus Jakarta Sans', var(--app-font-family, system-ui, sans-serif);
    font-size: 1.25rem;
    font-weight: 700;
    color: #f8fafc;
    letter-spacing: -0.01em;
    margin: 0;
  }

  .verify-steps {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    font-size: 0.875rem;
    font-weight: 500;
    color: #94a3b8;
  }
  .vstep-active {
    color: #e2e8f0;
  }
  .vstep-done {
    color: #34d399;
  }

  /* ---------- Expired state ---------- */
  .reload-btn {
    min-width: 18rem;
    padding: 1rem 2rem;
    border-radius: 0.875rem;
    font-size: 1.25rem;
    font-weight: 700;
    color: #ffffff;
    background: linear-gradient(135deg, #7c3aed, #4f46e5);
    border: 1px solid rgba(168, 85, 247, 0.55);
    transition: transform 0.15s ease, box-shadow 0.15s ease;
  }
  .reload-btn:global(.is-focused),
  .reload-btn:focus-visible {
    transform: scale(1.04);
    box-shadow: 0 0 0 0.1875rem rgba(255, 255, 255, 0.9), 0 0 2rem rgba(124, 58, 237, 0.6);
  }

  /* ---------- Status pill + countdown ---------- */
  .status-wrap {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.75rem;
    width: 100%;
    max-width: 24rem;
    margin-bottom: 0.5rem;
  }
  .status-row {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }
  .countdown-label {
    font-size: 0.875rem;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    color: #94a3b8;
  }
  .status-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.625rem;
    padding: 0.625rem 1.25rem;
    border-radius: 999px;
    background: rgba(15, 23, 42, 0.85);
    border: 1px solid rgba(255, 255, 255, 0.1);
    font-size: 1rem;
    font-weight: 600;
    color: #e2e8f0;
  }
  .status-dot {
    width: 0.625rem;
    height: 0.625rem;
    border-radius: 50%;
    background: #a855f7;
    box-shadow: 0 0 0.625rem #a855f7;
    animation: dot-pulse 1.6s ease-in-out infinite;
    will-change: opacity, transform;
  }
  @keyframes dot-pulse {
    0%, 100% { opacity: 1; transform: scale(1); }
    50% { opacity: 0.45; transform: scale(0.8); }
  }
  .countdown-track {
    width: 100%;
    height: 0.25rem;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.08);
    overflow: hidden;
  }
  .countdown-fill {
    width: 100%;
    height: 100%;
    border-radius: inherit;
    background: linear-gradient(90deg, #7c3aed, #a855f7);
    transform-origin: left center;
    will-change: transform;
  }

  .steps {
    font-size: 0.875rem;
    font-weight: 400;
    color: #94a3b8;
    letter-spacing: 0.01em;
    margin-top: 0.25rem;
  }
  .steps strong {
    font-weight: 700;
    color: #e2e8f0;
  }
</style>
