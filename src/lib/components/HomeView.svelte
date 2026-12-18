<script lang="ts">
  import HeroBanner from './HeroBanner.svelte';
  import SpotlightRow from './SpotlightRow.svelte';
  import LevelTabs from './LevelTabs.svelte';
  import NewsRow from './NewsRow.svelte';
  import type { HomeContent, Level, MenuId } from '../types';
  import type { TrackSource } from '../stores/player.svelte';
  import type { IconName } from '../icons';
  import { stikernewsItems, laguItems } from '../stores/contentStore.svelte';

  interface Props {
    content: HomeContent;
    onaction: (message: string) => void;
    onnavigate: (id: MenuId) => void;
    onopen: (detail: {
      title: string;
      meta?: string;
      body?: string;
      icon?: IconName;
      gradient?: string;
      imageUrl?: string;
      primaryLabel?: string;
      action?: string;
      track?: TrackSource;
      queue?: TrackSource[];
    }) => void;
  }
  let { content, onaction, onnavigate, onopen }: Props = $props();

  const LEVELS: Level[] = ['SD', 'SMP', 'SMA', 'SMK'];
  let level = $state<Level>('SD');
  // Rak "StikerNews Hari Ini" & Hero HANYA dari stikernewsItems (res.data) saat API aktif.
  // Beranda cukup 5 kartu StikerNews (grid 5 kolom di NewsRow, tanpa scroll samping);
  // sisanya dibuka dari tombol "Lihat Semua →" di header section (→ menu StikerNews).
  const news = $derived(
    stikernewsItems.length > 0
      ? (stikernewsItems.slice(0, 6) as unknown as typeof content.newsByLevel[Level])
      : content.newsByLevel[level].slice(0, 6)
  );
  const songs = $derived(
    laguItems.length > 0
      ? laguItems.slice(0, 6).map((i) => ({
          id: i.id, title: i.title,
          description: i.description || i.synopsis || '',
          duration: i.duration || '',
          date: i.level ?? i.meta ?? i.category,
          icon: i.theme.icon, gradient: i.theme.gradient,
          imageUrl: i.thumbnail || i.imageUrl
        }))
      : content.newsByLevel[level].slice(0, 6)
  );
  const heroSlides = $derived(
    stikernewsItems.length > 0
      ? (stikernewsItems.slice(0, 3) as unknown as typeof content.hero)
      : content.hero
  );
</script>

<div class="home">
  <div class="col">
    <div class="hero"><HeroBanner slides={heroSlides} {onaction} /></div>
    <div class="spot">
      <SpotlightRow song={content.songOfDay} characters={content.characters} {onaction} {onnavigate} {onopen} />
    </div>
    <LevelTabs levels={LEVELS} value={level} onchange={(l) => (level = l)} />
    <NewsRow items={news} {level} {onaction} {onopen} onmore={() => onnavigate('news')} />
    <NewsRow items={songs} {level} {onaction} {onopen} title="LAGU EDUKASI & LATIHAN INTERAKTIF" zone="category" kind="song" onmore={() => onnavigate('songs')} />
  </div>
</div>

<style>
  .home {
    min-height: 100%;
    display: flex;
    flex-direction: column;
  }
  .col {
    min-width: 0;
    padding: 24px 32px 120px;
    display: flex;
    flex-direction: column;
    gap: 28px;
  }
  .hero {
    height: 410px;
    max-height: 410px;
    flex-shrink: 0;
  }
  .spot {
    min-height: 0;
  }
</style>
