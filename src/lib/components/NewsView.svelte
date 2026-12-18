<script lang="ts">
  import Icon from './Icon.svelte';
  import SectionHead from './SectionHead.svelte';
  import SavePlaylistButton from './SavePlaylistButton.svelte';
  import { focusable } from '../nav/focusable';
  import { newsHero, newsEpisodes, newsPicks, newsTopics } from '../data/menuContent';
  import { player, parseDurationSec, type TrackSource } from '../stores/player.svelte';
  import { toSavedItem } from '../stores/playlist.svelte';
  import {
    contentCatalog,
    stikernewsItems,
    contentStatus,
    newsPager,
    loadMoreStikernews,
    selectChannel
  } from '../stores/contentStore.svelte';
  import type { IconName } from '../icons';

  interface Props {
    onaction: (message: string) => void;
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
  let { onaction, onopen }: Props = $props();

  const episodeQueue: TrackSource[] = newsEpisodes.map((ep) => ({
    id: ep.id,
    kind: 'news',
    title: ep.title,
    subtitle: 'StikerNews · Episode Harian',
    category: `${ep.topic} · Usia ${ep.age}`,
    duration: parseDurationSec(ep.duration),
    icon: ep.icon,
    gradient: ep.gradient,
    description: `Tahukah kamu tentang "${ep.title}"? Yuk simak penjelasan singkat penuh fakta seru dalam kategori ${ep.topic} yang mudah dipahami oleh anak usia ${ep.age} tahun dan seluruh keluarga.`
  }));

  function playAllEpisodes(): void {
    if (episodeQueue.length === 0) return;
    player.load(episodeQueue[0], true, episodeQueue);
    onaction(`Memutar semua episode: ${episodeQueue[0].title}`);
  }

  /** Detail satu episode StikerNews — dipakai tombol hero & kartu episode. */
  function openEpisode(data: {
    id?: string;
    title: string;
    accent?: string;
    description?: string;
    duration: string;
    topic: string;
    age?: string;
    icon: IconName;
    gradient: string;
    imageUrl?: string;
  }): void {
    const fullTitle = data.accent ? `${data.title} ${data.accent}` : data.title;
    const category = [data.topic, data.age ? `Usia ${data.age}` : ''].filter(Boolean).join(' · ');
    const desc =
      data.description ??
      `Episode animasi AI pilihan tentang "${fullTitle}" — penjelasan singkat dengan bahasa ramah anak, cocok untuk ditonton dan didengarkan bersama keluarga.`;
    const track: TrackSource = {
      id: data.id ?? `news-${fullTitle}`,
      kind: 'news',
      title: fullTitle,
      subtitle: 'StikerNews',
      category,
      duration: parseDurationSec(data.duration),
      icon: data.icon,
      gradient: data.gradient,
      imageUrl: data.imageUrl,
      description: desc
    };
    onopen({
      title: fullTitle,
      meta: [data.topic, data.age ? `Usia ${data.age}` : '', data.duration]
        .filter(Boolean)
        .join(' · '),
      body: desc,
      icon: data.icon,
      gradient: data.gradient,
      imageUrl: data.imageUrl,
      primaryLabel: 'Putar',
      action: `Memutar: ${fullTitle}`,
      track,
      queue: episodeQueue
    });
  }

  /** Trek playable satu kartu "Pilihan Keluarga" (dipakai detail & footer +Playlist). */
  function pickTrack(p: (typeof newsPicks)[number]): TrackSource {
    const desc =
      'Kisah pilihan yang paling sering ditonton bersama keluarga, disajikan dengan animasi AI dan bahasa ramah anak.';
    return {
      id: p.id,
      kind: 'news',
      title: p.title,
      subtitle: 'StikerNews · Pilihan Keluarga',
      category: 'StikerNews · Pilihan Keluarga',
      duration: parseDurationSec(p.duration),
      icon: p.icon,
      gradient: p.gradient,
      description: desc
    };
  }

  /** Seluruh item StikerNews asli dari API (tanpa limit) untuk grid penuh. */
  // Halaman StikerNews HANYA menampilkan stikernewsItems (dari res.data).
  const apiItems = $derived(stikernewsItems);
  const useApiGrid = $derived(contentStatus.source === 'api' && apiItems.length > 0);

  /** Objek utuh item kartu dikirim langsung — tanpa pencarian ulang berdasarkan index/id. */
  function openApiItem(item: (typeof stikernewsItems)[number]): void {
    onopen({
      title: item.title,
      meta: [item.category, item.duration].filter(Boolean).join(' · '),
      body: item.description || item.synopsis,
      icon: item.theme.icon,
      gradient: item.theme.gradient,
      imageUrl: item.thumbnail || item.imageUrl,
      primaryLabel: 'Putar',
      action: `Memutar: ${item.title}`,
      track: {
        id: item.id,
        kind: 'news',
        title: item.title,
        subtitle: 'StikerNews',
        category: item.category,
        duration: item.durationSec,
        icon: item.theme.icon,
        gradient: item.theme.gradient,
        imageUrl: item.thumbnail || item.imageUrl,
        src: (item as { audioUrl?: string }).audioUrl,
        description: item.description || item.synopsis
      },
      queue: apiItems.map((i) => ({
        id: i.id,
        kind: 'news' as const,
        title: i.title,
        subtitle: 'StikerNews',
        category: i.category,
        duration: i.durationSec,
        icon: i.theme.icon,
        gradient: i.theme.gradient,
        imageUrl: i.thumbnail || i.imageUrl,
        description: i.description || i.synopsis
      }))
    });
  }

  /** Detail satu kartu "Pilihan Keluarga" — membawa trek agar Putar memutar item ini. */
  function openPick(p: (typeof newsPicks)[number]): void {
    const track = pickTrack(p);
    onopen({
      title: p.title,
      meta: `Pilihan Keluarga · ${p.duration}`,
      body: track.description,
      icon: p.icon,
      gradient: p.gradient,
      primaryLabel: 'Putar',
      action: `Memutar: ${p.title}`,
      track,
      queue: [track]
    });
  }
</script>

<section class="view">
  <header class="vhead">
    <div class="vt">
      <h1><Icon name="audio" size={42} /> StikerNews</h1>
      <p>Berita & pengetahuan harian dalam video animasi AI, gaya program berita keluarga.</p>
    </div>
    <span class="ai-chip"><Icon name="robot" size={24} /> AI Animated News</span>
  </header>

  <div class="herorow">
    <button
      class="hero"
      style:background={newsHero.gradient}
      use:focusable={{
        zone: 'hero',
        index: 0,
        onSelect: () =>
          openEpisode({
            title: newsHero.titleTop,
            accent: newsHero.titleAccent,
            description: newsHero.description,
            duration: newsHero.duration,
            topic: 'StikerNews Hari Ini',
            icon: newsHero.icon,
            gradient: newsHero.gradient
          })
      }}
    >
      <span class="hbadge"><Icon name="flame" size={20} /> {newsHero.badge}</span>
      <span class="hcopy">
        <strong>{newsHero.titleTop} <em>{newsHero.titleAccent}</em></strong>
        <span class="hdesc">{newsHero.description}</span>
      </span>
      <span class="hdur"><Icon name="play" size={16} /> {newsHero.duration}</span>
      <span class="hplay"><Icon name="play" size={44} /></span>
    </button>

    <div class="hside">
      <button
        class="btn btn-primary"
        use:focusable={{ zone: 'hero', index: 1, onSelect: playAllEpisodes }}
      >
        <Icon name="play" size={24} /> Putar Semua
      </button>
      <button
        class="btn btn-ghost"
        use:focusable={{ zone: 'hero', index: 2, onSelect: () => onaction('Mode anak: penjelasan lebih sederhana') }}
      >
        <Icon name="users" size={24} /> Mode Keluarga
      </button>
    </div>
  </div>

  {#if useApiGrid}
    <div class="block">
      <SectionHead
        icon="flame"
        title="StikerNews dari ClassOS"
        sub={`${apiItems.length} artikel · semua channel kategori 2`}
        tone="#fb923c"
      />
      {#if newsPager.channels.length > 1}
        <div class="chan-pills">
          {#each newsPager.channels as ch, i (ch.id)}
            <button
              class="chan-pill"
              class:on={newsPager.activeChannelId === ch.id}
              use:focusable={{
                zone: 'category',
                index: 200 + i,
                onSelect: () => selectChannel(ch.id)
              }}
            >
              {ch.name}
            </button>
          {/each}
        </div>
      {/if}
      <div class="grid">
        {#each apiItems as item, i (item.id)}
          <article
            class="ecard api-card"
            style:background={item.theme.gradient}
            use:focusable={{
              zone: 'category',
              index: 100 + i,
              row: Math.floor(i / 5),
              col: i % 5,
              onSelect: () => openApiItem(item)
            }}
            onfocusin={(e) => e.currentTarget.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' })}
          >
            <button class="ecard-open">
              {#if item.thumbnail || item.imageUrl}
                <img class="api-thumb" src={item.thumbnail || item.imageUrl} alt={item.title} loading="lazy" />
              {:else}
                <span class="eicon"><Icon name={item.theme.icon} size={46} strokeWidth={1.5} /></span>
              {/if}
              <span class="etext">
                <strong>{item.title}</strong>
                <span class="emeta">
                  <span class="etag">{item.category}</span>
                  <span class="eage"><Icon name="clock" size={18} /> {item.duration}</span>
                </span>
              </span>
            </button>
          </article>
        {/each}
      </div>
      {#if newsPager.hasMore}
        <button
          class="btn btn-ghost load-more"
          use:focusable={{
            zone: 'category',
            index: 300,
            row: Math.ceil(apiItems.length / 5),
            col: 0,
            onSelect: () => {
              void loadMoreStikernews().then(() => onaction('Konten sebelumnya dimuat'));
            }
          }}
          onfocusin={(e) => e.currentTarget.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' })}
        >
          <Icon name="chevRight" size={22} />
          {newsPager.loadingMore ? 'Memuat…' : 'Muat Konten Sebelumnya'}
        </button>
      {/if}
    </div>
  {/if}

  <div class="block">
    <SectionHead icon="flame" title="Episode Harian" sub="Video animasi AI · baru setiap pagi" tone="#fb923c" />
    <div class="grid">
      {#each newsEpisodes as ep, i (ep.id)}
        <article
          class="ecard"
          style:background={ep.gradient}
          use:focusable={{ zone: 'category', index: i, onSelect: () => openEpisode(ep) }}
        >
          <button class="ecard-open">
            <span class="eicon"><Icon name={ep.icon} size={46} strokeWidth={1.5} /></span>
            <span class="etext">
              <strong>{ep.title}</strong>
              <span class="emeta">
                <span class="etag">{ep.topic}</span>
                <span class="eage"><Icon name="users" size={18} /> Usia {ep.age}</span>
              </span>
            </span>
          </button>
          <span class="efoot">
            <span class="efoot-meta"><Icon name="clock" size={16} /> {ep.duration}</span>
            <SavePlaylistButton
              item={toSavedItem({
                id: ep.id,
                title: ep.title,
                category: `${ep.topic} · Usia ${ep.age}`,
                duration: ep.duration,
                icon: ep.icon,
                gradient: ep.gradient,
                track: episodeQueue[i]
              })}
              {onaction}
              zone="category"
              index={i + 0.5}
            />
          </span>
        </article>
      {/each}
    </div>
  </div>

  <div class="block">
    <SectionHead icon="star" title="Pilihan Keluarga" sub="Paling sering ditonton bareng" tone="#facc15" />
    <div class="prow">
      {#each newsPicks as p, i (p.id)}
        <article
          class="pcard"
          style:background={p.gradient}
          use:focusable={{ zone: 'news', index: i, onSelect: () => openPick(p) }}
        >
          <button class="pcard-open">
            <span class="picon"><Icon name={p.icon} size={32} strokeWidth={1.6} /></span>
            <span class="ptext">
              <strong>{p.title}</strong>
              <span>AI Animated News</span>
            </span>
          </button>
          <span class="pfoot">
            <span class="pfoot-meta"><Icon name="clock" size={16} /> {p.duration}</span>
            <SavePlaylistButton
              item={toSavedItem({
                id: p.id,
                title: p.title,
                category: 'StikerNews · Pilihan Keluarga',
                duration: p.duration,
                icon: p.icon,
                gradient: p.gradient,
                track: pickTrack(p)
              })}
              {onaction}
              zone="news"
              index={i + 0.5}
            />
          </span>
        </article>
      {/each}
    </div>
  </div>

  <div class="block">
    <SectionHead icon="audio" title="Jelajah Topik Berita" sub="Pilih tema favorit keluarga" tone="#5eead4" />
    <div class="chips">
      {#each newsTopics as t, i (t.id)}
        <button
          class="chip"
          data-tone={t.tone}
          use:focusable={{ zone: 'playlist', index: i, onSelect: () => onaction(`Topik berita: ${t.label}`) }}
        >
          <Icon name={t.icon} size={32} />
          <span>{t.label}</span>
        </button>
      {/each}
    </div>
  </div>
</section>

<style>
  .view {
    display: flex;
    flex-direction: column;
    gap: 28px;
    padding: 10px 14px 120px 14px;
  }
  .vhead {
    display: grid;
    grid-template-columns: 1fr auto;
    grid-column-gap: 24px;
    align-items: center;
  }
  .vt h1 {
    font-size: 2.625rem;
    font-weight: 800;
    display: inline-grid;
    grid-auto-flow: column;
    grid-column-gap: 16px;
    align-items: center;
  }
  .vt p {
    margin-top: 4px;
    font-size: 1.1875rem;
    font-weight: 500;
    color: var(--muted);
  }
  .ai-chip {
    height: 46px;
    padding: 0 22px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    grid-column-gap: 10px;
    font-size: 1.125rem;
    font-weight: 700;
    background: rgba(124, 58, 237, 0.35);
    border: 2px solid rgba(168, 85, 247, 0.6);
  }

  .herorow {
    display: grid;
    grid-template-columns: 1fr 240px;
    gap: 20px;
    min-height: 224px;
  }
  .hero {
    position: relative;
    border-radius: 22px;
    overflow: hidden;
    border: 2px solid rgba(255, 255, 255, 0.2);
    padding: 24px 136px 24px 36px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: flex-start;
    gap: 12px;
  }
  .hbadge {
    height: 36px;
    padding: 0 18px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    grid-column-gap: 8px;
    font-size: 1.0625rem;
    font-weight: 800;
    letter-spacing: 0.4px;
    background: #dc2626;
    border: 2px solid #fca5a5;
  }
  .hcopy {
    display: grid;
    justify-items: start;
    align-content: center;
  }
  .hcopy strong {
    font-size: 2.25rem;
    line-height: 1.15;
    font-weight: 800;
  }
  .hcopy em {
    color: var(--gold);
    font-style: italic;
  }
  .hdesc {
    margin-top: 8px;
    max-width: 780px;
    font-size: 1.1875rem;
    line-height: 1.4;
    font-weight: 500;
    color: #eef0ff;
  }
  .hdur {
    position: absolute;
    right: 24px;
    bottom: 20px;
    height: 32px;
    padding: 0 14px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    grid-column-gap: 6px;
    font-size: 1rem;
    font-weight: 700;
    background: rgba(8, 13, 36, 0.7);
  }
  .hplay {
    position: absolute;
    right: 28px;
    top: 50%;
    transform: translateY(-50%);
    width: 92px;
    height: 92px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: rgba(8, 13, 36, 0.65);
    border: 3px solid rgba(255, 255, 255, 0.8);
  }
  .hside {
    display: grid;
    grid-template-rows: 1fr 1fr;
    gap: 16px;
  }
  .hside .btn {
    height: auto;
  }

  .block {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 20px;
  }
  .ecard {
    position: relative;
    min-height: 240px;
    border-radius: 18px;
    overflow: hidden;
    border: 2px solid rgba(255, 255, 255, 0.16);
    padding: 18px 20px 12px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 10px;
    text-align: left;
  }
  .ecard-open {
    flex: 1;
    min-height: 0;
    width: 100%;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 12px;
    text-align: left;
  }
  .efoot {
    flex-shrink: 0;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    font-size: 0.84375rem;
    font-weight: 600;
    color: #e4e8ff;
  }
  .efoot-meta {
    min-width: 0;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .eicon {
    color: rgba(255, 255, 255, 0.85);
    display: grid;
    flex-shrink: 0;
  }
  .etext {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
    width: 100%;
    min-width: 0;
  }
  .etext strong {
    font-size: 1.25rem;
    line-height: 1.3;
    font-weight: 700;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .emeta {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px 10px;
    flex-shrink: 0;
  }
  .etag {
    height: 28px;
    padding: 0 11px;
    border-radius: 8px;
    display: inline-flex;
    align-items: center;
    font-size: 0.90625rem;
    font-weight: 700;
    background: rgba(255, 255, 255, 0.22);
    white-space: nowrap;
  }
  .eage {
    display: inline-flex;
    align-items: center;
    grid-column-gap: 5px;
    font-size: 0.90625rem;
    font-weight: 600;
    color: #e4e8ff;
    white-space: nowrap;
  }

  .prow {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 20px;
  }
  .pcard {
    min-height: 158px;
    border-radius: 16px;
    padding: 16px 18px 10px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 8px;
    border: 2px solid rgba(255, 255, 255, 0.16);
    text-align: left;
  }
  .pcard-open {
    flex: 1;
    min-height: 0;
    width: 100%;
    display: grid;
    grid-template-columns: 54px 1fr;
    grid-column-gap: 16px;
    align-items: center;
    text-align: left;
  }
  .pfoot {
    flex-shrink: 0;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    font-size: 0.84375rem;
    font-weight: 600;
    color: #dfe3ff;
  }
  .pfoot-meta {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }
  .picon {
    width: 54px;
    height: 54px;
    border-radius: 14px;
    display: grid;
    place-items: center;
    background: rgba(8, 13, 36, 0.35);
  }
  .ptext {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    min-width: 0;
  }
  .ptext strong {
    font-size: 1.1875rem;
    line-height: 1.25;
    font-weight: 700;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .ptext span {
    font-size: 0.9375rem;
    font-weight: 600;
    color: #dfe3ff;
  }

  .chips {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 20px;
  }
  .chip {
    min-height: 72px;
    border-radius: 16px;
    padding: 12px 18px;
    display: grid;
    grid-template-columns: auto 1fr;
    grid-column-gap: 14px;
    align-items: center;
    font-size: 1.1875rem;
    font-weight: 700;
    background: rgba(255, 255, 255, 0.08);
    border: 2px solid rgba(255, 255, 255, 0.14);
  }
  .chip[data-tone='purple'] { background: linear-gradient(120deg, rgba(109, 40, 217, 0.75), rgba(168, 85, 247, 0.5)); }
  .chip[data-tone='green'] { background: linear-gradient(120deg, rgba(21, 128, 61, 0.75), rgba(74, 222, 128, 0.5)); }
  .chip[data-tone='blue'] { background: linear-gradient(120deg, rgba(29, 78, 216, 0.75), rgba(96, 165, 250, 0.5)); }
  .chip[data-tone='amber'] { background: linear-gradient(120deg, rgba(180, 83, 9, 0.75), rgba(251, 191, 36, 0.5)); }
  .chip[data-tone='pink'] { background: linear-gradient(120deg, rgba(190, 24, 93, 0.75), rgba(244, 114, 182, 0.5)); }
  .chip[data-tone='teal'] { background: linear-gradient(120deg, rgba(15, 118, 110, 0.75), rgba(45, 212, 191, 0.5)); }

  .chan-pills { display: flex; flex-wrap: wrap; gap: 12px; }
  .chan-pill {
    padding: 10px 22px; border-radius: 999px; font-size: 1rem; font-weight: 700;
    background: rgba(255,255,255,.08); border: 2px solid rgba(255,255,255,.2); color: var(--text);
  }
  .chan-pill.on { background: var(--gold); color: #1e1b4b; border-color: #fff; }
  .api-card { overflow: hidden; padding: 0; }
  .api-card .ecard-open { padding: 14px 16px 12px; }
  .api-thumb { width: 100%; height: 120px; object-fit: contain; border-radius: 12px; flex-shrink: 0; }
  .load-more { justify-self: center; min-height: 56px; padding: 0 32px; font-size: 1.125rem; }
</style>
