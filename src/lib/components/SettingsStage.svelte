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
    FONT_STYLE_OPTIONS,
    FONT_SIZE_OPTIONS,
    type ProfileId,
    type FontStyleId,
    type FontSizeId
  } from '../settings.svelte';

  interface Props {
    focusedSide: 'left' | 'right';
    focusedRow: number;
    focusedItem: number;
    active: boolean;
    onFocusCell: (side: 'left' | 'right', row: number, item?: number) => void;
    onNotify: (message: string) => void;
  }
  let { focusedSide, focusedRow, focusedItem, active, onFocusCell, onNotify }: Props = $props();

  /** True bila sel (side,row[,item]) sedang fokus D-Pad. */
  const isFocused = (side: 'left' | 'right', row: number, item?: number): boolean =>
    active &&
    focusedSide === side &&
    focusedRow === row &&
    (item === undefined || focusedItem === item);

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
    void focusedSide;
    void focusedItem;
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

  function pickFontStyle(id: FontStyleId): void {
    settings.setFontStyle(id);
    onNotify(`Gaya Font: ${FONT_STYLE_OPTIONS.find((o) => o.id === id)?.label ?? ''}`);
  }

  function pickFontSize(id: FontSizeId): void {
    settings.setFontSize(id);
    onNotify(`Ukuran Font: ${FONT_SIZE_OPTIONS.find((o) => o.id === id)?.label ?? ''}`);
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
    if (focusedSide === 'left') {
      if (focusedRow === 0) {
        const p = PROFILES[focusedItem];
        if (p) pickProfile(p.id);
      } else if (focusedRow === 1) {
        stepLimit(1);
      } else if (focusedRow === 2) {
        settings.toggleFilter();
        onNotify(`Filter Anak: ${settings.contentFilter ? 'Aktif' : 'Nonaktif'}`);
      } else if (focusedRow === 3) {
        stepQuality(1);
      } else if (focusedRow === 4) {
        settings.toggleAutoplay();
        onNotify(`Putar Otomatis: ${settings.autoplay ? 'Aktif' : 'Nonaktif'}`);
      } else if (focusedRow === 5) {
        const opt = FONT_STYLE_OPTIONS[focusedItem];
        if (opt) pickFontStyle(opt.id);
      } else if (focusedRow === 6) {
        const opt = FONT_SIZE_OPTIONS[focusedItem];
        if (opt) pickFontSize(opt.id);
      }
    } else {
      if (focusedRow === 0) {
        stepAudioRes(1);
      } else if (focusedRow === 1) {
        stepAudioOut(1);
      } else if (focusedRow === 2) {
        settings.toggleNavSound();
        onNotify(`Suara Navigasi: ${settings.navSound ? 'Aktif' : 'Nonaktif'}`);
      } else if (focusedRow === 3) {
        testConnection();
      } else if (focusedRow === 4) {
        onNotify('ClassOS™ Family v1.0.0-VIDAA · 1920x1080');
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
            class:focused={isFocused('left', 0, i)}
            onclick={() => pickProfile(p.id)}
            onmouseenter={() => onFocusCell('left', 0, i)}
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

      <div
        class="cycle-row"
        class:focused={isFocused('left', 1)}
        role="button"
        tabindex="-1"
        onkeydown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            (e.currentTarget as HTMLElement).click();
          }
        }}
        onclick={() => stepLimit(1)}
        onmouseenter={() => onFocusCell('left', 1)}
      >
        <span class="label">Batas Waktu Belajar</span>
        <div class="stepper">
          <button
            type="button"
            tabindex="-1"
            class="step-arrow"
            aria-label="Kurangi batas waktu"
            onclick={(e) => {
              e.stopPropagation();
              stepLimit(-1);
            }}
          >
            ◀
          </button>
          <span class="step-val">{limitLabel}</span>
          <button
            type="button"
            tabindex="-1"
            class="step-arrow"
            aria-label="Tambah batas waktu"
            onclick={(e) => {
              e.stopPropagation();
              stepLimit(1);
            }}
          >
            ▶
          </button>
        </div>
      </div>

      <button
        type="button"
        class="row"
        class:focused={isFocused('left', 2)}
        onclick={() => settings.toggleFilter()}
        onmouseenter={() => onFocusCell('left', 2)}
      >
        <span class="label">Filter Konten Usia Anak</span>
        <span class="val">
          <span class="switch" class:on={settings.contentFilter}><span class="knob"></span></span>
          {settings.contentFilter ? 'Aktif' : 'Nonaktif'}
        </span>
      </button>

      <h2 class="sub-h2">Tampilan &amp; Pemutaran</h2>

      <div
        class="cycle-row"
        class:focused={isFocused('left', 3)}
        role="button"
        tabindex="-1"
        onkeydown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            (e.currentTarget as HTMLElement).click();
          }
        }}
        onclick={() => stepQuality(1)}
        onmouseenter={() => onFocusCell('left', 3)}
      >
        <span class="label">Kualitas Visual &amp; Sampul</span>
        <div class="stepper">
          <button
            type="button"
            tabindex="-1"
            class="step-arrow"
            aria-label="Kualitas sebelumnya"
            onclick={(e) => {
              e.stopPropagation();
              stepQuality(-1);
            }}
          >
            ◀
          </button>
          <span class="step-val">{qualityLabel}</span>
          <button
            type="button"
            tabindex="-1"
            class="step-arrow"
            aria-label="Kualitas berikutnya"
            onclick={(e) => {
              e.stopPropagation();
              stepQuality(1);
            }}
          >
            ▶
          </button>
        </div>
      </div>

      <button
        type="button"
        class="row"
        class:focused={isFocused('left', 4)}
        onclick={() => settings.toggleAutoplay()}
        onmouseenter={() => onFocusCell('left', 4)}
      >
        <span class="label">Putar Otomatis Antrean Berikutnya</span>
        <span class="val">
          <span class="switch" class:on={settings.autoplay}><span class="knob"></span></span>
          {settings.autoplay ? 'Aktif' : 'Nonaktif'}
        </span>
      </button>

      <div class="font-block" class:row-lit={isFocused('left', 5)}>
        <span class="label">Gaya Font</span>
        <div class="font-opts three">
          {#each FONT_STYLE_OPTIONS as opt, i (opt.id)}
            <button
              type="button"
              class="font-chip"
              class:selected={settings.fontStyle === opt.id}
              class:focused={isFocused('left', 5, i)}
              style:font-family={opt.family}
              onclick={() => pickFontStyle(opt.id)}
              onmouseenter={() => onFocusCell('left', 5, i)}
            >
              {opt.label}
            </button>
          {/each}
        </div>
      </div>

      <div class="font-block" class:row-lit={isFocused('left', 6)}>
        <span class="label">Ukuran</span>
        <div class="font-opts four">
          {#each FONT_SIZE_OPTIONS as opt, i (opt.id)}
            <button
              type="button"
              class="font-chip"
              class:selected={settings.fontSize === opt.id}
              class:focused={isFocused('left', 6, i)}
              style:font-size={`${0.875 * opt.scale}rem`}
              onclick={() => pickFontSize(opt.id)}
              onmouseenter={() => onFocusCell('left', 6, i)}
            >
              {opt.label}
            </button>
          {/each}
        </div>
      </div>

      <p class="font-preview">
        <span class="font-preview-tag">Pratinjau</span>
        Belajar jadi lebih mudah dan menyenangkan!
      </p>
    </div>

    <!-- Right Column: Audio & Device -->
    <div class="panel">
      <h2>Pengaturan Audio Smart TV</h2>

      <div
        class="cycle-row"
        class:focused={isFocused('right', 0)}
        role="button"
        tabindex="-1"
        onkeydown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            (e.currentTarget as HTMLElement).click();
          }
        }}
        onclick={() => stepAudioRes(1)}
        onmouseenter={() => onFocusCell('right', 0)}
      >
        <span class="label">Resolusi Audio</span>
        <div class="stepper">
          <button
            type="button"
            tabindex="-1"
            class="step-arrow"
            aria-label="Resolusi audio sebelumnya"
            onclick={(e) => {
              e.stopPropagation();
              stepAudioRes(-1);
            }}
          >
            ◀
          </button>
          <span class="step-val wide">{audioResLabel}</span>
          <button
            type="button"
            tabindex="-1"
            class="step-arrow"
            aria-label="Resolusi audio berikutnya"
            onclick={(e) => {
              e.stopPropagation();
              stepAudioRes(1);
            }}
          >
            ▶
          </button>
        </div>
      </div>

      <div
        class="cycle-row"
        class:focused={isFocused('right', 1)}
        role="button"
        tabindex="-1"
        onkeydown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            (e.currentTarget as HTMLElement).click();
          }
        }}
        onclick={() => stepAudioOut(1)}
        onmouseenter={() => onFocusCell('right', 1)}
      >
        <span class="label">Output Audio</span>
        <div class="stepper">
          <button
            type="button"
            tabindex="-1"
            class="step-arrow"
            aria-label="Output audio sebelumnya"
            onclick={(e) => {
              e.stopPropagation();
              stepAudioOut(-1);
            }}
          >
            ◀
          </button>
          <span class="step-val wide">{audioOutLabel}</span>
          <button
            type="button"
            tabindex="-1"
            class="step-arrow"
            aria-label="Output audio berikutnya"
            onclick={(e) => {
              e.stopPropagation();
              stepAudioOut(1);
            }}
          >
            ▶
          </button>
        </div>
      </div>

      <button
        type="button"
        class="row"
        class:focused={isFocused('right', 2)}
        onclick={() => settings.toggleNavSound()}
        onmouseenter={() => onFocusCell('right', 2)}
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
        class:focused={isFocused('right', 3)}
        onclick={testConnection}
        onmouseenter={() => onFocusCell('right', 3)}
      >
        <span class="label">{testing ? 'Menguji koneksi...' : 'Uji Koneksi'}</span>
        <span class="val">{testResult || 'Tekan OK'}</span>
      </button>

      <button
        type="button"
        class="row action"
        class:focused={isFocused('right', 4)}
        onclick={() => onNotify('ClassOS™ Family v1.0.0-VIDAA · 1920x1080')}
        onmouseenter={() => onFocusCell('right', 4)}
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
    font-size: 1.875rem;
    font-weight: 800;
    color: var(--text);
    line-height: 1.1;
  }

  .s-title p {
    margin-top: 2px;
    font-size: 0.9375rem;
    color: #b9c2e6;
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
    font-size: 1.125rem;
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
    font-size: 1rem;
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
    font-size: 0.9375rem;
    font-weight: 700;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .ptext small {
    font-size: 0.75rem;
    color: #b9c2e6;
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
    cursor: pointer;
    transition: transform 140ms ease-out, box-shadow 140ms ease-out, border-color 140ms ease-out;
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
    font-size: 1rem;
    font-weight: 700;
    color: var(--text);
  }

  .val {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    font-size: 0.9375rem;
    font-weight: 600;
    color: #e6eaff;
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
    font-size: 0.8125rem;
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
    font-size: 0.875rem;
    font-weight: 700;
    color: var(--gold);
    background: rgba(6, 9, 26, 0.6);
    border: 2px solid rgba(250, 204, 21, 0.35);
    transition: transform 140ms ease-out, box-shadow 140ms ease-out;
  }

  .step-val.wide {
    min-width: 196px;
  }

  .font-block {
    padding: 10px 14px 12px;
    border-radius: 12px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    background: rgba(255, 255, 255, 0.06);
    border: 2px solid transparent;
    transition: border-color 140ms ease-out, background-color 140ms ease-out;
  }

  .font-block.row-lit {
    background: rgba(124, 58, 237, 0.16);
    border-color: rgba(168, 85, 247, 0.45);
  }

  .font-opts {
    display: grid;
    gap: 8px;
  }

  .font-opts.three {
    grid-template-columns: repeat(3, 1fr);
  }

  .font-opts.four {
    grid-template-columns: repeat(4, 1fr);
  }

  .font-chip {
    height: 34px;
    padding: 0 8px;
    border-radius: 8px;
    display: grid;
    place-items: center;
    text-align: center;
    font-size: 0.875rem;
    font-weight: 700;
    color: var(--text);
    background: rgba(255, 255, 255, 0.08);
    border: 2px solid rgba(255, 255, 255, 0.16);
    transition: transform 140ms ease-out, box-shadow 140ms ease-out, border-color 140ms ease-out;
  }

  .font-chip.selected {
    background: linear-gradient(135deg, rgba(124, 58, 237, 0.55), rgba(168, 85, 247, 0.45));
    border-color: var(--violet-light);
  }

  .font-preview {
    display: flex;
    align-items: baseline;
    gap: 12px;
    padding: 0 4px;
    min-height: 34px;
    font-family: var(--app-font-family, 'Plus Jakarta Sans', system-ui, sans-serif);
    font-size: 1.1875rem;
    font-weight: 600;
    line-height: 1.25;
    color: #e6eaff;
  }

  .font-preview-tag {
    font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
    font-size: 0.6875rem;
    font-weight: 800;
    letter-spacing: 1.4px;
    text-transform: uppercase;
    color: #b9c2e6;
    flex-shrink: 0;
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

  /* 'focused' (D-Pad): outline putih kontras tinggi + scale tipis.
     'selected' tetap bg aksen ungu tanpa ring putih — dua state mudah dibedakan. */
  .focused {
    transform: translate3d(0, 0, 0) scale(1.02);
    border-color: var(--focus) !important;
    box-shadow: 0 0 0 3px var(--focus), 0 6px 20px rgba(6, 9, 26, 0.5);
    z-index: 4;
  }
</style>
