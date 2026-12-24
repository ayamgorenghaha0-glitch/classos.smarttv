<script lang="ts">
  import { onMount, tick } from 'svelte';
  import Icon from './Icon.svelte';
  import logoUrl from '../../assets/logo.png';
  import { focusable } from '../nav/focusable';
  import { nav } from '../nav/nav.svelte';
  import {
    linkTeacherUniqId,
    loadTeacherSession,
    type TeacherSession
  } from '../services/teacherLibrary';
  import { initContentFromApi } from '../stores/contentStore.svelte';

  /** Sesi login opsional membawa flag premium akun (mis. akun demo). */
  type LoginSession = TeacherSession & {
    is_premium?: boolean;
    isPremium?: boolean;
    /** Akun demo lokal: login langsung, tanpa teacher_user_id / API. */
    isDemo?: boolean;
  };

  interface Props {
    onSuccess: (session: LoginSession) => void;
    onClose: () => void;
    /** Pesan konteks opsional (mis. guard report/premium) yang tampil di atas panel auth. */
    notice?: string;
  }

  const QR_TTL_SECONDS = 180;

  let { onSuccess, onClose, notice = '' }: Props = $props();

  const existing = loadTeacherSession();
  let tokenValue = $state('');
  let session = $state<TeacherSession | null>(existing);
  let busy = $state(false);
  let errorMsg = $state('');
  let mode = $state<'qr' | 'token'>('qr');
  let tokenInput = $state<HTMLInputElement | null>(null);

  // QR visual + countdown state (auto-refresh saat waktu habis).
  let qrSeed = $state(1337);
  let remaining = $state(QR_TTL_SECONDS);

  const qrModules = $derived.by(() => {
    const n = 25;
    const cells: boolean[] = [];
    let seed = qrSeed >>> 0 || 1;
    const rand = (): number => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let i = 0; i < n * n; i++) cells.push(rand() > 0.5);
    const finder = (fx: number, fy: number): void => {
      for (let y = -1; y <= 7; y++) {
        for (let x = -1; x <= 7; x++) {
          const px = fx + x;
          const py = fy + y;
          if (px < 0 || py < 0 || px >= n || py >= n) continue;
          const inOuter = x >= 0 && x <= 6 && y >= 0 && y <= 6;
          const edge = x === 0 || x === 6 || y === 0 || y === 6;
          const core = x >= 2 && x <= 4 && y >= 2 && y <= 4;
          cells[py * n + px] = inOuter ? edge || core : false;
        }
      }
    };
    finder(0, 0);
    finder(n - 7, 0);
    finder(0, n - 7);
    return { n, cells };
  });

  const countdownLabel = $derived.by(() => {
    const s = Math.max(0, remaining);
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  });
  const progressScale = $derived(Math.max(0, Math.min(1, remaining / QR_TTL_SECONDS)));

  $effect(() => {
    if (mode !== 'qr') return;
    const timer = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        remaining = QR_TTL_SECONDS;
        qrSeed = (qrSeed + 7919) >>> 0;
      }
    }, 1000);
    return () => clearInterval(timer);
  });

  onMount(() => {
    void tick().then(() => {
      nav.focus('modal', 0);
      const root = document.querySelector('.teacher-login');
      if (root && !root.contains(document.activeElement)) {
        const first = root.querySelector('.focusable');
        if (first instanceof HTMLElement) first.focus({ preventScroll: true });
      }
    });
  });

  async function switchMode(next: 'qr' | 'token'): Promise<void> {
    if (busy) return;
    if (mode !== next) {
      mode = next;
      errorMsg = '';
      if (next === 'qr') remaining = QR_TTL_SECONDS;
    }
    if (next === 'token') {
      await tick();
      tokenInput?.focus({ preventScroll: true });
      // Pastikan posisi fokus D-Pad (nav store) ikut pindah ke input token.
      const idx = Array.from(
        document.querySelectorAll('.teacher-login .focusable')
      ).filter((el) => el.getBoundingClientRect().width > 0).indexOf(tokenInput as HTMLElement);
      if (idx >= 0) nav.focus('modal', idx);
      tokenInput?.focus({ preventScroll: true });
    }
  }

  async function submitToken(): Promise<void> {
    if (busy) return;
    const clean = tokenValue.trim();
    if (!clean) {
      errorMsg = 'Token akun / kode uniq_id wajib diisi terlebih dahulu.';
      tokenInput?.focus();
      return;
    }
    busy = true;
    errorMsg = '';
    try {
      // School token accessToken is acquired/refreshed via POST /v1/login inside the service.
      const next = await linkTeacherUniqId(clean, session);
      session = next;
      tokenValue = '';
      // Pastikan katalog utama ikut memakai token sekolah yang baru berhasil login.
      void initContentFromApi(next.siteToken);
      onSuccess(next);
    } catch (err) {
      errorMsg =
        err instanceof Error && err.message.trim()
          ? err.message
          : 'Token akun tidak valid atau server tidak merespons. Silakan coba lagi.';
      await tick();
      tokenInput?.focus();
    } finally {
      busy = false;
    }
  }

  /** Login demo: bypass polling QR, langsung picu handler sukses yang sama. */
  function demoLogin(): void {
    if (busy) return;
    busy = true;
    errorMsg = '';
    onSuccess({
      accessToken: 'demo-dummy-token',
      refreshToken: '',
      siteToken: '',
      teacherUserId: '',
      teacherName: 'Akun Demo ClassOS',
      teacherPhoto: '',
      schoolName: '',
      is_premium: false,
      isPremium: false,
      isDemo: true
    });
  }

  function onTokenKeyDown(e: KeyboardEvent): void {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      void submitToken();
    }
  }

  /** Enter/Space pada kotak QR memicu login demo yang sama dengan klik. */
  function onQrDemoKeyDown(e: KeyboardEvent): void {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
      e.preventDefault();
      e.stopPropagation();
      demoLogin();
    }
  }

  /** Action susulan `focusable`: kembalikan tabindex 0 agar kotak QR ikut Tab order. */
  function tabbable(node: HTMLElement): void {
    node.tabIndex = 0;
  }
</script>

<div class="teacher-login" role="dialog" aria-modal="true" aria-label="Login ClassOS Family">
  <div class="tl-card">
    <!-- Left: Artwork + ClassOS badge -->
    <section class="tl-left" aria-hidden="true">
      <img class="tl-art" src={logoUrl} alt="" draggable="false" />
      <div class="tl-art-shade"></div>
      <div class="tl-badge">
        <span class="tl-badge-dot"></span>
        <span>ClassOS</span>
      </div>
      <div class="tl-art-caption">
        <p class="tl-art-eyebrow">ClassOS Family</p>
        <h3>Pustaka ClassOS Family di TV</h3>
        <p class="tl-art-sub">Nikmati playlist dan favorit yang dikelola langsung dari aplikasi mobile.</p>
        {#if session?.schoolName}
          <span class="tl-school">Sekolah: {session.schoolName}</span>
        {/if}
      </div>
    </section>

    <!-- Right: Auth panel -->
    <section class="tl-right">
      <div class="tl-top">
        <div>
          <h2 class="tl-title">Masuk ClassOS Family</h2>
          <p class="tl-subtitle">Gunakan HP dan Aplikasi SpeedID untuk Login (Scan atau Input kode MyID)</p>
        </div>
        <button
          type="button"
          class="tl-close"
          aria-label="Tutup"
          onclick={onClose}
          use:focusable={{ zone: 'modal', index: 2, onSelect: onClose }}
        >
          ✕
        </button>
      </div>

      {#if notice}
        <p class="tl-notice" role="status">{notice}</p>
      {/if}

      <div class="tl-tabs" role="tablist" aria-label="Metode login akun">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'qr'}
          class="tl-chip"
          class:selected={mode === 'qr'}
          onclick={() => void switchMode('qr')}
          use:focusable={{ zone: 'modal', index: 0, onSelect: () => void switchMode('qr') }}
        >
          Scan QRCode
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'token'}
          class="tl-chip"
          class:selected={mode === 'token'}
          onclick={() => void switchMode('token')}
          use:focusable={{ zone: 'modal', index: 1, onSelect: () => void switchMode('token') }}
        >
          Manual/Input
        </button>
      </div>

      {#if mode === 'qr'}
        <div class="tl-qr-panel">
          <div class="tl-qr-ring">
            <div
              class="tl-qr-card"
              role="button"
              tabindex="0"
              aria-label="Masuk dengan akun demo (klik kode QR)"
              onclick={demoLogin}
              onkeydown={onQrDemoKeyDown}
              use:focusable={{ zone: 'modal', index: 3, onSelect: demoLogin }}
              use:tabbable
            >
              <svg
                class="tl-qr-svg"
                viewBox={`0 0 ${qrModules.n} ${qrModules.n}`}
                shape-rendering="crispEdges"
                role="img"
                aria-label="Kode QR login ClassOS Family"
              >
                {#each qrModules.cells as on, i}
                  {#if on}
                    <rect
                      x={i % qrModules.n}
                      y={Math.floor(i / qrModules.n)}
                      width="1"
                      height="1"
                      fill="#0f172a"
                    />
                  {/if}
                {/each}
              </svg>
            </div>
          </div>

          <div class="tl-status">
            <div class="tl-status-row">
              <div class="tl-status-pill">
                <span class="tl-status-dot" aria-hidden="true"></span>
                <span>Menunggu pemindaian...</span>
              </div>
              <span class="tl-countdown">{countdownLabel}</span>
            </div>
            <div class="tl-countdown-track" aria-hidden="true">
              <div class="tl-countdown-fill" style:transform={`scaleX(${progressScale})`}></div>
            </div>
          </div>

          <p class="tl-steps">
            <strong>1.</strong> Buka Kamera &nbsp;·&nbsp; <strong>2.</strong> Pindai QR &nbsp;·&nbsp;
            <strong>3.</strong> Konfirmasi di HP
          </p>

          {#if session?.teacherUserId}
            <p class="tl-linked">Terhubung: {session.teacherName || session.teacherUserId}</p>
          {/if}
        </div>
      {:else}
        <div class="tl-token-panel" aria-busy={busy}>
          <label class="tl-field">
            <span>Token Akun</span>
            <input
              bind:this={tokenInput}
              type="text"
              autocomplete="off"
              autocapitalize="off"
              spellcheck="false"
              disabled={busy}
              bind:value={tokenValue}
              oninput={() => {
                if (errorMsg) errorMsg = '';
              }}
              onkeydown={onTokenKeyDown}
              placeholder="Masukkan token / uniq_id akun..."
              use:focusable={{
                zone: 'modal',
                index: 3,
                onSelect: () => tokenInput?.focus()
              }}
            />
          </label>

          <div class="tl-actions">
            <button
              type="button"
              class="tl-btn primary"
              class:muted={!tokenValue.trim()}
              disabled={busy}
              aria-disabled={!tokenValue.trim()}
              onclick={() => void submitToken()}
              use:focusable={{ zone: 'modal', index: 4, onSelect: submitToken }}
            >
              <Icon name="check" size={22} />
              <span>{busy ? 'Memverifikasi...' : 'Masuk & Buka Pustaka'}</span>
            </button>
            <button
              type="button"
              class="tl-btn ghost"
              disabled={busy}
              onclick={onClose}
              use:focusable={{ zone: 'modal', index: 5, onSelect: onClose }}
            >
              Batal
            </button>
          </div>

          {#if busy}
            <p class="tl-loading" role="status">Menghubungi server ClassOS &amp; memverifikasi token...</p>
          {:else if session?.teacherUserId}
            <p class="tl-linked">Terhubung: {session.teacherName || session.teacherUserId}</p>
          {/if}

          {#if errorMsg}
            <p class="tl-error" role="alert">{errorMsg}</p>
          {/if}
        </div>
      {/if}

      <p class="tl-speedid-note">
        Note: Aplikasi SpeedID bisa didownload di Playstore / App Store.
      </p>
      <p class="tl-hint">D-Pad untuk pindah fokus · Enter untuk pilih/isi · Back/Esc untuk tutup</p>
    </section>
  </div>
</div>

<style>
  .teacher-login {
    position: fixed;
    inset: 0;
    z-index: 120;
    display: grid;
    place-items: center;
    background: rgba(4, 7, 22, 0.88);
    backdrop-filter: blur(12px);
    font-family: var(--app-font-family, 'Plus Jakarta Sans', system-ui, sans-serif);
  }
  .tl-card {
    width: min(72rem, 94vw);
    height: min(41rem, 92vh);
    display: grid;
    grid-template-columns: 46fr 54fr;
    border-radius: 1.75rem;
    background: linear-gradient(155deg, #171f44 0%, #0d1330 100%);
    border: 1px solid rgba(255, 255, 255, 0.12);
    box-shadow: 0 2rem 6rem rgba(0, 0, 0, 0.6);
    overflow: hidden;
  }

  /* ---------- Left artwork panel ---------- */
  .tl-left {
    position: relative;
    overflow: hidden;
    background: radial-gradient(circle at 30% 20%, #312e81, #0b1026 75%);
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
  }
  .tl-art {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    user-select: none;
  }
  .tl-art-shade {
    position: absolute;
    inset: 0;
    background: linear-gradient(
      to bottom,
      rgba(8, 12, 30, 0.35) 0%,
      rgba(8, 12, 30, 0.05) 38%,
      rgba(8, 12, 30, 0.88) 100%
    );
  }
  .tl-badge {
    position: absolute;
    top: 1.5rem;
    left: 1.5rem;
    z-index: 2;
    display: inline-flex;
    align-items: center;
    gap: 0.55rem;
    padding: 0.5rem 1.1rem;
    border-radius: 999px;
    font-size: 1.3rem;
    font-weight: 800;
    letter-spacing: 0.02em;
    color: #f3f5ff;
    background: rgba(11, 16, 32, 0.65);
    backdrop-filter: blur(8px);
    border: 1px solid rgba(255, 255, 255, 0.18);
  }
  .tl-badge-dot {
    width: 0.65rem;
    height: 0.65rem;
    border-radius: 50%;
    background: #a855f7;
    box-shadow: 0 0 0.75rem #a855f7;
  }
  .tl-art-caption {
    position: relative;
    z-index: 2;
    padding: 2.25rem 2.5rem;
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
  }
  .tl-art-eyebrow {
    font-size: 0.9rem;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.12em;
    color: #c4b5fd;
    margin: 0;
  }
  .tl-art-caption h3 {
    margin: 0;
    font-size: 1.9rem;
    font-weight: 800;
    line-height: 1.2;
    color: #f8fafc;
  }
  .tl-art-sub {
    margin: 0;
    font-size: 1rem;
    line-height: 1.5;
    color: #cbd5e1;
    max-width: 24rem;
  }
  .tl-school {
    align-self: flex-start;
    margin-top: 0.4rem;
    padding: 0.3rem 0.8rem;
    border-radius: 999px;
    font-size: 0.85rem;
    font-weight: 600;
    background: rgba(255, 255, 255, 0.12);
    color: #e2e8f0;
  }

  /* ---------- Right auth panel ---------- */
  .tl-right {
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 0.95rem;
    padding: 1.9rem 2.5rem;
    min-width: 0;
  }
  .tl-top {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 1rem;
  }
  .tl-title {
    margin: 0;
    font-size: 2rem;
    font-weight: 800;
    letter-spacing: -0.02em;
    color: #f8fafc;
  }
  .tl-subtitle {
    margin: 0.3rem 0 0;
    font-size: 0.95rem;
    color: #b9c2e6;
  }
  .tl-close {
    width: 2.75rem;
    height: 2.75rem;
    flex-shrink: 0;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.08);
    color: #e2e8f0;
    font-size: 1.15rem;
    font-weight: 700;
  }

  .tl-notice {
    margin: 0;
    padding: 0.75rem 1rem;
    border-radius: 0.8rem;
    background: rgba(245, 158, 11, 0.16);
    border: 1px solid rgba(251, 191, 36, 0.5);
    color: #fde68a;
    font-size: 0.95rem;
    font-weight: 600;
    line-height: 1.45;
  }

  .tl-tabs {
    display: flex;
    gap: 0.75rem;
    padding: 0.3rem;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.05);
    align-self: flex-start;
  }
  .tl-chip {
    padding: 0.65rem 1.5rem;
    border-radius: 999px;
    font-size: 1rem;
    font-weight: 700;
    color: #cbd5e1;
    background: transparent;
    border: 1px solid transparent;
  }
  .tl-chip.selected {
    background: rgba(124, 58, 237, 0.42);
    color: #f3e8ff;
    border-color: rgba(168, 85, 247, 0.65);
  }

  /* ---------- QR tab ---------- */
  .tl-qr-panel {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1rem;
    width: 100%;
  }
  .tl-qr-ring {
    padding: 0.25rem;
    border-radius: 1.35rem;
    background: linear-gradient(135deg, rgba(124, 58, 237, 0.85), rgba(192, 132, 252, 0.4));
    box-shadow: 0 1rem 2.5rem rgba(124, 58, 237, 0.25);
  }
  .tl-qr-card {
    width: 11.5rem;
    height: 11.5rem;
    padding: 0.85rem;
    border-radius: 1.1rem;
    background: #ffffff;
    display: grid;
    place-items: center;
  }
  .tl-qr-svg {
    width: 100%;
    height: 100%;
    display: block;
    image-rendering: pixelated;
  }
  .tl-status {
    width: 100%;
    max-width: 25rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.6rem;
  }
  .tl-status-row {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }
  .tl-status-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.55rem;
    padding: 0.5rem 1.1rem;
    border-radius: 999px;
    background: rgba(15, 23, 42, 0.85);
    border: 1px solid rgba(255, 255, 255, 0.12);
    font-size: 0.95rem;
    font-weight: 600;
    color: #e2e8f0;
  }
  .tl-status-dot {
    width: 0.6rem;
    height: 0.6rem;
    border-radius: 50%;
    background: #a855f7;
    box-shadow: 0 0 0.6rem #a855f7;
    animation: dot-pulse 1.6s ease-in-out infinite;
  }
  @keyframes dot-pulse {
    0%, 100% { opacity: 1; transform: scale(1); }
    50% { opacity: 0.45; transform: scale(0.8); }
  }
  .tl-countdown {
    font-size: 0.95rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    color: #cbd5e1;
  }
  .tl-countdown-track {
    width: 100%;
    height: 0.25rem;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.1);
    overflow: hidden;
  }
  .tl-countdown-fill {
    width: 100%;
    height: 100%;
    border-radius: inherit;
    background: linear-gradient(90deg, #7c3aed, #a855f7);
    transform-origin: left center;
  }
  .tl-steps {
    margin: 0.15rem 0 0;
    font-size: 0.92rem;
    color: #cbd5e1;
    text-align: center;
  }
  .tl-steps strong {
    color: #f8fafc;
    font-weight: 800;
  }

  /* ---------- Token tab ---------- */
  .tl-token-panel {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
    width: 100%;
    padding-top: 0.5rem;
  }
  .tl-field {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    font-size: 1rem;
    font-weight: 700;
    color: #e2e8f0;
  }
  .tl-field input {
    height: 3.6rem;
    padding: 0 1.15rem;
    border-radius: 0.9rem;
    background: rgba(6, 10, 28, 0.88);
    border: 2px solid rgba(255, 255, 255, 0.18);
    color: #ffffff;
    font-size: 1.2rem;
    outline: none;
    user-select: text;
  }
  .tl-field input:focus {
    border-color: #c084fc;
  }
  .tl-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.85rem;
  }
  .tl-btn {
    min-height: 3.3rem;
    padding: 0 1.5rem;
    border-radius: 0.9rem;
    display: inline-flex;
    align-items: center;
    gap: 0.6rem;
    font-weight: 800;
    font-size: 1.05rem;
    background: rgba(255, 255, 255, 0.1);
    color: #ffffff;
  }
  .tl-btn.primary {
    background: linear-gradient(135deg, #7c3aed, #6d28d9);
  }
  .tl-btn.ghost {
    background: rgba(255, 255, 255, 0.07);
    color: #cbd5e1;
  }
  .tl-btn:disabled {
    opacity: 0.65;
  }
  .tl-btn.muted {
    opacity: 0.75;
  }
  .tl-loading {
    margin: 0;
    font-size: 0.95rem;
    font-weight: 600;
    color: #fde047;
  }

  .tl-linked {
    margin: 0;
    font-size: 0.9rem;
    font-weight: 600;
    color: #86efac;
    text-align: center;
  }
  .tl-token-panel .tl-linked {
    text-align: left;
  }
  .tl-error {
    margin: 0;
    padding: 0.7rem 1rem;
    border-radius: 0.8rem;
    background: rgba(239, 68, 68, 0.18);
    border: 1px solid rgba(248, 113, 113, 0.45);
    color: #fecaca;
    font-size: 0.92rem;
    font-weight: 600;
  }
  .tl-speedid-note {
    margin: 0;
    font-size: 0.85rem;
    font-weight: 600;
    color: #93a4d8;
    text-align: center;
  }
  .tl-hint {
    margin: auto 0 0;
    font-size: 0.8rem;
    color: #94a3b8;
    text-align: center;
  }

  :global(.teacher-login .focusable.is-focused) {
    outline: 3px solid #ffffff !important;
    outline-offset: 3px;
    box-shadow: 0 0 0 6px rgba(168, 85, 247, 0.45);
  }
</style>
