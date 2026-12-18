<script lang="ts">
  import { onDestroy } from 'svelte';
  import Icon from './Icon.svelte';
  import {
    settings,
    PROFILES,
    LIMIT_OPTIONS,
    QUALITY_OPTIONS,
    AUDIO_RESOLUTION_OPTIONS,
    AUDIO_OUTPUT_OPTIONS,
    type ProfileId
  } from '../settings.svelte';

  interface Props {
    focusedRow: number;
    focusedCol: number;
    active: boolean;
    onFocusCell: (row: number, col: number) => void;
    onNotify: (message: string) => void;
  }
  let { focusedRow, focusedCol, active, onFocusCell, onNotify }: Props = $props();

  const limitLabel = $derived(LIMIT_OPTIONS.find((o) => o.id === settings.dailyLimit)?.label ?? '');
  const qualityLabel = $derived(QUALITY_OPTIONS.find((o) => o.id === settings.quality)?.label ?? '');
  const audioResLabel = $derived(
    AUDIO_RESOLUTION_OPTIONS.find((o) => o.id === settings.audioResolution)?.label ?? ''
  );
  const audioOutLabel = $derived(
    AUDIO_OUTPUT_OPTIONS.find((o) => o.id === settings.audioOutput)?.label ?? ''
  );

  let testing = $state(false);
  let testResult = $state('');
  let testTimer: ReturnType<typeof setTimeout> | undefined;

  let rootEl = $state<HTMLElement | null>(null);
  // D-Pad: pastikan sel fokus selalu terlihat (scroll panel bila perlu).
  $effect(() => {
    if (!active) return;
    void focusedRow;
    void focusedCol;
    const target = rootEl?.querySelector<HTMLElement>('.focused');
    target?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });

  function pickProfile(id: ProfileId): void {
    if (id === 'add') {
      onNotify('Tambah profil segera hadir');
    } else {
      settings.setProfile(id);
      onNotify(`Profil aktif: ${id === 'bagus' ? 'Bagus' : 'Mode Keluarga'}`);
    }
  }

  function stepLimit(dir: 1 | -1): void {
    settings.cycleLimit(dir);
    onNotify(`Batas belajar: ${LIMIT_OPTIONS.find((o) => o.id === settings.dailyLimit)?.label ?? ''}`);
  }

  function stepQuality(dir: 1 | -1): void {
    settings.cycleQuality(dir);
    onNotify(`Kualitas: ${QUALITY_OPTIONS.find((o) => o.id === settings.quality)?.label ?? ''}`);
  }

  function stepAudioRes(dir: 1 | -1): void {
    settings.cycleAudioResolution(dir);
    onNotify(
      `Resolusi Audio: ${AUDIO_RESOLUTION_OPTIONS.find((o) => o.id === settings.audioResolution)?.label ?? ''}`
    );
  }

  function stepAudioOut(dir: 1 | -1): void {
    settings.cycleAudioOutput(dir);
    onNotify(
      `Output Audio: ${AUDIO_OUTPUT_OPTIONS.find((o) => o.id === settings.audioOutput)?.label ?? ''}`
    );
  }

  function testConnection(): void {
    if (testing) return;
    testing = true;
    testResult = '';
    testTimer = setTimeout(() => {
      testing = false;
      testResult = 'Stabil · 38 ms';
      onNotify('Koneksi Wi-Fi stabil (38 ms)');
    }, 900);
  }

  export function activateCurrent(): void {
    if (!active) return;
    if (focusedRow === 0) {
      if (focusedCol < 3) pickProfile(PROFILES[focusedCol].id);
      else if (focusedCol === 3) stepAudioRes(-1);
      else stepAudioRes(1);
    } else if (focusedRow === 1) {
      if (focusedCol === 0) stepLimit(-1);
      else if (focusedCol === 1 || focusedCol === 2) stepLimit(1);
      else if (focusedCol === 3) stepAudioOut(-1);
      else stepAudioOut(1);
    } else if (focusedRow === 2) {
      if (focusedCol === 0) {
        settings.toggleFilter();
        onNotify(`Filter Anak: ${settings.contentFilter ? 'Aktif' : 'Nonaktif'}`);
      } else {
        settings.toggleNavSound();
        onNotify(`Suara Navigasi: ${settings.navSound ? 'Aktif' : 'Nonaktif'}`);
      }
    } else if (focusedRow === 3) {
      if (focusedCol === 0) stepQuality(-1);
      else if (focusedCol === 1 || focusedCol === 2) stepQuality(1);
      else testConnection();
    } else if (focusedRow === 4) {
      if (focusedCol === 0) {
        settings.toggleAutoplay();
        onNotify(`Putar Otomatis: ${settings.autoplay ? 'Aktif' : 'Nonaktif'}`);
      } else {
        onNotify('ClassOS™ Family v1.0.0-VIDAA');
      }
    }
  }

  onDestroy(() => clearTimeout(testTimer));
</script>

<section class="settings" bind:this={rootEl} aria-label="Pengaturan">
  <header class="s-head">
    <div class="s-title">
      <Icon name="gear" size={30} />
      <div>
        <h1>Pengaturan</h1>
        <p>Profil keluarga, resolusi &amp; output audio TV, serta perangkat Hisense VIDAA OS.</p>
      </div>
    </div>
  </header>

  <div class="cols">
    <!-- Left Column -->
    <div class="panel">
      <h2>Profil &amp; Kontrol Orang Tua</h2>

      <div class="chips">
        {#each PROFILES as p, i (p.id)}
          <button
            type="button"
            class="chip"
            class:selected={settings.profile === p.id}
            class:add={p.id === 'add'}
            class:focused={active && focusedRow === 0 && focusedCol === i}
            onclick={() => pickProfile(p.id)}
            onmouseenter={() => onFocusCell(0, i)}
          >
            {#if p.id !== 'add'}
              <span class="avatar">{p.initial}</span>
            {/if}
            <span class="ptext">
              <strong>{p.name}</strong>
              {#if p.sub}<small>{p.sub}</small>{/if}
            </span>
          </button>
        {/each}
      </div>

      <div class="cycle-row" class:row-lit={active && focusedRow === 1 && focusedCol < 3}>
        <span class="label">Batas Waktu Belajar</span>
        <div class="stepper">
          <button
            type="button"
            class="step-arrow"
            class:focused={active && focusedRow === 1 && focusedCol === 0}
            aria-label="Kurangi batas waktu"
            onclick={() => stepLimit(-1)}
            onmouseenter={() => onFocusCell(1, 0)}
          >
            ◀
          </button>
          <button
            type="button"
            class="step-val"
            class:focused={active && focusedRow === 1 && focusedCol === 1}
            onclick={() => stepLimit(1)}
            onmouseenter={() => onFocusCell(1, 1)}
          >
            {limitLabel}
          </button>
          <button
            type="button"
            class="step-arrow"
            class:focused={active && focusedRow === 1 && focusedCol === 2}
            aria-label="Tambah batas waktu"
            onclick={() => stepLimit(1)}
            onmouseenter={() => onFocusCell(1, 2)}
          >
            ▶
          </button>
        </div>
      </div>

      <button
        type="button"
        class="row"
        class:focused={active && focusedRow === 2 && focusedCol === 0}
        onclick={() => settings.toggleFilter()}
        onmouseenter={() => onFocusCell(2, 0)}
      >
        <span class="label">Filter Konten Usia Anak</span>
        <span class="val">
          <span class="switch" class:on={settings.contentFilter}><span class="knob"></span></span>
          {settings.contentFilter ? 'Aktif' : 'Nonaktif'}
        </span>
      </button>

      <h2 class="sub-h2">Tampilan &amp; Pemutaran</h2>

      <div class="cycle-row" class:row-lit={active && focusedRow === 3 && focusedCol < 3}>
        <span class="label">Kualitas Visual &amp; Sampul</span>
        <div class="stepper">
          <button
            type="button"
            class="step-arrow"
            class:focused={active && focusedRow === 3 && focusedCol === 0}
            aria-label="Kualitas sebelumnya"
            onclick={() => stepQuality(-1)}
            onmouseenter={() => onFocusCell(3, 0)}
          >
            ◀
          </button>
          <button
            type="button"
            class="step-val"
            class:focused={active && focusedRow === 3 && focusedCol === 1}
            onclick={() => stepQuality(1)}
            onmouseenter={() => onFocusCell(3, 1)}
          >
            {qualityLabel}
          </button>
          <button
            type="button"
            class="step-arrow"
            class:focused={active && focusedRow === 3 && focusedCol === 2}
            aria-label="Kualitas berikutnya"
            onclick={() => stepQuality(1)}
            onmouseenter={() => onFocusCell(3, 2)}
          >
            ▶
          </button>
        </div>
      </div>

      <button
        type="button"
        class="row"
        class:focused={active && focusedRow === 4 && focusedCol === 0}
        onclick={() => settings.toggleAutoplay()}
        onmouseenter={() => onFocusCell(4, 0)}
      >
        <span class="label">Putar Otomatis Antrean Berikutnya</span>
        <span class="val">
          <span class="switch" class:on={settings.autoplay}><span class="knob"></span></span>
          {settings.autoplay ? 'Aktif' : 'Nonaktif'}
        </span>
      </button>
    </div>

    <!-- Right Column: Audio & Device -->
    <div class="panel">
      <h2>Pengaturan Audio Smart TV</h2>

      <div class="cycle-row" class:row-lit={active && focusedRow === 0 && focusedCol >= 3}>
        <span class="label">Resolusi Audio</span>
        <div class="stepper">
          <button
            type="button"
            class="step-arrow"
            class:focused={active && focusedRow === 0 && focusedCol === 3}
            aria-label="Resolusi audio sebelumnya"
            onclick={() => stepAudioRes(-1)}
            onmouseenter={() => onFocusCell(0, 3)}
          >
            ◀
          </button>
          <button
            type="button"
            class="step-val wide"
            class:focused={active && focusedRow === 0 && focusedCol === 4}
            onclick={() => stepAudioRes(1)}
            onmouseenter={() => onFocusCell(0, 4)}
          >
            {audioResLabel}
          </button>
          <button
            type="button"
            class="step-arrow"
            class:focused={active && focusedRow === 0 && focusedCol === 5}
            aria-label="Resolusi audio berikutnya"
            onclick={() => stepAudioRes(1)}
            onmouseenter={() => onFocusCell(0, 5)}
          >
            ▶
          </button>
        </div>
      </div>

      <div class="cycle-row" class:row-lit={active && focusedRow === 1 && focusedCol >= 3}>
        <span class="label">Output Audio</span>
        <div class="stepper">
          <button
            type="button"
            class="step-arrow"
            class:focused={active && focusedRow === 1 && focusedCol === 3}
            aria-label="Output audio sebelumnya"
            onclick={() => stepAudioOut(-1)}
            onmouseenter={() => onFocusCell(1, 3)}
          >
            ◀
          </button>
          <button
            type="button"
            class="step-val wide"
            class:focused={active && focusedRow === 1 && focusedCol === 4}
            onclick={() => stepAudioOut(1)}
            onmouseenter={() => onFocusCell(1, 4)}
          >
            {audioOutLabel}
          </button>
          <button
            type="button"
            class="step-arrow"
            class:focused={active && focusedRow === 1 && focusedCol === 5}
            aria-label="Output audio berikutnya"
            onclick={() => stepAudioOut(1)}
            onmouseenter={() => onFocusCell(1, 5)}
          >
            ▶
          </button>
        </div>
      </div>

      <button
        type="button"
        class="row"
        class:focused={active && focusedRow === 2 && focusedCol === 1}
        onclick={() => settings.toggleNavSound()}
        onmouseenter={() => onFocusCell(2, 1)}
      >
        <span class="label">Efek Suara Navigasi Remote</span>
        <span class="val">
          <span class="switch" class:on={settings.navSound}><span class="knob"></span></span>
          {settings.navSound ? 'Aktif' : 'Nonaktif'}
        </span>
      </button>

      <h2 class="sub-h2">Jaringan &amp; Perangkat VIDAA</h2>

      <div class="info-row">
        <span class="label">Status Wi-Fi</span>
        <span class="val ok"><Icon name="wifi" size={20} /> Terhubung · Rumah</span>
      </div>

      <button
        type="button"
        class="row action"
        class:focused={active && focusedRow === 3 && focusedCol === 3}
        onclick={testConnection}
        onmouseenter={() => onFocusCell(3, 3)}
      >
        <span class="label">{testing ? 'Menguji koneksi...' : 'Uji Koneksi'}</span>
        <span class="val">{testResult || 'Tekan OK'}</span>
      </button>

      <button
        type="button"
        class="row action"
        class:focused={active && focusedRow === 4 && focusedCol === 1}
        onclick={() => onNotify('ClassOS™ Family v1.0.0-VIDAA · 1920x1080')}
        onmouseenter={() => onFocusCell(4, 1)}
      >
        <span class="label">Tentang ClassOS™ Family</span>
        <span class="val">v1.0.0-VIDAA <Icon name="chevRight" size={18} /></span>
      </button>
    </div>
  </div>
</section>

<style>
  .settings {
    height: 100%;
    display: flex;
    flex-direction: column;
    gap: 18px;
    min-height: 0;
  }

  .s-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-shrink: 0;
  }

  .s-title {
    display: flex;
    align-items: center;
    gap: 14px;
    color: var(--violet-light);
  }

  .s-title h1 {
    font-size: 30px;
    font-weight: 800;
    color: var(--text);
    line-height: 1.1;
  }

  .s-title p {
    margin-top: 2px;
    font-size: 15px;
    color: var(--muted);
  }

  .cols {
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 22px;
  }

  .panel {
    padding: 22px 24px;
    border-radius: 18px;
    background: rgba(18, 25, 61, 0.78);
    border: 1px solid var(--line);
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-height: 0;
    overflow-y: auto;
    overflow-x: hidden;
    scrollbar-width: thin;
  }

  h2 {
    font-size: 18px;
    font-weight: 800;
    color: var(--violet-light);
  }

  .sub-h2 {
    margin-top: 6px;
  }

  .chips {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 10px;
  }

  .chip {
    height: 68px;
    padding: 0 12px;
    border-radius: 12px;
    display: flex;
    align-items: center;
    gap: 10px;
    background: rgba(255, 255, 255, 0.06);
    border: 2px solid rgba(255, 255, 255, 0.12);
    transition: transform 140ms ease-out, box-shadow 140ms ease-out;
  }

  .chip.add {
    justify-content: center;
    border-style: dashed;
  }

  .chip.selected {
    background: linear-gradient(135deg, rgba(124, 58, 237, 0.55), rgba(168, 85, 247, 0.45));
    border-color: var(--violet-light);
  }

  .avatar {
    width: 34px;
    height: 34px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    font-size: 16px;
    font-weight: 800;
    color: #090e26;
    background: linear-gradient(145deg, var(--gold), #fb923c);
    flex-shrink: 0;
  }

  .ptext {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .ptext strong {
    font-size: 15px;
    font-weight: 700;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .ptext small {
    font-size: 12px;
    color: var(--muted);
  }

  .row,
  .cycle-row {
    height: 54px;
    padding: 0 18px;
    border-radius: 12px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    background: rgba(255, 255, 255, 0.06);
    border: 2px solid transparent;
    transition: transform 140ms ease-out, box-shadow 140ms ease-out, border-color 140ms ease-out;
  }

  .cycle-row.row-lit {
    background: rgba(124, 58, 237, 0.16);
    border-color: rgba(168, 85, 247, 0.45);
  }

  .row.action {
    background: linear-gradient(90deg, rgba(124, 58, 237, 0.42), rgba(168, 85, 247, 0.32));
    border-color: rgba(168, 85, 247, 0.35);
  }

  .info-row {
    height: 44px;
    padding: 0 10px;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .label {
    font-size: 16px;
    font-weight: 700;
    color: var(--text);
  }

  .val {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    font-size: 15px;
    font-weight: 600;
    color: #dce2ff;
  }

  .val.ok {
    color: var(--green);
  }

  .stepper {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }

  .step-arrow {
    width: 34px;
    height: 34px;
    border-radius: 8px;
    display: grid;
    place-items: center;
    font-size: 13px;
    font-weight: 800;
    color: var(--text);
    background: rgba(255, 255, 255, 0.1);
    border: 2px solid rgba(255, 255, 255, 0.18);
    transition: transform 140ms ease-out, box-shadow 140ms ease-out;
  }

  .step-val {
    min-width: 158px;
    height: 34px;
    padding: 0 12px;
    border-radius: 8px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 14px;
    font-weight: 700;
    color: var(--gold);
    background: rgba(6, 9, 26, 0.6);
    border: 2px solid rgba(250, 204, 21, 0.35);
    transition: transform 140ms ease-out, box-shadow 140ms ease-out;
  }

  .step-val.wide {
    min-width: 196px;
  }

  .switch {
    width: 50px;
    height: 28px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.22);
    position: relative;
  }

  .switch.on {
    background: var(--violet);
  }

  .knob {
    position: absolute;
    left: 4px;
    top: 4px;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: #ffffff;
    transition: transform 140ms ease-out;
  }

  .switch.on .knob {
    transform: translate3d(22px, 0, 0);
  }

  .focused {
    transform: translate3d(0, 0, 0) scale(1.04);
    border-color: var(--focus) !important;
    box-shadow: 0 0 0 3px var(--focus), 0 0 16px rgba(168, 85, 247, 0.55);
    z-index: 4;
  }
</style>
