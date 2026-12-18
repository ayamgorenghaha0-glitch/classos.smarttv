<script lang="ts">
  import { onMount } from 'svelte';
  import Icon from './Icon.svelte';
  import { focusable } from '../nav/focusable';

  interface Props {
    profileName: string;
    onaction: (message: string) => void;
    onprofile: () => void;
    onrefresh: () => void;
  }
  let { profileName, onaction, onprofile, onrefresh }: Props = $props();

  let now = $state(new Date());
  const TZ = 'Asia/Jakarta';
  const hour = $derived(
    Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: TZ }).format(now)) % 24
  );
  const greeting = $derived(
    hour < 11 ? 'Pagi' : hour < 15 ? 'Siang' : hour < 18 ? 'Sore' : 'Malam'
  );
  const dateLabel = $derived(
    new Intl.DateTimeFormat('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: TZ
    }).format(now)
  );
  const timeLabel = $derived(
    new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: TZ })
      .format(now)
      .replace(':', '.') + ' WIB'
  );

  onMount(() => {
    const t = setInterval(() => {
      now = new Date();
    }, 5000);
    return () => clearInterval(t);
  });
</script>

<header class="header">
  <div class="hello">
    <h1>
      Selamat {greeting}, Pelajar Indonesia!
      <span class="wx"><Icon name="sunCloud" size={30} strokeWidth={1.7} /></span>
    </h1>
    <p>Mari belajar, berkarakter, dan menjadi generasi hebat!</p>
  </div>

  <div class="tools">
    <button class="search" use:focusable={{ zone: 'header', index: 0, onSelect: () => onaction('Pencarian') }}>
      <Icon name="search" size={22} />
      <span>Cari konten...</span>
    </button>

    <div class="clock">
      <strong>{dateLabel}</strong>
      <span>{timeLabel}</span>
    </div>

    <button class="round sunbtn" aria-label="Tema" use:focusable={{ zone: 'header', index: 1, onSelect: () => onaction('Tema tampilan') }}>
      <Icon name="sun" size={26} />
    </button>
    <button class="round" aria-label="Muat ulang" use:focusable={{ zone: 'header', index: 2, onSelect: onrefresh }}>
      <Icon name="refresh" size={26} />
    </button>
    <button class="avatar-btn" aria-label="Profil" use:focusable={{ zone: 'header', index: 3, onSelect: onprofile }}>
      <span class="avatar">{profileName.charAt(0).toUpperCase()}</span>
      <span class="trial">TRIAL</span>
    </button>
  </div>
</header>

<style>
  .header {
    height: 84px;
    padding: 0 32px;
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: center;
    border-bottom: 1px solid var(--line);
    background: rgba(9, 14, 38, 0.9);
  }
  h1 {
    display: flex;
    align-items: center;
    grid-column-gap: 12px;
    font-size: 27px;
    font-weight: 800;
    line-height: 1.2;
  }
  .wx {
    color: #fbbf24;
    display: inline-grid;
  }
  .hello p {
    margin-top: 3px;
    font-size: 18px;
    color: #cfd6ee;
  }
  .tools {
    display: grid;
    grid-auto-flow: column;
    grid-column-gap: 18px;
    align-items: center;
  }
  .search {
    width: 340px;
    height: 50px;
    padding: 0 18px;
    border-radius: 12px;
    display: grid;
    grid-auto-flow: column;
    justify-content: start;
    align-items: center;
    grid-column-gap: 12px;
    font-size: 18px;
    color: var(--muted);
    background: var(--panel);
    border: 1px solid var(--line);
  }
  .clock {
    display: grid;
    text-align: right;
    font-size: 16px;
    line-height: 1.35;
  }
  .clock strong {
    font-weight: 700;
  }
  .clock span {
    color: var(--muted);
  }
  .round {
    width: 50px;
    height: 50px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: var(--panel);
    border: 1px solid var(--line);
  }
  .sunbtn {
    color: #fbbf24;
  }
  .avatar-btn {
    position: relative;
    width: 54px;
    height: 54px;
    border-radius: 50%;
  }
  .avatar {
    width: 54px;
    height: 54px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    font-size: 24px;
    font-weight: 800;
    color: #1a1204;
    background: linear-gradient(135deg, #fbbf24, #d97706);
    border: 2px solid rgba(255, 255, 255, 0.25);
  }
  .trial {
    position: absolute;
    left: 50%;
    bottom: -8px;
    transform: translateX(-50%);
    padding: 1px 8px;
    border-radius: 6px;
    font-size: 12px;
    font-weight: 800;
    letter-spacing: 0.5px;
    color: #ffffff;
    background: linear-gradient(90deg, var(--violet), var(--violet-2));
    border: 1.5px solid #090e26;
  }
</style>
