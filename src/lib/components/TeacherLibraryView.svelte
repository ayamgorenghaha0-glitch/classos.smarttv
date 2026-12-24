<script lang="ts">
  import { onDestroy, untrack } from 'svelte';
  import Icon from './Icon.svelte';
  import type { MediaItem } from '../types';
  import {
    fetchTeacherFavorites,
    fetchTeacherPlaylistDetail,
    fetchTeacherPlaylists,
    formatAudioDuration,
    getCachedDuration,
    isAuthError,
    probeAudioDuration,
    type TeacherContentItem,
    type TeacherPlaylist,
    type TeacherSession
  } from '../services/teacherLibrary';

  interface Props {
    session: TeacherSession | null;
    active: boolean;
    onOpenLogin: () => void;
    onBrowseCatalog?: () => void;
    onSessionChange: (session: TeacherSession) => void;
    onPlay: (items: MediaItem[], startIndex: number) => void;
  }

  let { session, active, onOpenLogin, onBrowseCatalog, onSessionChange, onPlay }: Props = $props();

  type ZoneName = 'playlists' | 'actions' | 'items';

  let playlists = $state<TeacherPlaylist[]>([]);
  let playlistIndex = $state(0); // 0 = Favorit (default); 1..playlists.length = playlist
  let items = $state<TeacherContentItem[]>([]);
  let itemIndex = $state(0);
  let zone = $state<ZoneName>('playlists');
  let switchCol = $state<0 | 1>(0); // 0 = "<" sebelumnya, 1 = ">" berikutnya
  let heroCol = $state(0);
  let guestCol = $state(0);
  let loading = $state(false);
  let errorMsg = $state('');
  let authRequired = $state(false);
  let lastSyncLabel = $state('');
  let durations = $state<Record<string, number>>({});
  let requestSeq = 0;
  let alive = true;
  let listEl = $state<HTMLElement | null>(null);

  /** Sesi demo (login dummy) punya accessToken + flag isDemo tapi tanpa teacher_user_id. */
  const isDemoSession = $derived(
    Boolean((session as (TeacherSession & { isDemo?: boolean }) | null)?.isDemo)
  );
  const hasTeacher = $derived(
    Boolean(session?.accessToken && (session.teacherUserId || isDemoSession))
  );
  const isFavorite = $derived(playlistIndex === 0);
  const collectionTotal = $derived(playlists.length + 1);
  const selectedPlaylist = $derived(isFavorite ? null : (playlists[playlistIndex - 1] ?? null));
  const coverTitle = $derived(
    isFavorite ? 'Favorit' : selectedPlaylist?.name || 'Playlist Saya'
  );
  /** Cover konten guru: API bisa mengirim `gambar_url` atau `image_url`. */
  function coverOf(item: TeacherContentItem): string {
    return item.gambar_url || item.image_url;
  }

  const coverImage = $derived.by(() => {
    if (selectedPlaylist?.thumbnailUrl) return selectedPlaylist.thumbnailUrl;
    const withCover = items.find((i) => coverOf(i));
    return withCover ? coverOf(withCover) : '';
  });
  const teacherLabel = $derived(
    session?.teacherName || (session?.teacherUserId ? `Guru ${session.teacherUserId}` : '')
  );

  function syncSession(next: TeacherSession): void {
    if (next.accessToken !== session?.accessToken) onSessionChange(next);
  }

  function trackDurations(list: TeacherContentItem[]): void {
    for (const item of list) {
      const url = item.audio_url || item.podcast_url;
      if (!url) continue;
      const cached = getCachedDuration(url);
      if (cached !== null) durations[url] = cached;
      else {
        void probeAudioDuration(url).then((sec) => {
          if (alive && sec !== null) durations[url] = sec;
        });
      }
    }
  }

  function durationLabel(item: TeacherContentItem): string {
    const url = item.audio_url || item.podcast_url;
    return formatAudioDuration(url ? (durations[url] ?? getCachedDuration(url)) : null);
  }

  async function loadPlaylists(resetSelection = true): Promise<void> {
    if (!alive || !session?.teacherUserId) return;
    const seq = ++requestSeq;
    loading = true;
    errorMsg = '';
    try {
      const res = await fetchTeacherPlaylists(session);
      if (!alive || seq !== requestSeq) return;
      syncSession(res.session);
      playlists = res.items;
      if (resetSelection) playlistIndex = 0; // Favorit selalu koleksi default
      else if (playlistIndex > playlists.length) playlistIndex = playlists.length;
      await loadCurrentItems(seq);
    } catch (err) {
      if (!alive || seq !== requestSeq) return;
      handleError(err);
    } finally {
      if (alive && seq === requestSeq) loading = false;
    }
  }

  async function loadCurrentItems(existingSeq?: number): Promise<void> {
    if (!alive || !session?.teacherUserId) return;
    const seq = existingSeq ?? ++requestSeq;
    loading = true;
    errorMsg = '';
    try {
      let list: TeacherContentItem[] = [];
      if (!isFavorite) {
        const selected = playlists[playlistIndex - 1];
        if (selected) {
          const res = await fetchTeacherPlaylistDetail(selected.id, session);
          if (!alive || seq !== requestSeq) return;
          syncSession(res.session);
          list = res.items;
        }
      } else {
        const res = await fetchTeacherFavorites(session);
        if (!alive || seq !== requestSeq) return;
        syncSession(res.session);
        list = res.items;
      }
      items = list;
      itemIndex = Math.min(itemIndex, Math.max(0, list.length - 1));
      trackDurations(list);
      lastSyncLabel = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    } catch (err) {
      if (!alive || seq !== requestSeq) return;
      handleError(err);
    } finally {
      if (alive && seq === requestSeq) loading = false;
    }
  }

  function handleError(err: unknown): void {
    if (isAuthError(err)) {
      authRequired = true;
      errorMsg = 'Sesi login berakhir (401). Silakan masuk ulang untuk menyegarkan token.';
    } else {
      errorMsg = err instanceof Error ? err.message : 'Gagal memuat data dari ClassOS.';
    }
  }

  function selectCollection(index: number): void {
    const total = collectionTotal;
    playlistIndex = ((index % total) + total) % total;
    void loadCurrentItems();
  }

  function manualRefresh(): void {
    if (!hasTeacher || loading) return;
    authRequired = false;
    if (isFavorite) void loadCurrentItems();
    else void loadPlaylists(false);
  }

  function toMediaItem(raw: TeacherContentItem, index: number): MediaItem {
    const sec = getCachedDuration(raw.audio_url || raw.podcast_url) ?? durations[raw.audio_url || raw.podcast_url] ?? 180;
    const isSong = String(raw.jenis) === '1' || String(raw.jenis).toLowerCase() === 'song';
    return {
      id: `teacher-${raw.id_lonceng || index}`,
      title: raw.title,
      synopsis: raw.isi || raw.title,
      category: raw.channel_name || (isSong ? 'Lagu Edukasi' : 'StikerNews Guru'),
      duration: formatAudioDuration(sec).replace('--:--', '03:00'),
      durationSec: sec,
      kind: isSong ? 'song' : 'news',
      theme: {
        gradient: isSong
          ? 'linear-gradient(135deg,#2e1065,#7c3aed,#c084fc)'
          : 'linear-gradient(135deg,#102563,#1d4ed8,#0ea5e9)',
        accent: '#a78bfa',
        secondary: '#60a5fa',
        pattern: isSong ? 'notes' : 'waves',
        icon: isSong ? 'music' : 'book'
      },
      badge: isFavorite ? 'FAVORIT GURU' : 'PLAYLIST GURU',
      meta: raw.channel_name || 'Konten Guru',
      podcastText: raw.isi,
      src: raw.audio_url || raw.podcast_url || undefined,
      audioUrl: raw.audio_url || undefined,
      podcastUrl: raw.podcast_url || undefined,
      thumbnail: coverOf(raw) || undefined,
      imageUrl: coverOf(raw) || undefined,
      channelId: raw.id_channel != null ? String(raw.id_channel) : undefined,
      createdAt: raw.created_at
    };
  }

  function playItem(index: number): void {
    if (!items[index]) return;
    onPlay(items.map(toMediaItem), index);
  }

  function playAll(): void {
    if (!items.length) return;
    onPlay(items.map(toMediaItem), 0);
  }

  function playShuffle(): void {
    if (!items.length) return;
    const queue = items.map(toMediaItem);
    for (let i = queue.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = queue[i];
      queue[i] = queue[j];
      queue[j] = tmp;
    }
    onPlay(queue, 0);
  }

  function activateGuestChoice(): void {
    if (guestCol === 0) onOpenLogin();
    else onBrowseCatalog?.();
  }

  function onWindowKeyDown(e: KeyboardEvent): void {
    if (!active) return;
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
    if (e.keyCode === 461 || e.keyCode === 10009) return;

    if (!hasTeacher || authRequired) {
      const isBackKey = e.key === 'Escape' || e.key === 'Backspace' || e.keyCode === 27 || e.keyCode === 8;
      if (isBackKey) return; // biarkan App menangani kembali ke Beranda
      const guestKeys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter'];
      if (!guestKeys.includes(e.key) && e.keyCode !== 13) return;
      // ArrowLeft dari tombol paling kiri -> serahkan ke App (sidebar rail).
      if (e.key === 'ArrowLeft' && guestCol === 0) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.key === 'ArrowLeft') {
        if (guestCol > 0) guestCol = 0;
      } else if (e.key === 'ArrowRight') {
        if (guestCol < 1) guestCol = 1;
      } else if (e.key === 'Enter' || e.keyCode === 13) {
        activateGuestChoice();
      }
      return;
    }

    const isBack = e.key === 'Escape' || e.key === 'Backspace' || e.keyCode === 27 || e.keyCode === 8;
    if (isBack) {
      if (zone !== 'playlists') {
        e.preventDefault();
        e.stopImmediatePropagation();
        zone = 'playlists';
        return;
      }
      // Let App handle back-to-home at top level.
      return;
    }

    const keys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter'];
    if (!keys.includes(e.key) && e.keyCode !== 13) return;

    // ArrowLeft dari tombol "<" (elemen paling kiri) -> jangan ditelan agar
    // App.svelte memindahkan fokus D-Pad kembali ke rail sidebar.
    if (e.key === 'ArrowLeft' && zone === 'playlists' && switchCol === 0) return;

    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.key === 'Enter' || e.keyCode === 13) {
      if (zone === 'playlists') selectCollection(playlistIndex + (switchCol === 0 ? -1 : 1));
      else if (zone === 'actions') {
        if (heroCol === 0) playAll();
        else playShuffle();
      } else playItem(itemIndex);
      return;
    }

    if (zone === 'playlists') {
      if (e.key === 'ArrowLeft') switchCol = 0;
      else if (e.key === 'ArrowRight') {
        // ">" adalah ujung kanan kolom kiri: panah kanan sekali lagi masuk
        // langsung ke daftar trek (atau baris aksi bila daftar kosong).
        if (switchCol === 0) switchCol = 1;
        else if (items.length) {
          zone = 'items';
          itemIndex = Math.min(itemIndex, items.length - 1);
        } else {
          zone = 'actions';
          heroCol = 0;
        }
      } else if (e.key === 'ArrowDown') {
        zone = 'actions';
        heroCol = 0;
      }
    } else if (zone === 'actions') {
      if (e.key === 'ArrowLeft') {
        if (heroCol === 0) zone = 'playlists';
        else heroCol = 0;
      }
      else if (e.key === 'ArrowRight') {
        if (heroCol === 0) heroCol = 1;
        else if (items.length) {
          zone = 'items';
          itemIndex = Math.min(itemIndex, items.length - 1);
        }
      }
      else if (e.key === 'ArrowUp') zone = 'playlists';
      else if (e.key === 'ArrowDown' && items.length) {
        zone = 'items';
        itemIndex = Math.min(itemIndex, items.length - 1);
      }
    } else {
      if (e.key === 'ArrowUp') {
        if (itemIndex === 0) {
          zone = 'actions';
          heroCol = 0;
        } else itemIndex -= 1;
      } else if (e.key === 'ArrowDown') {
        if (items.length) itemIndex = Math.min(items.length - 1, itemIndex + 1);
      } else if (e.key === 'ArrowLeft') {
        // Trek berada di kolom kanan: kiri kembali ke switcher ">"
        // (bukan ke baris aksi) agar handoff switcher <-> trek simetris.
        zone = 'playlists';
        switchCol = 1;
      }
    }
  }

  window.addEventListener('keydown', onWindowKeyDown, true);
  onDestroy(() => {
    alive = false;
    window.removeEventListener('keydown', onWindowKeyDown, true);
  });

  $effect(() => {
    if (!active || zone !== 'items') return;
    const idx = itemIndex;
    document.querySelector(`[data-item-idx="${idx}"]`)?.scrollIntoView({ block: 'nearest' });
  });

  // Daftar kosong saat fokus ada di trek → jangan biarkan fokus tak terlihat.
  $effect(() => {
    if (zone === 'items' && items.length === 0) {
      zone = 'actions';
      heroCol = 0;
    }
  });

  // Reload when session identity / teacher changes or menu becomes active again.
  let loadSignature = $state('');
  $effect(() => {
    const sig = `${session?.accessToken ?? ''}|${session?.teacherUserId ?? ''}`;
    if (sig !== loadSignature) {
      loadSignature = sig;
      if (session?.accessToken && session?.teacherUserId) {
        untrack(() => {
          authRequired = false;
          void loadPlaylists(true);
        });
      } else {
        playlists = [];
        items = [];
      }
    }
  });
</script>

<div class="tl-lib">
  {#if !hasTeacher || authRequired}
    <div class="tl-guest">
      <div class="tl-guest-grid">
        <div class="tl-guest-copy">
          <span class="tl-guest-label">Playlist Saya</span>
          <h3>Simpan Playlist Favoritmu</h3>
          <p>
            {authRequired
              ? errorMsg || 'Sesi login berakhir. Masuk ulang untuk membuka playlist dan favorit gurumu.'
              : 'Masuk untuk melihat playlist dan lagu edukasi favorit yang dikelola dari HP melalui ClassOS Family.'}
          </p>
          <div class="tl-guest-actions">
            <button
              type="button"
              class="tl-guest-btn primary"
              class:tl-focus={active && guestCol === 0}
              onclick={onOpenLogin}
              onmouseenter={() => (guestCol = 0)}
            >
              {authRequired ? 'Masuk Ulang' : 'Masuk Sekarang'}
            </button>
            <button
              type="button"
              class="tl-guest-btn secondary"
              class:tl-focus={active && guestCol === 1}
              onclick={() => onBrowseCatalog?.()}
              onmouseenter={() => (guestCol = 1)}
            >
              Jelajahi Katalog
            </button>
          </div>
        </div>
        <div class="tl-guest-visual" aria-hidden="true">
          <div class="tl-guest-stack">
            <div class="tl-guest-card g1">
              <Icon name="music" size={28} />
              <div><strong>Fokus Pagi</strong><span>12 lagu edukasi</span></div>
            </div>
            <div class="tl-guest-card g2">
              <Icon name="playlist" size={28} />
              <div><strong>Playlist Saya</strong><span>Materi belajar pilihan guru</span></div>
            </div>
            <div class="tl-guest-card g3">
              <Icon name="heart" size={28} />
              <div><strong>Favorit Guru</strong><span>Konten kesukaan dari ClassOS</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  {:else}
    {#if errorMsg && !authRequired}
      <div class="tl-error" role="alert">
        <span>{errorMsg}</span>
        <button type="button" onclick={manualRefresh}>Coba Lagi</button>
      </div>
    {/if}

    <div class="tl-split">
      <!-- Kiri: cover editorial besar + Putar Semua / Shuffle -->
      <section class="tl-left" aria-label={coverTitle}>
        <div
          class="tl-cover"
          style:background={isFavorite
            ? 'linear-gradient(140deg,#4c1d95,#db2777)'
            : 'linear-gradient(140deg,#1e1b4b,#4f46e5)'}
        >
          {#if coverImage}
            {#key coverImage}
              <img
                src={coverImage}
                alt={coverTitle}
                onerror={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = 'none';
                }}
              />
            {/key}
          {:else}
            <Icon name={isFavorite ? 'heart' : 'playlist'} size={120} strokeWidth={1.2} />
          {/if}
          <span class="tl-cover-tag">
            {isFavorite ? 'FAVORIT GURU' : 'PLAYLIST SAYA'}
          </span>
        </div>

        <div class="tl-cover-copy">
          <div class="tl-title-row">
            <button
              type="button"
              class="tl-switch"
              class:tl-focus={active && zone === 'playlists' && switchCol === 0}
              aria-label="Koleksi sebelumnya"
              onclick={() => selectCollection(playlistIndex - 1)}
              onmouseenter={() => {
                zone = 'playlists';
                switchCol = 0;
              }}
            >
              <Icon name="chevLeft" size={34} strokeWidth={2.6} />
            </button>
            <h3>{coverTitle}</h3>
            <button
              type="button"
              class="tl-switch"
              class:tl-focus={active && zone === 'playlists' && switchCol === 1}
              aria-label="Koleksi berikutnya"
              onclick={() => selectCollection(playlistIndex + 1)}
              onmouseenter={() => {
                zone = 'playlists';
                switchCol = 1;
              }}
            >
              <Icon name="chevRight" size={34} strokeWidth={2.6} />
            </button>
          </div>
          <p class="tl-cover-meta">
            {items.length} konten{#if teacherLabel} · {teacherLabel}{/if}
          </p>
          {#if session?.schoolName || lastSyncLabel}
            <p class="tl-cover-meta-sub">
              {#if session?.schoolName}{session.schoolName}{/if}{#if session?.schoolName && lastSyncLabel} · {/if}{#if lastSyncLabel}sinkron {lastSyncLabel}{/if}
            </p>
          {/if}
        </div>

        <div class="tl-play-actions">
          <button
            type="button"
            class="tl-play-btn primary"
            class:tl-focus={active && zone === 'actions' && heroCol === 0}
            disabled={!items.length}
            onclick={playAll}
            onmouseenter={() => {
              zone = 'actions';
              heroCol = 0;
            }}
          >
            <Icon name="play" size={30} />
            <span>Putar Semua</span>
          </button>
          <button
            type="button"
            class="tl-play-btn shuffle"
            class:tl-focus={active && zone === 'actions' && heroCol === 1}
            disabled={!items.length}
            aria-label="Putar acak (shuffle)"
            title="Putar acak (shuffle)"
            onclick={playShuffle}
            onmouseenter={() => {
              zone = 'actions';
              heroCol = 1;
            }}
          >
            <Icon name="shuffle" size={30} />
          </button>
        </div>
      </section>

      <!-- Kanan: daftar konten bernomor 01, 02, 03 -->
      <section class="tl-right-list" aria-label="Daftar konten">
        <div class="tl-list-head">
          <p class="tl-label">{isFavorite ? 'Semua Favorit' : 'Semua Konten'}</p>
          <span class="tl-count">{items.length} item</span>
        </div>

        <div class="tl-list" bind:this={listEl}>
          {#if loading && items.length === 0}
            <div class="tl-skeleton">Memuat konten dari ClassOS...</div>
          {:else if items.length === 0 && !errorMsg}
            <div class="tl-empty">
              <Icon name={isFavorite ? 'heart' : 'playlist'} size={54} strokeWidth={1.4} />
              <h4>{isFavorite ? 'Favorit masih kosong' : 'Playlist ini masih kosong'}</h4>
              <p>Tambahkan konten lewat aplikasi ClassOS di HP, lalu buka ulang menu ini.</p>
            </div>
          {:else}
            <div class="tl-queue">
              {#each items as item, i (`${isFavorite ? 'fav' : (selectedPlaylist?.id ?? 'pl')}-${item.id_lonceng}-${i}`)}
                <button
                  type="button"
                  class="tl-row"
                  class:tl-focus={active && zone === 'items' && i === itemIndex}
                  data-item-idx={i}
                  onclick={() => playItem(i)}
                  onmouseenter={() => {
                    zone = 'items';
                    itemIndex = i;
                  }}
                >
                  <span class="tl-idx">{String(i + 1).padStart(2, '0')}</span>
                  <span class="tl-thumb">
                    {#if coverOf(item)}
                      <img src={coverOf(item)} alt="" loading="lazy" />
                    {:else}
                      <Icon
                        name={String(item.jenis) === '1' ? 'music' : 'playlist'}
                        size={34}
                        strokeWidth={1.7}
                      />
                    {/if}
                  </span>
                  <span class="tl-body">
                    <strong>{item.title}</strong>
                    <span>{item.channel_name || 'ClassOS'}</span>
                  </span>
                  <span class="tl-dur">{durationLabel(item)}</span>
                </button>
              {/each}
            </div>
          {/if}
        </div>
      </section>
    </div>
  {/if}
</div>

<style>
  .tl-lib {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 14px;
    flex: 1;
    height: 100%;
    min-height: 0;
    padding: 24px 4px;
    overflow: visible;
  }
  .tl-title-row {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
    max-width: 100%;
    /* Clearance kiri 8px agar tombol "<" tidak pernah terpotong tepi. */
    padding-left: 8px;
  }
  .tl-switch {
    flex-shrink: 0;
    width: 48px;
    height: 48px;
    border-radius: 14px;
    display: grid;
    place-items: center;
    color: #e9d5ff;
    background: rgba(124, 58, 237, 0.22);
    border: 1px solid rgba(167, 139, 250, 0.4);
    cursor: pointer;
    transition: transform 140ms ease-out, background 140ms ease-out;
  }
  .tl-switch:hover {
    background: rgba(124, 58, 237, 0.38);
  }

  /* Split editorial layout: kolom kiri terkunci 300–360px, kanan fleksibel
     min-w-0 dengan daftar dibatasi max-width 980px. Konten di-center vertikal
     di dalam .tl-lib agar tidak menumpuk di atas dengan ruang kosong bawah. */
  .tl-split {
    flex: 1;
    width: 100%;
    min-height: 0;
    max-height: 100%;
    max-width: 1560px;
    margin: 0 auto;
    display: grid;
    grid-template-columns: 460px minmax(0, 1fr);
    gap: 64px;
    align-items: center;
    padding: 12px;
  }
  .tl-left {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 24px;
    width: 100%;
    min-width: 0;
    min-height: 0;
    max-height: 100%;
    overflow-y: auto;
    overflow-x: hidden;
    scrollbar-width: none;
    padding: 4px 8px 4px 8px;
  }
  .tl-left::-webkit-scrollbar {
    display: none;
  }
  .tl-cover {
    position: relative;
    width: 100%;
    max-width: 400px;
    aspect-ratio: 1 / 1;
    border-radius: 24px;
    display: grid;
    place-items: center;
    color: #ffffff;
    overflow: hidden;
    border: 1px solid rgba(255, 255, 255, 0.14);
    box-shadow:
      0 24px 60px rgba(3, 6, 20, 0.55),
      0 4px 16px rgba(124, 58, 237, 0.25);
    flex-shrink: 0;
  }
  .tl-cover img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .tl-cover-tag {
    position: absolute;
    left: 16px;
    bottom: 16px;
    padding: 8px 18px;
    border-radius: 999px;
    font-size: 0.9rem;
    font-weight: 800;
    letter-spacing: 0.08em;
    color: #f8fafc;
    background: rgba(6, 9, 26, 0.78);
    border: 1px solid rgba(255, 255, 255, 0.2);
  }
  .tl-cover-copy {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
    max-width: 100%;
  }
  .tl-title-row h3 {
    flex: 1;
    min-width: 0;
    margin: 0;
    font-size: 2.125rem;
    font-weight: 800;
    letter-spacing: -0.02em;
    color: var(--text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .tl-cover-meta {
    margin: 0;
    font-size: 1.125rem;
    font-weight: 600;
    color: #b9c2e6;
    white-space: nowrap;
    overflow: visible;
    max-width: 100%;
  }
  .tl-cover-meta-sub {
    margin: 0;
    font-size: 0.95rem;
    font-weight: 600;
    color: #8b96c4;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 100%;
  }
  .tl-play-actions {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    max-width: 100%;
  }
  .tl-play-btn {
    height: 56px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    font-size: 1.25rem;
    font-weight: 800;
    border: 1px solid transparent;
    cursor: pointer;
    transition: transform 140ms ease-out, box-shadow 140ms ease-out;
  }
  .tl-play-btn.primary {
    flex: 1;
    min-width: 0;
    padding: 0 22px;
    color: #0b1020;
    background: #ffffff;
  }
  .tl-play-btn.shuffle {
    flex-shrink: 0;
    width: 56px;
    padding: 0;
    color: #ffffff;
    background: rgba(255, 255, 255, 0.1);
    border-color: rgba(255, 255, 255, 0.16);
  }
  .tl-play-btn:disabled {
    opacity: 0.45;
    cursor: default;
  }
  .tl-right-list {
    min-width: 0;
    min-height: 0;
    max-width: 1020px;
    height: auto;
    max-height: 100%;
    align-self: center;
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  .tl-list-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .tl-label {
    margin: 0;
    font-size: 1.125rem;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #b9c2e6;
  }
  .tl-count {
    font-size: 1rem;
    color: #c4b5fd;
    font-weight: 700;
  }
  .tl-list {
    flex: 1;
    min-height: 0;
    min-width: 0;
    overflow-y: auto;
    overflow-x: hidden;
    padding: 8px 12px 28px;
    scroll-padding-top: 24px;
    scrollbar-width: thin;
  }
  .tl-queue {
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: 6px 12px;
    overflow: visible;
  }
  .tl-row {
    display: flex;
    align-items: center;
    gap: 18px;
    width: 100%;
    min-height: 88px;
    padding: 12px 20px;
    overflow: visible;
    border-radius: 16px;
    border: 2px solid rgba(255, 255, 255, 0.06);
    background: rgba(18, 25, 61, 0.72);
    text-align: left;
    color: var(--text);
    transition: background 160ms ease-out, transform 160ms ease-out, border-color 160ms ease-out;
  }
  .tl-idx {
    width: 44px;
    flex-shrink: 0;
    font-size: 1.35rem;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
    color: #a78bfa;
    text-align: right;
  }
  .tl-thumb {
    width: 64px;
    height: 64px;
    flex-shrink: 0;
    border-radius: 14px;
    overflow: hidden;
    display: grid;
    place-items: center;
    color: #ffffff;
    background: linear-gradient(135deg, #312e81, #0ea5e9);
  }
  .tl-thumb img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .tl-body {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .tl-body strong {
    font-size: 1.5rem;
    font-weight: 700;
    color: #f2f4ff;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .tl-body span {
    font-size: 1.125rem;
    color: #b9c2e6;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .tl-dur {
    flex-shrink: 0;
    font-size: 1.125rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    color: #fde047;
  }

  .tl-focus {
    outline: 3px solid #ffffff !important;
    outline-offset: 2px;
    box-shadow: 0 0 0 6px rgba(124, 58, 237, 0.5) !important;
    transform: scale(1.012);
  }
  .tl-row.tl-focus,
  .tl-switch.tl-focus {
    outline: none !important;
    box-shadow:
      inset 0 0 0 2px #ffffff,
      0 0 0 6px rgba(124, 58, 237, 0.5) !important;
    transform: scale(1);
  }
  .tl-row.tl-focus {
    border-color: rgba(167, 139, 250, 0.65);
    background: rgba(30, 41, 90, 0.85);
  }
  .tl-guest {
    flex: 1;
    min-height: 0;
    display: flex;
    align-items: center;
  }
  .tl-guest-grid {
    width: 100%;
    display: grid;
    grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
    gap: 48px;
    align-items: center;
    padding: 0 40px;
  }
  .tl-guest-copy {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 18px;
  }
  .tl-guest-label {
    font-size: 0.9rem;
    font-weight: 800;
    letter-spacing: 0.24em;
    text-transform: uppercase;
    color: #a78bfa;
  }
  .tl-guest-copy h3 {
    font-size: 2.6rem;
    font-weight: 800;
    color: var(--text);
  }
  .tl-guest-copy p {
    max-width: 34rem;
    font-size: 1.15rem;
    line-height: 1.5;
    color: #b9c2e6;
  }
  .tl-guest-actions {
    display: flex;
    gap: 16px;
    margin-top: 8px;
  }
  .tl-guest-btn {
    min-width: 230px;
    height: 58px;
    padding: 0 30px;
    border-radius: 999px;
    font-size: 1.1rem;
    font-weight: 800;
  }
  .tl-guest-btn.primary {
    background: #7c3aed;
    color: #ffffff;
  }
  .tl-guest-btn.secondary {
    background: rgba(255, 255, 255, 0.1);
    border: 1px solid rgba(255, 255, 255, 0.18);
    color: #e2e8f0;
  }
  .tl-guest-stack {
    display: flex;
    flex-direction: column;
    gap: 20px;
  }
  .tl-guest-card {
    display: flex;
    align-items: center;
    gap: 18px;
    padding: 22px 26px;
    border-radius: 20px;
    background: rgba(24, 33, 78, 0.85);
    border: 1px solid rgba(167, 139, 250, 0.25);
    color: #c4b5fd;
  }
  .tl-guest-card.g1 { transform: rotate(-2deg); }
  .tl-guest-card.g2 { transform: rotate(1.5deg) translateX(14px); }
  .tl-guest-card.g3 { transform: rotate(-1deg); }
  .tl-guest-card strong {
    display: block;
    font-size: 1.2rem;
    color: #f8fafc;
  }
  .tl-guest-card span {
    font-size: 0.95rem;
    color: #b9c2e6;
  }

  .tl-empty {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    gap: 12px;
    padding: 30px;
    border-radius: 22px;
    background: rgba(18, 25, 61, 0.65);
  }
  .tl-empty h4 {
    font-size: 1.45rem;
    font-weight: 800;
  }
  .tl-empty p {
    max-width: 560px;
    color: #b9c2e6;
  }
  .tl-error {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 18px;
    border-radius: 12px;
    background: rgba(239, 68, 68, 0.18);
    color: #fecaca;
  }
  .tl-error button {
    padding: 8px 16px;
    border-radius: 10px;
    background: #dc2626;
    font-weight: 700;
  }
  .tl-skeleton {
    padding: 24px;
    color: #b9c2e6;
    font-size: 1rem;
  }
</style>
