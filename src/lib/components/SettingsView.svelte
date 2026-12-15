<script lang="ts">
  import { onDestroy } from 'svelte';
  import Icon from './Icon.svelte';
  import { focusable } from '../nav/focusable';
  import {
    settings,
    PROFILES,
    LIMIT_OPTIONS,
    QUALITY_OPTIONS,
    type ProfileId
  } from '../settings.svelte';

  interface Props {
    onaction: (message: string) => void;
  }
  let { onaction }: Props = $props();

  const limitLabel = $derived(LIMIT_OPTIONS.find((o) => o.id === settings.dailyLimit)?.label ?? '');
  const qualityLabel = $derived(QUALITY_OPTIONS.find((o) => o.id === settings.quality)?.label ?? '');

  let testing = $state(false);
  let testResult = $state('');
  let testTimer: ReturnType<typeof setTimeout> | undefined;

  function pickProfile(id: ProfileId): void {
    if (id === 'add') onaction('Tambah profil segera hadir');
    else settings.setProfile(id);
  }

  function testConnection(): void {
    if (testing) return;
    testing = true;
    testResult = '';
    testTimer = setTimeout(() => {
      testing = false;
      testResult = 'Koneksi stabil · 38 ms';
      onaction(testResult);
    }, 1200);
  }

  onDestroy(() => clearTimeout(testTimer));
</script>

<section class="settings">
  <h2 class="title"><Icon name="gear" size={40} /> Pengaturan</h2>

  <div class="cols">
    <!-- Kolom kiri -->
    <div class="col">
      <div class="card">
        <h3>Profil & Kontrol Orang Tua</h3>
        <span class="caption">Profil Aktif</span>
        <div class="chips">
          {#each PROFILES as p, i (p.id)}
            <button
              class="chip"
              class:selected={settings.profile === p.id}
              class:add={p.id === 'add'}
              use:focusable={{ zone: 'settings', index: i, onSelect: () => pickProfile(p.id) }}
            >
              {#if p.id !== 'add'}
                <span class="avatar">{p.initial}</span>
              {/if}
              <span class="ptext">
                <span class="pname">{p.name}</span>
                {#if p.sub}<span class="psub">{p.sub}</span>{/if}
              </span>
              {#if settings.profile === p.id}<span class="check">✓</span>{/if}
            </button>
          {/each}
        </div>

        <button class="row" use:focusable={{ zone: 'settings', index: 3, onSelect: () => settings.cycleLimit() }}>
          <span class="label">Batas Waktu Belajar Harian</span>
          <span class="value"><Icon name="chevLeft" size={22} /> {limitLabel} <Icon name="chevRight" size={22} /></span>
        </button>

        <button class="row" use:focusable={{ zone: 'settings', index: 4, onSelect: () => settings.toggleFilter() }}>
          <span class="label">Filter Konten Usia Anak</span>
          <span class="value">
            <span class="switch" class:on={settings.contentFilter}><span class="knob"></span></span>
            {settings.contentFilter ? 'Aktif' : 'Nonaktif'}
          </span>
        </button>
      </div>

      <div class="card">
        <h3>Tampilan & Audio TV</h3>

        <button class="row" use:focusable={{ zone: 'settings', index: 5, onSelect: () => settings.cycleQuality() }}>
          <span class="label">Kualitas Pemutaran Video</span>
          <span class="value"><Icon name="chevLeft" size={22} /> {qualityLabel} <Icon name="chevRight" size={22} /></span>
        </button>

        <button class="row" use:focusable={{ zone: 'settings', index: 6, onSelect: () => settings.toggleAutoplay() }}>
          <span class="label">Putar Otomatis Episode Berikutnya</span>
          <span class="value">
            <span class="switch" class:on={settings.autoplay}><span class="knob"></span></span>
            {settings.autoplay ? 'Aktif' : 'Nonaktif'}
          </span>
        </button>

        <button class="row" use:focusable={{ zone: 'settings', index: 7, onSelect: () => settings.toggleNavSound() }}>
          <span class="label">Efek Suara Navigasi Remote</span>
          <span class="value">
            <span class="switch" class:on={settings.navSound}><span class="knob"></span></span>
            {settings.navSound ? 'Aktif' : 'Nonaktif'}
          </span>
        </button>
      </div>
    </div>

    <!-- Kolom kanan -->
    <div class="col">
      <div class="card stretch">
        <h3>Jaringan & Informasi Perangkat VIDAA</h3>

        <div class="info">
          <span class="label">Status Koneksi</span>
          <span class="value ok"><Icon name="wifi" size={28} /> Terhubung - Wi-Fi Rumah</span>
        </div>

        <button class="row action" use:focusable={{ zone: 'settings', index: 8, onSelect: testConnection }}>
          <span class="label">{testing ? 'Menguji koneksi...' : 'Uji Koneksi'}</span>
          <span class="value">{testResult}</span>
        </button>

        <div class="divider"></div>

        <div class="info">
          <span class="label">Versi Aplikasi</span>
          <span class="value">v1.0.0-VIDAA</span>
        </div>
        <div class="info">
          <span class="label">Platform</span>
          <span class="value">Hisense VIDAA OS</span>
        </div>

        <button
          class="row action"
          use:focusable={{ zone: 'settings', index: 9, onSelect: () => onaction('ClassOS™ Family v1.0.0-VIDAA') }}
        >
          <span class="label">Tentang ClassOS™ Family</span>
          <span class="value"><Icon name="chevRight" size={22} /></span>
        </button>
      </div>
    </div>
  </div>
</section>

<style>
  .settings {
    display: flex;
    flex-direction: column;
    gap: 28px;
    padding-bottom: 120px;
  }
  .title {
    font-size: 40px;
    font-weight: 800;
    display: inline-grid;
    grid-auto-flow: column;
    grid-column-gap: 16px;
    justify-content: start;
    align-items: center;
  }
  .cols {
    display: grid;
    grid-template-columns: 1fr 1fr;
    grid-column-gap: 24px;
    min-height: 0;
  }
  .col {
    display: grid;
    grid-row-gap: 20px;
    align-content: start;
    min-width: 0;
  }

  .card {
    padding: 22px 26px 26px;
    border-radius: 24px;
    display: grid;
    grid-row-gap: 12px;
    align-content: start;
    background: rgba(255, 255, 255, 0.06);
    border: 2px solid rgba(255, 255, 255, 0.12);
  }
  .card.stretch {
    grid-row-gap: 14px;
  }
  h3 {
    font-size: 26px;
    font-weight: 800;
    color: #d8b4fe;
    margin-bottom: 4px;
  }
  .caption {
    font-size: 18px;
    font-weight: 600;
    color: var(--muted);
  }

  /* Baris & chip: indikator fokus 4px kuning via pseudo-element (opacity saja), scale 1.02. */
  .row,
  .chip {
    position: relative;
  }
  .row:global(.is-focused),
  .chip:global(.is-focused) {
    transform: scale(1.02);
    box-shadow: none;
  }
  .row::after,
  .chip::after {
    content: '';
    position: absolute;
    left: 0;
    top: 0;
    right: 0;
    bottom: 0;
    border-radius: inherit;
    border: 4px solid var(--gold);
    opacity: 0;
    transition: opacity 140ms ease-out;
    pointer-events: none;
  }
  .row:global(.is-focused)::after,
  .chip:global(.is-focused)::after {
    opacity: 1;
  }

  .row {
    height: 70px;
    padding: 0 22px;
    border-radius: 16px;
    display: grid;
    grid-template-columns: 1fr auto;
    grid-column-gap: 16px;
    align-items: center;
    background: rgba(255, 255, 255, 0.08);
  }
  .row.action {
    background: linear-gradient(90deg, rgba(124, 58, 237, 0.6), rgba(168, 85, 247, 0.45));
  }
  .label {
    font-size: 22px;
    font-weight: 700;
    text-align: left;
  }
  .value {
    font-size: 22px;
    font-weight: 600;
    color: #e4e8ff;
    display: inline-grid;
    grid-auto-flow: column;
    grid-column-gap: 12px;
    align-items: center;
  }
  .value.ok {
    color: #86efac;
  }

  .info {
    height: 56px;
    padding: 0 22px;
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: center;
  }
  .divider {
    height: 2px;
    background: rgba(255, 255, 255, 0.14);
    margin: 4px 0;
  }

  .switch {
    width: 64px;
    height: 34px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.25);
    position: relative;
  }
  .switch.on {
    background: #7c3aed;
  }
  .knob {
    position: absolute;
    left: 4px;
    top: 4px;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    background: #fff;
    transition: transform 140ms ease-out;
  }
  .switch.on .knob {
    transform: translateX(30px);
  }

  .chips {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    grid-column-gap: 12px;
  }
  .chip {
    height: 92px;
    padding: 0 14px;
    border-radius: 18px;
    display: grid;
    grid-template-columns: auto 1fr auto;
    grid-column-gap: 12px;
    align-items: center;
    background: rgba(255, 255, 255, 0.08);
  }
  .chip.add {
    grid-template-columns: 1fr;
    justify-items: center;
    border: 2px dashed rgba(255, 255, 255, 0.4);
  }
  .chip.selected {
    background: linear-gradient(135deg, #7c3aed, #a855f7);
  }
  .avatar {
    width: 44px;
    height: 44px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    font-size: 22px;
    font-weight: 800;
    color: #1e1b4b;
    background: linear-gradient(145deg, #facc15, #f97316);
  }
  .ptext {
    display: grid;
    text-align: left;
    line-height: 1.15;
  }
  .chip.add .ptext {
    text-align: center;
  }
  .pname {
    font-size: 20px;
    font-weight: 700;
  }
  .psub {
    font-size: 16px;
    font-weight: 500;
    color: #e4e8ff;
  }
  .check {
    font-size: 22px;
    font-weight: 800;
  }
</style>
