<script lang="ts">
  import Icon from './Icon.svelte';
  import SavePlaylistButton from './SavePlaylistButton.svelte';
  import { focusable } from '../nav/focusable';
  import { parseDurationSec, type TrackSource } from '../stores/player.svelte';
  import { toSavedItem } from '../stores/playlist.svelte';
  import type { Level, NewsItem, Zone } from '../types';
  import type { IconName } from '../icons';

  interface Props {
    items: NewsItem[];
    level: Level;
    onaction: (message: string) => void;
    onmore: () => void;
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
    title?: string;
    zone?: Zone;
    kind?: 'news' | 'song';
  }
  let { items, level, onaction, onmore, onopen, title = 'STIKERNEWS PILIHAN', zone = 'news', kind = 'news' }: Props = $props();
  const label = $derived(kind === 'song' ? 'Lagu Edukasi' : 'StikerNews');

  /** Antrean trek StikerNews untuk level aktif — Prev/Next di player mengikuti urutan kartu. */
  const queue = $derived<TrackSource[]>(
    items.map((item) => ({
      id: item.id,
      kind,
      title: item.title,
      subtitle: `${label} · ${level}`,
      category: `${label} · ${level}`,
      duration: parseDurationSec(item.duration),
      icon: item.icon,
      gradient: item.gradient,
      imageUrl: item.imageUrl,
      description: item.description
    }))
  );
</script>

<section class="section">
  <div class="head">
    <h2><span class="fire"><Icon name="flame" size={26} /></span> {title}{items.length ? ` (${items.length})` : ''}</h2>
    <button class="more" use:focusable={{ zone, index: items.length, onSelect: onmore }}>
      Lihat semua →
    </button>
  </div>

  <div class="row">
    {#each items.slice(0, 6) as item, i (item.id)}
      <article
        class="card"
        use:focusable={{
          zone,
          index: i,
          onSelect: () =>
            onopen({
              title: item.title,
              meta: `StikerNews · ${level} · ${item.duration} · Audio`,
              body: item.description,
              icon: item.icon,
              gradient: item.gradient,
              imageUrl: item.imageUrl,
              primaryLabel: 'Putar',
              action: `Memutar: ${item.title}`,
              track: queue[i],
              queue
            })
        }}
      >
        <button class="card-open">
          <span class="thumb" style:background={item.gradient}>
            {#if item.imageUrl}
              <img src={item.imageUrl} alt="" style="width:100%;height:100%;object-fit: contain" onerror={(e) => { (e.currentTarget as HTMLElement).style.display = 'none'; }} />
            {:else}
              <span class="glyph"><Icon name={item.icon} size={74} strokeWidth={1.4} /></span>
            {/if}
            <span class="pill audio"><Icon name="headphones" size={14} /> Audio</span>
            <span class="pill lvl">{level}</span>
            <span class="pill dur">{item.duration}</span>
          </span>
          <span class="body">
            <strong>{item.title}</strong>
            <span class="desc">{item.description}</span>
          </span>
        </button>
        <span class="foot">
          <span class="date"><Icon name="clock" size={15} /> {item.date} · {item.duration}</span>
          <SavePlaylistButton
            item={toSavedItem({
              id: item.id,
              title: item.title,
              category: `StikerNews · ${level}`,
              duration: item.duration,
              icon: item.icon,
              gradient: item.gradient,
              imageUrl: item.imageUrl,
              description: item.description,
              track: queue[i]
            })}
            {onaction}
            zone="news"
            index={i + 0.5}
          />
        </span>
      </article>
    {/each}
  </div>
</section>

<style>
  .section {
    display: grid;
    grid-template-rows: auto auto;
    grid-row-gap: 16px;
  }
  .head {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  h2 {
    display: flex;
    align-items: center;
    grid-column-gap: 10px;
    font-size: 22px;
    font-weight: 800;
    letter-spacing: 0.6px;
  }
  .fire {
    color: #fb923c;
    display: grid;
  }
  .more {
    padding: 6px 10px;
    border-radius: 8px;
    font-size: 17px;
    font-weight: 600;
    color: var(--green);
  }

  .row {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 16px;
  }
  .card {
    min-width: 0;
    min-height: 360px;
    display: flex;
    flex-direction: column;
    border-radius: 16px;
    overflow: hidden;
    background: var(--panel);
    border: 1px solid var(--line);
    text-align: left;
  }
  .card-open {
    flex: 1;
    min-height: 0;
    width: 100%;
    display: flex;
    flex-direction: column;
    text-align: left;
  }
  .thumb {
    position: relative;
    height: 190px;
    flex-shrink: 0;
    display: grid;
    place-items: center;
    overflow: hidden;
  }
  .thumb img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
  .glyph {
    display: grid;
    color: rgba(255, 255, 255, 0.85);
  }
  .pill {
    position: absolute;
    padding: 4px 10px;
    border-radius: 8px;
    font-size: 13px;
    font-weight: 700;
    display: inline-flex;
    align-items: center;
    grid-column-gap: 5px;
    background: rgba(0, 0, 0, 0.6);
  }
  .audio { left: 10px; top: 10px; }
  .lvl { right: 10px; top: 10px; }
  .dur { left: 10px; bottom: 10px; font-variant-numeric: tabular-nums; }

  .body {
    flex: 1;
    padding: 18px 20px 10px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 12px;
    min-height: 0;
  }
  .body strong {
    font-size: 19px;
    line-height: 1.3;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .desc {
    font-size: 15px;
    line-height: 1.45;
    color: var(--muted);
    display: -webkit-box;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .foot {
    flex-shrink: 0;
    margin: 0 14px 12px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    font-size: 14px;
    color: var(--muted);
  }
  .date {
    display: inline-flex;
    align-items: center;
    grid-column-gap: 6px;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>
