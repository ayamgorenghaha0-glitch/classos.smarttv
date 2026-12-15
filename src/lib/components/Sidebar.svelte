<script lang="ts">
  import Icon from './Icon.svelte';
  import { focusable } from '../nav/focusable';
  import { nav } from '../nav/nav.svelte';
  import type { MenuId, MenuItem } from '../types';
  import logoUrl from '../../assets/logo.png';

  interface Props {
    items: MenuItem[];
    activeId: MenuId;
    onselect: (id: MenuId) => void;
    onaction: (message: string) => void;
  }
  let { items, activeId, onselect, onaction }: Props = $props();

  const mainItems = $derived(items.filter((i) => i.id !== 'settings'));
  const settingsItem = $derived(items.find((i) => i.id === 'settings'));
  const all = $derived([...mainItems, ...(settingsItem ? [settingsItem] : [])]);
  const activeIndex = $derived(Math.max(0, all.findIndex((i) => i.id === activeId)));

  // Saat fokus kembali dari konten (ArrowLeft/Back), mendarat di menu yang aktif.
  $effect(() => {
    nav.remember('sidebar', activeIndex);
  });
</script>

<aside class="sidebar">
  <div class="logo">
    <img class="ribbon" src={logoUrl} alt="ClassOS" width="40" height="40" />
    <span class="hisense">Hisense</span>
    <span class="sep" aria-hidden="true"></span>
    <div class="brand">
      <span class="wordmark">Class<b>OS</b><sup>™</sup></span>
      <span class="tag">AI Classroom Operating System</span>
    </div>
  </div>

  <nav class="menu">
    {#each mainItems as item, i (item.id)}
      <button
        class="item"
        class:active={item.id === activeId}
        use:focusable={{ zone: 'sidebar', index: i, onSelect: () => onselect(item.id) }}
      >
        <Icon name={item.icon} size={23} />
        <span>{item.label}</span>
      </button>
    {/each}

    {#if settingsItem}
      <button
        class="item settings-item"
        class:active={settingsItem.id === activeId}
        use:focusable={{ zone: 'sidebar', index: mainItems.length, onSelect: () => onselect(settingsItem.id) }}
      >
        <Icon name={settingsItem.icon} size={23} />
        <span>{settingsItem.label}</span>
      </button>
    {/if}
  </nav>

  <button
    class="family-card"
    use:focusable={{
      zone: 'sidebar',
      index: all.length,
      onSelect: () => onaction('ClassOS™ Family: Belajar Seru di SmartTV untuk Keluarga')
    }}
  >
    <span class="tv" aria-hidden="true">
      <span class="tv-screen"></span>
      <span class="tv-stand"></span>
    </span>
    <span class="family-copy">
      <strong>ClassOS<sup>™</sup><br />Family</strong>
      <small>Belajar Seru<br />di SmartTV<br />untuk Keluarga</small>
    </span>
  </button>
</aside>

<style>
  .sidebar {
    height: 100%;
    padding: 22px 16px 98px;
    display: flex;
    flex-direction: column;
    overflow-y: auto;
    background: linear-gradient(180deg, #0b112e 0%, #080c22 100%);
    border-right: 1px solid var(--line);
  }
  .logo {
    display: flex;
    align-items: center;
    grid-column-gap: 10px;
    padding: 2px 4px 26px;
  }
  .ribbon {
    flex-shrink: 0;
    width: 40px;
    height: 40px;
    object-fit: contain;
    filter: drop-shadow(0 4px 10px rgba(124, 58, 237, 0.4));
  }
  .hisense {
    font-size: 18px;
    font-weight: 800;
    letter-spacing: -0.3px;
    color: #ffffff;
    flex-shrink: 0;
  }
  .sep {
    width: 1px;
    height: 28px;
    background: rgba(255, 255, 255, 0.25);
    flex-shrink: 0;
  }
  .brand {
    display: grid;
    min-width: 0;
  }
  .wordmark {
    display: block;
    font-size: 22px;
    font-weight: 800;
    letter-spacing: -0.4px;
    line-height: 1;
    color: #ffffff;
  }
  .wordmark b {
    color: #60a5fa;
  }
  .wordmark sup {
    font-size: 10px;
    font-weight: 700;
    margin-left: 1px;
    color: #cbd5e1;
  }
  .tag {
    display: block;
    margin-top: 4px;
    font-size: 8.8px;
    letter-spacing: 0.2px;
    color: var(--muted);
    white-space: nowrap;
  }

  .menu {
    display: grid;
    grid-row-gap: 6px;
  }
  .item {
    min-height: 52px;
    padding: 9px 14px;
    border-radius: 12px;
    display: grid;
    grid-template-columns: 26px 1fr;
    grid-column-gap: 12px;
    align-items: center;
    line-height: 1.2;
    font-size: 18px;
    font-weight: 600;
    color: #cfd6ee;
  }
  .item.active {
    color: #ffffff;
    background: linear-gradient(90deg, #7c3aed 0%, #a855f7 65%, #c084fc 100%);
    box-shadow: 0 6px 20px rgba(124, 58, 237, 0.35);
  }
  .settings-item {
    margin-top: 20px;
  }

  .family-card {
    margin-top: auto;
    padding: 16px 14px;
    border-radius: 16px;
    display: grid;
    grid-template-columns: 56px 1fr;
    grid-column-gap: 12px;
    align-items: center;
    background: linear-gradient(135deg, #5b21b6 0%, #7c3aed 55%, #a855f7 100%);
    border: 1px solid rgba(255, 255, 255, 0.2);
    box-shadow: 0 10px 26px rgba(91, 33, 182, 0.35);
  }
  .tv {
    display: grid;
    justify-items: center;
    grid-row-gap: 2px;
  }
  .tv-screen {
    width: 54px;
    height: 38px;
    border-radius: 5px;
    background: linear-gradient(150deg, #1d4ed8 0%, #1e3a8a 60%, #0f172a 100%);
    border: 2px solid #e2e8f0;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35);
  }
  .tv-stand {
    width: 24px;
    height: 3px;
    border-radius: 2px;
    background: #cbd5e1;
  }
  .family-copy {
    display: grid;
    grid-row-gap: 5px;
    text-align: center;
  }
  .family-copy strong {
    font-size: 18px;
    font-weight: 800;
    line-height: 1.1;
    color: #ffffff;
  }
  .family-copy sup {
    font-size: 10px;
    font-weight: 700;
  }
  .family-copy small {
    font-size: 13px;
    line-height: 1.25;
    color: rgba(255, 255, 255, 0.9);
  }
</style>
