<script lang="ts">
  import { onMount, tick, untrack } from 'svelte';
  import { focusable } from '../nav/focusable';
  import { nav } from '../nav/nav.svelte';

  type Step = 'gate' | 'plans' | 'success';

  interface Props {
    onClose: () => void;
    /** Step awal modal: 'gate' (popup premium untuk guest) atau 'plans' (pasca-login non-premium). */
    initialStep?: 'gate' | 'plans';
    /** Step 1: tombol Login -> buka TeacherLoginModal (Step 2). */
    onLogin?: () => void;
    /** Step 1: tombol batal -> tutup gate DAN buang pendingPremiumItem. */
    onGateClose?: () => void;
    /** Step 4: aktivasi demo selesai -> App menandai premium & memutar konten pending. */
    onActivated?: (planLabel: string, start: Date, end: Date) => void;
  }

  let {
    onClose,
    initialStep = 'plans',
    onLogin,
    onGateClose,
    onActivated
  }: Props = $props();

  const PLANS = [
    { name: '1 bulan', months: 1 },
    { name: '3 bulan', months: 3 },
    { name: '6 bulan', months: 6 },
    { name: '1 tahun', months: 12 }
  ] as const;

  const MONTHS_ID = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  // initialStep hanya dibaca saat mount (modal di-remount tiap kali dibuka).
  let step = $state<Step>(untrack(() => initialStep));
  let planIndex = $state(0);

  const selectedPlan = $derived(PLANS[planIndex] ?? PLANS[0]);

  function addMonthsClamped(base: Date, months: number): Date {
    const d = new Date(base.getTime());
    const day = d.getDate();
    d.setDate(1);
    d.setMonth(d.getMonth() + months);
    const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(day, lastDay));
    return d;
  }

  function fmtId(d: Date): string {
    return `${d.getDate()} ${MONTHS_ID[d.getMonth()]} ${d.getFullYear()}`;
  }

  const periodLabel = $derived.by(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = addMonthsClamped(start, selectedPlan.months);
    return `Start: ${fmtId(start)} until ${fmtId(end)}`;
  });

  onMount(() => {
    void tick().then(() => nav.focus('modal', 0));
  });

  async function goStep(next: Step): Promise<void> {
    step = next;
    await tick();
    nav.focus('modal', 0);
  }

  function selectPlan(i: number): void {
    planIndex = i;
  }

  /** Demo/QA: webhook pembayaran belum live — kotak QRIS / tombol simulasi
   *  langsung melanjutkan ke Step 4 dengan paket yang sedang dipilih. */
  function simulatePayment(): void {
    void goStep('success');
  }

  function confirmActivation(): void {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = addMonthsClamped(start, selectedPlan.months);
    onActivated?.(`Paket ${selectedPlan.name}`, start, end);
  }
</script>

<div class="premium-modal" role="dialog" aria-modal="true" aria-label="Premium ClassOS Family">
  <div class="pm-card" class:wide={step !== 'gate'}>
    {#if step === 'gate'}
      <div class="pm-gate">
        <p class="pm-gate-text">
          Konten ini adalah konten premium (berlangganan). Silahkan login untuk proses
          selanjutnya.
        </p>
        <div class="pm-actions">
          <button
            type="button"
            class="pm-btn primary"
            onclick={() => onLogin?.()}
            use:focusable={{ zone: 'modal', index: 0, onSelect: () => onLogin?.() }}
          >
            Login
          </button>
          <button
            type="button"
            class="pm-btn ghost"
            onclick={() => (onGateClose ?? onClose)()}
            use:focusable={{
              zone: 'modal',
              index: 1,
              onSelect: () => (onGateClose ?? onClose)()
            }}
          >
            Nanti Saja
          </button>
        </div>
      </div>
    {:else if step === 'plans'}
      <h2 class="pm-title">
        Terimakasih, untuk berlangganan ClassOS Family silahkan memilih 4 paket berikut:
      </h2>

      <div class="pm-body">
        <div class="pm-plans" role="listbox" aria-label="Pilih paket langganan">
          {#each PLANS as plan, i}
            <button
              type="button"
              role="option"
              aria-selected={planIndex === i}
              class="pm-plan"
              class:selected={planIndex === i}
              onclick={() => selectPlan(i)}
              use:focusable={{ zone: 'modal', index: i, onSelect: () => selectPlan(i) }}
            >
              <span class="pm-plan-radio" aria-hidden="true">
                {planIndex === i ? '◉' : '○'}
              </span>
              <span class="pm-plan-label">Paket {plan.name}</span>
            </button>
          {/each}
        </div>

        <div class="pm-qris">
          <p class="pm-qris-label">Scan QRIS berikut :</p>
          <button
            type="button"
            class="pm-qris-box"
            aria-label="Kode QRIS pembayaran — ketuk untuk simulasi pembayaran"
            onclick={simulatePayment}
            use:focusable={{ zone: 'modal', index: 4, onSelect: simulatePayment }}
          >
            <svg class="pm-qr-svg" viewBox="0 0 21 21" shape-rendering="crispEdges" aria-hidden="true">
              <g fill="#0f172a">
                <rect x="0" y="0" width="7" height="7" /><rect x="1" y="1" width="5" height="5" fill="#ffffff" /><rect x="2" y="2" width="3" height="3" />
                <rect x="14" y="0" width="7" height="7" /><rect x="15" y="1" width="5" height="5" fill="#ffffff" /><rect x="16" y="2" width="3" height="3" />
                <rect x="0" y="14" width="7" height="7" /><rect x="1" y="15" width="5" height="5" fill="#ffffff" /><rect x="2" y="16" width="3" height="3" />
                <rect x="9" y="1" width="2" height="2" /><rect x="12" y="3" width="2" height="2" />
                <rect x="10" y="6" width="2" height="2" /><rect x="3" y="9" width="2" height="2" />
                <rect x="7" y="10" width="2" height="2" /><rect x="12" y="9" width="2" height="2" />
                <rect x="16" y="10" width="2" height="2" /><rect x="9" y="13" width="2" height="2" />
                <rect x="13" y="14" width="2" height="2" /><rect x="10" y="17" width="2" height="2" />
                <rect x="16" y="17" width="2" height="2" /><rect x="18" y="13" width="2" height="2" />
              </g>
            </svg>
            <span class="pm-qris-hint">Ketuk untuk simulasi pembayaran (demo)</span>
          </button>
          <p class="pm-qris-note">Note: Pembayaran menggunakan QRIS</p>
          <button
            type="button"
            class="pm-btn primary pm-sim"
            onclick={simulatePayment}
            use:focusable={{ zone: 'modal', index: 5, onSelect: simulatePayment }}
          >
            Simulasikan Pembayaran Berhasil
          </button>
        </div>
      </div>

      <div class="pm-actions">
        <button
          type="button"
          class="pm-btn ghost"
          onclick={onClose}
          use:focusable={{ zone: 'modal', index: 6, onSelect: onClose }}
        >
          Nanti Saja
        </button>
      </div>
    {:else}
      <div class="pm-success">
        <span class="pm-success-badge" aria-hidden="true">✓</span>
        <p class="pm-success-text">
          Selamat, Paket {selectedPlan.name} ClassOS Family sudah aktif. Selamat menikmati
          semua konten edukasi kami.
        </p>
        <p class="pm-period">{periodLabel}</p>
        <div class="pm-actions">
          <button
            type="button"
            class="pm-btn primary"
            onclick={confirmActivation}
            use:focusable={{ zone: 'modal', index: 0, onSelect: confirmActivation }}
          >
            OK
          </button>
        </div>
      </div>
    {/if}
  </div>
</div>

<style>
  .premium-modal {
    position: fixed;
    inset: 0;
    z-index: 120;
    display: grid;
    place-items: center;
    background: rgba(4, 7, 22, 0.72);
    backdrop-filter: blur(10px);
    font-family: var(--app-font-family, 'Plus Jakarta Sans', system-ui, sans-serif);
  }
  .pm-card {
    width: min(30rem, 92vw);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1.25rem;
    padding: 2rem 2rem;
    border-radius: 1.5rem;
    background: linear-gradient(155deg, #1b2350 0%, #0d1330 100%);
    border: 1px solid rgba(255, 255, 255, 0.12);
    box-shadow: 0 1.5rem 4rem rgba(0, 0, 0, 0.55);
    text-align: center;
  }
  .pm-card.wide {
    width: min(58rem, 94vw);
    text-align: left;
  }

  /* ---------- Step 1: gate ---------- */
  .pm-gate {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1.5rem;
    width: 100%;
  }
  .pm-gate-text {
    margin: 0;
    font-size: 1.05rem;
    line-height: 1.55;
    font-weight: 600;
    color: #dbe2ff;
  }

  .pm-actions {
    display: flex;
    gap: 0.85rem;
    justify-content: center;
    flex-wrap: wrap;
  }
  .pm-btn {
    min-height: 3.1rem;
    padding: 0 2rem;
    border-radius: 0.9rem;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-weight: 800;
    font-size: 1.05rem;
    color: #ffffff;
    background: rgba(255, 255, 255, 0.1);
    border: 1px solid rgba(255, 255, 255, 0.14);
  }
  .pm-btn.primary {
    background: linear-gradient(135deg, #7c3aed, #6d28d9);
    border-color: transparent;
  }
  .pm-btn.ghost {
    color: #cbd5e1;
    background: rgba(255, 255, 255, 0.07);
  }

  /* ---------- Step 3: plans + QRIS ---------- */
  .pm-title {
    margin: 0;
    font-size: 1.35rem;
    font-weight: 800;
    letter-spacing: -0.01em;
    line-height: 1.35;
    color: #f8fafc;
    text-align: center;
  }
  .pm-body {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 2rem;
    width: 100%;
    align-items: start;
  }
  .pm-plans {
    display: flex;
    flex-direction: column;
    gap: 0.7rem;
  }
  .pm-plan {
    display: flex;
    align-items: center;
    gap: 0.8rem;
    width: 100%;
    min-height: 3.4rem;
    padding: 0.6rem 1.1rem;
    border-radius: 0.9rem;
    border: 1.5px solid rgba(255, 255, 255, 0.14);
    background: rgba(255, 255, 255, 0.05);
    color: #e2e8f0;
    font-size: 1.05rem;
    font-weight: 700;
    text-align: left;
  }
  .pm-plan.selected {
    border-color: rgba(168, 85, 247, 0.8);
    background: rgba(124, 58, 237, 0.22);
    color: #f3e8ff;
  }
  .pm-plan-radio {
    font-size: 1.1rem;
    color: #a78bfa;
    width: 1.4rem;
    text-align: center;
  }
  .pm-qris {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.7rem;
    padding: 1.1rem;
    border-radius: 1.1rem;
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid rgba(255, 255, 255, 0.1);
  }
  .pm-qris-label {
    margin: 0;
    font-size: 1rem;
    font-weight: 800;
    color: #f8fafc;
  }
  .pm-qris-box {
    width: 9.5rem;
    height: 9.5rem;
    padding: 0.6rem;
    border-radius: 0.9rem;
    background: #ffffff;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.4rem;
    cursor: pointer;
  }
  .pm-qr-svg {
    width: 6.5rem;
    height: 6.5rem;
    display: block;
    image-rendering: pixelated;
  }
  .pm-qris-hint {
    font-size: 0.62rem;
    font-weight: 700;
    color: #64748b;
    text-align: center;
    line-height: 1.25;
  }
  .pm-qris-note {
    margin: 0;
    font-size: 0.85rem;
    font-weight: 600;
    color: #b9c2e6;
    text-align: center;
  }
  .pm-sim {
    width: 100%;
    min-height: 2.9rem;
    font-size: 0.95rem;
    padding: 0 1rem;
    background: rgba(255, 255, 255, 0.08);
    color: #e9d5ff;
    border-color: rgba(168, 85, 247, 0.4);
  }

  /* ---------- Step 4: success ---------- */
  .pm-success {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1rem;
    width: 100%;
  }
  .pm-success-badge {
    width: 4rem;
    height: 4rem;
    border-radius: 50%;
    display: grid;
    place-items: center;
    font-size: 2rem;
    font-weight: 800;
    color: #052e16;
    background: linear-gradient(135deg, #4ade80, #22c55e);
    box-shadow: 0 0 2rem rgba(74, 222, 128, 0.45);
  }
  .pm-success-text {
    margin: 0;
    font-size: 1.1rem;
    line-height: 1.55;
    font-weight: 600;
    color: #dbe2ff;
    text-align: center;
  }
  .pm-period {
    margin: 0;
    padding: 0.55rem 1.2rem;
    border-radius: 999px;
    font-size: 0.95rem;
    font-weight: 700;
    color: #e9d5ff;
    background: rgba(124, 58, 237, 0.2);
    border: 1px solid rgba(168, 85, 247, 0.45);
  }

  :global(.premium-modal .focusable.is-focused) {
    outline: 3px solid #ffffff !important;
    outline-offset: 3px;
    box-shadow: 0 0 0 6px rgba(168, 85, 247, 0.45);
  }
</style>
