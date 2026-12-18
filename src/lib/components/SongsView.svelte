<script lang="ts">
  import Icon from './Icon.svelte';
  import SectionHead from './SectionHead.svelte';
  import LyricsScroller from './LyricsScroller.svelte';
  import SavePlaylistButton from './SavePlaylistButton.svelte';
  import { focusable } from '../nav/focusable';
  import { songItems } from '../data/menuContent';
  import { player, fmtTime, parseDurationSec, type TrackSource } from '../stores/player.svelte';
  import { songSources, songCues } from '../data/songSources';
  import { toEduSong } from '../stores/playlist.svelte';
  import { laguItems, contentStatus } from '../stores/contentStore.svelte';
  import type { IconName } from '../icons';

  interface Props {
    onaction: (message: string) => void;
  }
  let { onaction }: Props = $props();

  /** Lagu yang sedang dibuka di panel lirik (sinkron dengan pemutar global bila aktif). */
  let selectedId = $state('s1');
  const activeId = $derived(
    player.info?.kind === 'song' && player.trackId ? player.trackId : selectedId
  );
  const activeSong = $derived.by(() => {
    const found = songItems.find((s) => s.id === activeId);
    if (found) return found;
    // Trek di luar songItems (mis. "Lagu Edukasi Hari Ini" / sod1): pakai info player.
    const info = player.info;
    if (info && player.trackId === activeId) {
      return {
        id: info.id,
        title: info.title,
        artist: info.subtitle ?? 'Lagu Edukasi',
        duration: fmtTime(info.duration),
        icon: (info.icon ?? 'music') as IconName,
        gradient: info.gradient ?? songItems[0].gradient,
        hasLyrics: (info.lyrics?.length ?? 0) > 0
      };
    }
    return songItems[0];
  });
  const cues = $derived(songCues[activeId] ?? []);
  /** Durasi efektif: durasi pemutar bila sudah termuat, jika tidak metadata trek. */
  const activeDuration = $derived(
    player.duration ||
      songSources[activeId]?.duration ||
      parseDurationSec(activeSong.duration)
  );

  const songQueue: TrackSource[] = songItems.map((s) => {
    const src = songSources[s.id];
    return {
      id: s.id,
      kind: 'song',
      title: s.title,
      subtitle: s.artist,
      category: 'Lagu Edukasi',
      duration: src?.duration ?? parseDurationSec(s.duration),
      src: src?.src,
      icon: s.icon,
      gradient: s.gradient,
      lyrics: songCues[s.id] ?? []
    };
  });

  /** Buka lagu: tampilkan MiniPlayerBar persisten + muat trek dari nol. */
  function openSong(id: string, autoplay = true): void {
    selectedId = id;
    const target = songQueue.find((t) => t.id === id);
    if (!target) return;
    player.load(target, autoplay, songQueue);
    const song = songItems.find((s) => s.id === id);
    onaction(
      autoplay
        ? `Memutar: ${target.title}${song?.hasLyrics ? ' (dengan lirik)' : ''}`
        : `Siap: ${target.title}`
    );
  }

  // Halaman Lagu Edukasi (API) HANYA menampilkan laguItems (dari res.edukasiSongs).
  const useApiSongs = $derived(laguItems.length > 0);

  /** Objek utuh item kartu dikirim langsung ke pemutar (audioUrl + thumbnail miliknya). */
  function openApiSong(item: (typeof laguItems)[number]): void {
    selectedId = item.id;
    const track: TrackSource = {
      id: item.id,
      kind: 'song',
      title: item.title,
      subtitle: 'Lagu Edukasi',
      category: item.category,
      duration: item.durationSec,
      src: (item as { audioUrl?: string }).audioUrl,
      icon: item.theme.icon,
      gradient: item.theme.gradient,
      imageUrl: item.thumbnail || item.imageUrl,
      description: item.description || item.synopsis
    };
    player.load(
      track,
      true,
      laguItems.map((i) => ({
        ...track,
        id: i.id,
        title: i.title,
        src: (i as { audioUrl?: string }).audioUrl,
        imageUrl: i.thumbnail || i.imageUrl,
        description: i.description || i.synopsis
      }))
    );
    onaction(`Memutar: ${item.title}`);
  }

  function closeSong(): void {
    player.stop();
    onaction('Pemutar ditutup');
  }

  const mixItems: { id: string; title: string; icon: IconName; gradient: string; meta: string }[] = [
    { id: 'mx1', title: 'Lagu-lagu Pengantar Tidur', icon: 'moon', gradient: 'linear-gradient(120deg, #1e293b, #64748b)', meta: '8 lagu · mode audio' },
    { id: 'mx2', title: 'Nyanyian Sambil Belajar Sains', icon: 'flask', gradient: 'linear-gradient(120deg, #1e40af, #60a5fa)', meta: '5 lagu edukasi' },
    { id: 'mx3', title: 'Lagu Anak Nusantara', icon: 'temple', gradient: 'linear-gradient(120deg, #92400e, #fbbf24)', meta: '10 lagu daerah' },
    { id: 'mx4', title: 'Koleksi Lagu Favorit Keluarga', icon: 'heart', gradient: 'linear-gradient(120deg, #be185d, #f472b6)', meta: '12 lagu · gabungan' }
  ];
</script>

<section class="view">
  <header class="vhead">
    <div class="vt">
      <h1><Icon name="music" size={42} /> Lagu Edukasi</h1>
      <p>Lagu anak yang seru & mendidik — nyanyi bareng atau dengar sambil bermain.</p>
    </div>
  </header>

  {#if useApiSongs}
    <div class="block">
      <SectionHead icon="music" title="Lagu Edukasi dari ClassOS" sub={`${laguItems.length} lagu · lagu edukasi`} tone="#a78bfa" />
      <div class="grid">
        {#each laguItems as item, i (item.id)}
          <article
            class="scard"
            class:selected={player.trackId === item.id}
            style:background={item.theme.gradient}
            use:focusable={{ zone: 'category', index: i, onSelect: () => openApiSong(item) }}
            onfocusin={(e) => e.currentTarget.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' })}
          >
            <button class="scard-main">
              {#if item.thumbnail || item.imageUrl}
                <img class="sthumb" src={item.thumbnail || item.imageUrl} alt={item.title} loading="lazy" style="object-fit: contain" />
              {:else}
                <span class="sthumb"><Icon name={item.theme.icon} size={40} strokeWidth={1.5} /></span>
              {/if}
              <span class="stext">
                <strong>{item.title}</strong>
                <span>{item.level ?? item.meta ?? item.category}</span>
              </span>
            </button>
            <span class="sfoot">
              <span></span>
              <SavePlaylistButton item={toEduSong({ id: item.id, title: item.title, subtitle: 'Lagu Edukasi', duration: item.durationSec, gradient: item.theme.gradient, icon: item.theme.icon, imageUrl: item.thumbnail || item.imageUrl, src: (item as { audioUrl?: string }).audioUrl || item.src, lyrics: item.lyrics ?? [] })} {onaction} zone="category" index={i + 0.5} />
            </span>
          </article>
        {/each}
      </div>
    </div>
  {:else}
  <div class="block">
    <SectionHead icon="music" title="Lagu Edukasi Pilihan" sub="6 lagu keluarga siap dinyanyikan" tone="#a78bfa" />
    <div class="grid">
      {#each songItems as s, i (s.id)}
        <article
          class="scard"
          class:selected={player.trackId === s.id}
          style:background={s.gradient}
          use:focusable={{ zone: 'category', index: i, onSelect: () => openSong(s.id) }}
          onfocusin={(e) => e.currentTarget.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' })}
        >
          <button class="scard-main">
            <span class="sthumb"><Icon name={s.icon} size={40} strokeWidth={1.5} /></span>
            <span class="stext">
              <strong>{s.title}</strong>
              <span>{s.artist}</span>
            </span>
          </button>
          <span class="sfoot">
            <span class="stags">
              {#if s.hasLyrics}<span class="stag"><Icon name="book" size={16} /> Lirik</span>{/if}
              <span class="sdur"><Icon name="clock" size={16} /> {s.duration}</span>
            </span>
            <SavePlaylistButton
              item={toEduSong({
                id: s.id,
                title: s.title,
                subtitle: s.artist,
                duration: songSources[s.id]?.duration ?? parseDurationSec(s.duration),
                gradient: s.gradient,
                icon: s.icon,
                lyrics: songCues[s.id] ?? [],
                src: songSources[s.id]?.src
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

  {/if}

  <div class="block">
    <SectionHead
      icon="book"
      title="Lirik Sing-Along"
      sub={`${activeSong.title} — lirik tersinkron, teks besar`}
      tone="#f472b6"
    />
    <div class="player" style:background={activeSong.gradient}>
      <div class="pinfo">
        <span class="ptitle"><Icon name="music" size={26} /> {activeSong.title}</span>
        <span class="partist">{activeSong.artist} · {fmtTime(activeDuration)}</span>
        <span class="pctrl">
          <button
            class="pbtn"
            use:focusable={{ zone: 'news', index: 1, onSelect: () => player.seek(player.time - 10) }}
          >
            <Icon name="chevLeft" size={20} /> 10
          </button>
          <button
            class="pbtn primary"
            use:focusable={{ zone: 'news', index: 0, onSelect: () => player.toggle() }}
          >
            <Icon name={player.status === 'playing' ? 'pause' : 'play'} size={22} />
            {player.status === 'playing' ? 'Jeda' : 'Putar'}
          </button>
          <button
            class="pbtn"
            use:focusable={{ zone: 'news', index: 2, onSelect: () => player.seek(player.time + 10) }}
          >
            10 <Icon name="chevRight" size={20} />
          </button>
          <span class="ptime">{fmtTime(player.time)} / {fmtTime(activeDuration)}</span>
        </span>
      </div>

      <LyricsScroller
        {cues}
        time={player.time}
        playing={player.status === 'playing'}
        height={168}
      />

      <button
        class="pclose"
        use:focusable={{ zone: 'news', index: 3, onSelect: closeSong }}
      >
        <Icon name="back" size={20} /> Tutup
      </button>
    </div>
  </div>

  <div class="block">
    <SectionHead icon="playlist" title="Campuran Keluarga" sub="Gabungan lagu & cerita untuk waktu santai" tone="#5eead4" />
    <div class="mix">
      {#each mixItems as m, i (m.id)}
        <button
          class="mcard"
          style:background={m.gradient}
          use:focusable={{ zone: 'playlist', index: i, onSelect: () => onaction(`Playlist: ${m.title}`) }}
        >
          <span class="micon"><Icon name={m.icon} size={34} strokeWidth={1.6} /></span>
          <span class="mtext2">
            <strong>{m.title}</strong>
            <span>{m.meta}</span>
          </span>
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
  .scard {
    min-height: 204px;
    border-radius: 18px;
    padding: 16px 14px 12px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    align-items: stretch;
    gap: 10px;
    border: 2px solid rgba(255, 255, 255, 0.16);
    text-align: left;
  }
  .scard-main {
    flex: 1;
    min-width: 0;
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
    text-align: left;
  }
  .sfoot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    width: 100%;
    min-width: 0;
  }
  .scard.selected {
    border-color: var(--gold);
    box-shadow: inset 0 0 0 2px rgba(250, 204, 21, 0.55);
  }
  .sthumb {
    width: 54px;
    height: 54px;
    border-radius: 14px;
    display: grid;
    place-items: center;
    background: rgba(8, 13, 36, 0.35);
    flex-shrink: 0;
  }
  .stext {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
    width: 100%;
    min-width: 0;
  }
  .stext strong {
    font-size: 1.1875rem;
    line-height: 1.25;
    font-weight: 700;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .stext span {
    font-size: 0.9375rem;
    font-weight: 500;
    color: #e4e8ff;
  }
  .stags {
    display: inline-flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    flex-shrink: 0;
  }
  .stag {
    height: 26px;
    padding: 0 10px;
    border-radius: 8px;
    display: inline-flex;
    align-items: center;
    grid-column-gap: 5px;
    font-size: 0.84375rem;
    font-weight: 700;
    background: rgba(255, 255, 255, 0.25);
  }
  .sdur {
    display: inline-flex;
    align-items: center;
    grid-column-gap: 5px;
    font-size: 0.875rem;
    font-weight: 600;
    color: #e4e8ff;
  }

  /* Panel pemutar: grid dua kolom (info+kontrol | lirik) — tinggi tetap agar
     lirik tidak pernah mendorong tata letak halaman. */
  .player {
    position: relative;
    height: 236px;
    border-radius: 20px;
    border: 2px solid rgba(255, 255, 255, 0.18);
    padding: 18px 24px;
    display: grid;
    grid-template-columns: 420px 1fr;
    grid-column-gap: 26px;
    align-items: stretch;
    text-align: left;
  }
  .pinfo {
    display: grid;
    grid-template-rows: auto auto 1fr;
    grid-row-gap: 8px;
    align-content: start;
    min-width: 0;
  }
  .ptitle {
    font-size: 1.625rem;
    font-weight: 800;
    line-height: 1.15;
    display: inline-flex;
    align-items: center;
    grid-column-gap: 12px;
  }
  .partist {
    font-size: 1.0625rem;
    font-weight: 600;
    color: #e4e8ff;
  }
  .pctrl {
    display: grid;
    grid-auto-flow: column;
    grid-column-gap: 10px;
    align-items: center;
    justify-content: start;
    align-self: end;
  }
  .pbtn {
    height: 52px;
    padding: 0 16px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    grid-column-gap: 8px;
    font-size: 1.125rem;
    font-weight: 800;
    background: rgba(8, 13, 36, 0.55);
    border: 2px solid rgba(255, 255, 255, 0.5);
  }
  .pbtn.primary {
    background: linear-gradient(90deg, #7c3aed, #a855f7);
    border-color: rgba(255, 255, 255, 0.85);
  }
  .ptime {
    font-size: 1rem;
    font-weight: 700;
    color: #e9ecff;
    font-variant-numeric: tabular-nums;
  }
  .pclose {
    position: absolute;
    right: 18px;
    top: 14px;
    height: 40px;
    padding: 0 14px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    grid-column-gap: 6px;
    font-size: 1rem;
    font-weight: 700;
    background: rgba(8, 13, 36, 0.6);
    border: 2px solid rgba(255, 255, 255, 0.4);
  }

  .mix {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 20px;
  }
  .mcard {
    min-height: 112px;
    border-radius: 16px;
    padding: 16px 20px;
    display: grid;
    grid-template-columns: auto 1fr;
    grid-column-gap: 16px;
    align-items: center;
    border: 2px solid rgba(255, 255, 255, 0.16);
    text-align: left;
  }
  .micon {
    width: 54px;
    height: 54px;
    border-radius: 14px;
    display: grid;
    place-items: center;
    background: rgba(8, 13, 36, 0.35);
  }
  .mtext2 {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
    min-width: 0;
  }
  .mtext2 strong {
    font-size: 1.125rem;
    line-height: 1.25;
    font-weight: 700;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .mtext2 span {
    font-size: 0.9375rem;
    font-weight: 500;
    color: #dfe3ff;
  }
</style>
