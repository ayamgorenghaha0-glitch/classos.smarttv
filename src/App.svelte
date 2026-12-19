<script lang="ts">
  import { onMount, tick } from 'svelte';
  import ContentRow from './lib/components/ContentRow.svelte';
  import HeroBillboard from './lib/components/HeroBillboard.svelte';
  import InteractiveStage from './lib/components/InteractiveStage.svelte';
  import LoginView, { type LoginStatus } from './lib/components/LoginView.svelte';
  import PlayerOverlay from './lib/components/PlayerOverlay.svelte';
  import QuizStage from './lib/components/QuizStage.svelte';
  import SettingsStage from './lib/components/SettingsStage.svelte';
  import SidebarRail from './lib/components/SidebarRail.svelte';
  import TopBar from './lib/components/TopBar.svelte';
  import { mediaToTrack, menuItems } from './lib/data/mockContent';
  import { contentCatalog, initContentFromApi } from './lib/stores/contentStore.svelte';
  import { playlistQueue } from './lib/data/playlistTracks';
  import { songCues } from './lib/data/songSources';
  import { resolveKey } from './lib/nav/keys';
  import { nav } from './lib/nav/nav.svelte';
  import { focusManager } from './lib/navigation/focusManager.svelte';
  import { settings } from './lib/settings.svelte';
  import { player } from './lib/stores/player.svelte';
  import { resolveSavedImage, savedPlaylist, toSavedItem } from './lib/stores/playlist.svelte';
  import type { ContentRowData, MediaItem, MenuId, OverlayKind, SimPreset } from './lib/types';

  const STAGE_W = 1920;
  const STAGE_H = 1080;


  const params = new URLSearchParams(window.location.search);
  let loginStatus = $state<LoginStatus>('waiting');
  let isAuthenticated = $state(Boolean(localStorage.getItem('classos_token')));
  if (params.get('view') === 'login') isAuthenticated = false;
  if (params.get('view') === 'home') isAuthenticated = true;
  const isGuest = $derived(!isAuthenticated);
  let loginModalOpen = $state(params.get('view') === 'login');
  let pendingAction = $state<{ type: 'ADD_TO_PLAYLIST'; itemId: string } | null>(null);
  let previousDomFocus: HTMLElement | null = null;
  let previousNavFocus = nav.snapshot();

  let scale = $state(1);
  let toast = $state('');
  let toastTimer: ReturnType<typeof setTimeout> | undefined;
  let rowsViewportEl = $state<HTMLDivElement | null>(null);
  let rowsTrackEl = $state<HTMLDivElement | null>(null);
  let contentTrackHeight = $state(0);
  let visibleAreaHeight = $state(0);
  /** offsetTop/tinggi tiap section baris di dalam rows-track (untuk scroll transform). */
  let rowMetrics = $state<{ top: number; height: number }[]>([]);

  let activeQuizItem = $state<MediaItem | null>(null);

  let overlayMode = $state<OverlayKind | null>(null);
  let overlayItem = $state<MediaItem | null>(null);
  let overlaySimPreset = $state<SimPreset | null>(null);

  let topBarRef = $state<TopBar | undefined>(undefined);
  let heroBillboardRef = $state<HeroBillboard | undefined>(undefined);
  let interactiveStageRef = $state<InteractiveStage | undefined>(undefined);
  let settingsStageRef = $state<SettingsStage | undefined>(undefined);
  let quizStageRef = $state<QuizStage | undefined>(undefined);
  let playerOverlayRef = $state<PlayerOverlay | undefined>(undefined);

  /** Query kolom pencarian di sidebar; kosong = tampilan menu normal. */
  let searchQuery = $state('');

  /**
   * Slot sidebar: [0]=input Search, [1..n]=menuItems, lalu slot mini-player.
   * 6 menu utama + 1 slot search + 3 slot kondisional mini-player (W6):
   * [judul/equalizer → NowPlaying], [Pause/Play], [X stop & clear].
   */
  const sidebarCount = $derived(1 + menuItems.length + (player.info !== null ? 3 : 0));
  const npSlot = $derived(
    focusManager.zone === 'sidebar' ? focusManager.sidebarIndex - (menuItems.length + 1) : -1
  );
  const nowPlayingFocused = $derived(npSlot === 0);
  const npToggleFocused = $derived(npSlot === 1);
  const npCloseFocused = $derived(npSlot === 2);

  const profileLabel = $derived(settings.profile === 'family' ? 'Keluarga' : 'Bagus');

  const allCatalogItems = $derived(Object.values(contentCatalog).flatMap((r) => r.flatMap((row) => row.items)));

  // Korpus pencarian: seluruh katalog (dummy + API) + item tersimpan, dedup by id.
  const searchPool = $derived.by<MediaItem[]>(() => {
    const map = new Map<string, MediaItem>();
    for (const item of [...allCatalogItems, ...savedMediaItems]) {
      if (!map.has(item.id)) map.set(item.id, item);
    }
    return [...map.values()];
  });

  /** Mode pencarian inline: query tidak kosong → area konten menampilkan hasil filter. */
  const searchActive = $derived(searchQuery.trim().length > 0);
  /** Fokus D-Pad sedang di kotak input Search (slot sidebar paling atas). */
  const searchInputFocused = $derived(
    focusManager.zone === 'sidebar' && focusManager.sidebarIndex === 0
  );

  const searchResults = $derived.by<MediaItem[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const terms = q.split(/\s+/).filter(Boolean);
    return searchPool
      .filter((item) => {
        const hay = [
          item.title,
          item.synopsis,
          item.description,
          item.summary,
          item.category,
          item.meta,
          item.badge,
          item.level,
          item.moral
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return terms.every((t) => hay.includes(t));
      })
      .slice(0, 60);
  });

  const activeMenuLabel = $derived(
    searchActive
      ? 'Pencarian'
      : (menuItems.find((m) => m.id === focusManager.activeMenu)?.label ?? 'Beranda')
  );
  const savedMediaItems = $derived<MediaItem[]>(
    savedPlaylist.items.map((s) => {
      const img = resolveSavedImage(s, allCatalogItems);
      return ({
      id: s.id,
      title: s.title,
      synopsis: `Tersimpan di Playlist Saya · Kategori ${s.category}.`,
      category: s.category,
      duration: s.duration ?? '02:30',
      durationSec: s.durationSec,
      badge: 'TERSIMPAN',
      kind: s.track.kind === 'song' ? 'song' : 'news',
      lyrics: s.lyrics,
      thumbnail: img || undefined,
      imageUrl: img || undefined,
      theme: {
        gradient: s.gradient ?? 'linear-gradient(135deg, #18214e, #7c3aed)',
        accent: '#c084fc',
        secondary: '#60a5fa',
        pattern: 'notes',
        icon: s.icon ?? 'playlist'
      }
      });
    })
  );

  /** Pecah tiap baris katalog menjadi chunk `cols` item agar 1 ContentRow = 1
   *  baris visual (grid full 5 kolom). Wajib untuk SEMUA menu non-Beranda —
   *  tanpa ini item >5 ter-wrap diam-diam dan indeks D-Pad tidak sinkron. */
  function chunkCatalogRows(base: ContentRowData[], cols = 5): ContentRowData[] {
    const out: ContentRowData[] = [];
    for (const r of base) {
      for (let i = 0; i < r.items.length; i += cols) {
        out.push({
          id: `${r.id}#${i / cols}`,
          title: i === 0 ? r.title : '',
          subtitle: i === 0 ? r.subtitle : undefined,
          items: r.items.slice(i, i + cols)
        });
      }
      if (r.items.length === 0) out.push({ ...r, items: [] });
    }
    return out;
  }

  const rows = $derived.by<ContentRowData[]>(() => {
    const menu = focusManager.activeMenu;
    if (menu === 'settings') return [];
    // Pencarian inline: query aktif → konten utama diganti grid hasil filter.
    // Chunk mengikuti jumlah kolom grid ContentRow (Beranda 6, menu lain 5).
    if (searchActive) {
      const cols = menu === 'home' ? 6 : 5;
      const out: ContentRowData[] = [];
      for (let i = 0; i < searchResults.length; i += cols) {
        out.push({
          id: `search-${Math.floor(i / cols)}`,
          title: i === 0 ? 'Hasil Pencarian' : '',
          subtitle:
            i === 0 ? `"${searchQuery.trim()}" · ${searchResults.length} konten` : undefined,
          items: searchResults.slice(i, i + cols)
        });
      }
      return out;
    }
    if (menu === 'playlist') {
      const base = contentCatalog.playlist.filter((r) => r.title !== 'Koleksi Playlist Keluarga');
      const list: ContentRowData[] = savedMediaItems.length > 0
        ? [
            {
              id: 'playlist-saved',
              title: 'Tersimpan di Playlist Saya',
              subtitle: `${savedMediaItems.length} audio siap diputar`,
              items: savedMediaItems
            },
            ...base
          ]
        : base;
      return chunkCatalogRows(list);
    }
    const base = menu === 'character'
      ? contentCatalog[menu].filter((r) => r.title !== 'Karakter & Habit dari ClassOS')
      : contentCatalog[menu];
    // Semua menu non-Beranda: chunk 5 kolom per baris visual.
    if (menu !== 'home') return chunkCatalogRows(base);
    if (menu === 'home') {
      // Baris bawah "Eksplorasi Simulasi & Karakter" dihapus dari Beranda.
      const withoutExplore = base.filter(
        (r) => r.id !== 'home-explore' && r.title !== 'Eksplorasi Simulasi & Karakter'
      );
      // "Lanjutkan Belajar" dinamis dari riwayat putar persisten (terbaru di kiri);
      // kosong => baris disembunyikan. rowCounts di bawah mengikuti `rows` apa adanya.
      const catalogById = new Map(allCatalogItems.map((m) => [m.id, m]));
      const continueItems: MediaItem[] = player.recentTracks.map((entry) => {
        const known = catalogById.get(entry.track.id);
        if (known) return { ...known, progress: entry.progress || known.progress };
        const t = entry.track;
        const img = t.thumbnail || t.coverUrl || t.image || t.artwork || t.imageUrl;
        const durSec = t.duration || 0;
        const mm = String(Math.floor(durSec / 60)).padStart(2, '0');
        const ss = String(Math.floor(durSec % 60)).padStart(2, '0');
        return {
          id: t.id,
          title: t.title,
          synopsis: t.description ?? t.subtitle ?? '',
          category: t.category ?? '',
          duration: durSec ? `${mm}:${ss}` : '00:00',
          durationSec: durSec,
          kind: t.kind === 'song' ? 'song' : 'news',
          badge: 'TERAKHIR DIPUTAR',
          progress: entry.progress,
          lyrics: t.lyrics,
          podcastText: t.podcastText,
          description: t.description,
          src: t.src,
          thumbnail: img,
          imageUrl: img,
          theme: {
            gradient: t.gradient ?? 'linear-gradient(135deg, #18214e, #7c3aed)',
            accent: '#c084fc',
            secondary: '#60a5fa',
            pattern: 'notes' as const,
            icon: t.icon ?? 'music'
          }
        } satisfies MediaItem;
      });
      const rest = withoutExplore.filter(
        (r) => r.id !== 'home-continue' && r.title !== 'Lanjutkan Belajar & Audio Keluarga'
      );
      if (continueItems.length === 0) return rest;
      return [
        {
          id: 'home-continue',
          title: 'Lanjutkan Belajar & Audio Keluarga',
          subtitle: 'Terakhir diputar olehmu — urut terbaru di kiri',
          items: continueItems
        },
        ...rest
      ];
    }
    return base;
  });

  // Jika baris "Lanjutkan" hilang (riwayat kosong) fokus tidak boleh menggantung di bawah.
  $effect(() => {
    if (focusManager.activeMenu === 'home' && focusManager.rowIndex >= rows.length) {
      focusManager.rowIndex = Math.max(0, rows.length - 1);
      focusManager.colIndex = 0;
    }
  });

  const focusedCard = $derived.by<MediaItem | null>(() => {
    if (rows.length === 0) return null;
    const r = rows[focusManager.rowIndex] ?? rows[0];
    return r?.items[focusManager.colIndex] ?? r?.items[0] ?? null;
  });

  const heroItems = $derived.by<MediaItem[]>(() => {
    if (searchActive) return [];
    if (focusManager.activeMenu === 'home') return rows[0]?.items ?? [];
    return focusedCard ? [focusedCard] : [];
  });

  const isInteractiveMenu = $derived(focusManager.activeMenu === 'character');

  const rawRowOffsetY = $derived.by(() => {
    if (focusManager.activeMenu === 'settings' || activeQuizItem !== null) return 0;
    if (focusManager.zone === 'hero' || focusManager.zone === 'topbar') return 0;
    // Ukur posisi aktual baris yang difokuskan agar scroll transform selalu
    // menampilkan baris utuh (setara scrollIntoView block:'nearest' + scroll-margin).
    if (focusManager.zone !== 'rows') return 0;
    const m = rowMetrics[focusManager.rowIndex];
    if (!m) return 0;
    const TOP_PAD = 10;
    const BOT_PAD = 28;
    let target = m.top - TOP_PAD;
    // Bila baris lebih tinggi dari sisa ruang, mundurkan agar bagian bawahnya terlihat.
    if (m.top + m.height > target + visibleAreaHeight - BOT_PAD) {
      target = m.top + m.height - visibleAreaHeight + BOT_PAD;
    }
    return Math.max(0, target);
  });

  const maxScrollY = $derived(Math.max(0, contentTrackHeight - visibleAreaHeight));
  const clampedOffsetY = $derived(Math.min(rawRowOffsetY, maxScrollY));

  $effect(() => {
    const menu = focusManager.activeMenu;
    const topbarCount = isGuest || player.info === null ? 3 : 2;
    // sidebarMenuCount = indeks mulai slot mini-player (setelah input Search + menu).
    const sidebarMenuCount = menuItems.length + 1;
    if (menu === 'settings') {
      focusManager.setConfig({
        topbarCount,
        heroRows: [],
        // Pengaturan: 7 baris kolom kiri (tiap baris = 1 target fokus;
        // navigasi 2 kolom ditangani moveSettings di focusManager).
        rowCounts: [1, 1, 1, 1, 1, 1, 1],
        playerBarCount: 9,
        sidebarMenuCount,
        // Pengaturan tidak punya pill "+ Playlist": ArrowDown langsung ke baris berikut.
        rowSubEnabled: false
      });
      return;
    }
    const rowCounts =
      menu === 'home'
        ? rows.map((r) => Math.min(6, r.items.length))
        : rows.map((r) => r.items.length);
    const heroRows = searchActive
      ? []
      : menu === 'character'
        ? [2, 2, 2, 2, 10]
        : menu === 'home'
          ? // HeroBillboard hanya merender panah prev/next bila items.length > 1 —
            // dengan 1 item bar hero hanya punya 3 tombol fokus (0..2).
            (rows[0]?.items.length ?? 0) > 1
            ? [5]
            : [3]
          : [3];
    focusManager.setConfig({
      topbarCount,
      heroRows,
      rowCounts,
      playerBarCount: 9,
      sidebarMenuCount,
      rowSubEnabled: true
    });
  });

  $effect(() => {
    // Beranda tidak pernah bergeser horizontal: paksa scrollLeft=0 di semua zona fokus.
    void focusManager.zone;
    void focusManager.activeMenu;
    void focusManager.rowIndex;
    void focusManager.colIndex;
    if (rowsViewportEl) rowsViewportEl.scrollLeft = 0;
    if (rowsTrackEl) rowsTrackEl.scrollLeft = 0;
  });

  $effect(() => {
    // Slot "Sedang Diputar" hilang saat tidak ada track: kembalikan fokus ke menu
    // sidebar terakhir yang valid (index menuItems.length = item menu paling bawah;
    // index 0 = input Search, index > menuItems.length = slot mini-player).
    if (player.info === null && focusManager.sidebarIndex > menuItems.length) {
      focusManager.sidebarIndex = menuItems.length;
    }
    if (player.barDismissed && focusManager.zone === 'player-bar') {
      focusManager.move('up', sidebarCount);
    }
  });

  /** Anak pertama rows-track = hero/stage (InteractiveStage/HeroBillboard), bukan section baris. */
  const hasHeroChild = $derived(
    (!searchActive && focusManager.activeMenu === 'character') || heroItems.length > 0
  );

  /** Ukur offsetTop/tinggi tiap section baris untuk scroll transform (nearest + margin). */
  function collectRowMetrics(): void {
    const track = rowsTrackEl;
    if (!track) return;
    const trackTop = track.getBoundingClientRect().top;
    const kids = Array.from(track.children) as HTMLElement[];
    rowMetrics = kids
      .slice(hasHeroChild ? 1 : 0)
      .map((el) => {
        const r = el.getBoundingClientRect();
        return { top: r.top - trackTop, height: r.height };
      });
  }

  $effect(() => {
    // Posisi baris berubah saat menu/konten/search berganti → ukur ulang.
    void rows;
    void focusManager.activeMenu;
    void searchActive;
    void hasHeroChild;
    requestAnimationFrame(collectRowMetrics);
  });

  $effect(() => {
    const viewport = rowsViewportEl;
    const track = rowsTrackEl;
    if (!viewport || !track) return;

    const measure = () => {
      const style = window.getComputedStyle(viewport);
      const verticalPadding =
        Number.parseFloat(style.paddingTop) + Number.parseFloat(style.paddingBottom);
      contentTrackHeight = track.offsetHeight;
      visibleAreaHeight = Math.max(0, viewport.clientHeight - verticalPadding);
      collectRowMetrics();
    };

    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    observer.observe(track);
    measure();

    return () => observer.disconnect();
  });

  function fit(): void {
    const vw = window.innerWidth || STAGE_W;
    const vh = window.innerHeight || STAGE_H;
    scale = Math.min(vw / STAGE_W, vh / STAGE_H);
  }

  function handleLoginSuccess(token?: string): void {
    localStorage.setItem('classos_token', token ?? 'qr-session');
    window.history.replaceState({}, '', window.location.pathname);
    isAuthenticated = true;
    const action = pendingAction;
    closeLoginModal();
    if (!action) {
      notify('Berhasil masuk ke ClassOS');
      return;
    }
    const item = allCatalogItems.find((candidate) => candidate.id === action.itemId);
    if (savedPlaylist.has(action.itemId)) {
      notify(`${item?.title ?? 'Konten'} sudah ada di Playlist`);
    } else if (!item) {
      notify('Konten tidak ditemukan untuk ditambahkan ke Playlist');
    } else {
      togglePlaylistSave(item);
    }
  }

  function openLoginModal(): void {
    if (loginModalOpen) return;
    previousDomFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    previousNavFocus = nav.snapshot();
    loginStatus = 'waiting';
    loginModalOpen = true;
    nav.lock('modal');
    void tick().then(() => nav.focus('modal'));
  }

  function closeLoginModal(): void {
    if (!loginModalOpen) return;
    loginModalOpen = false;
    pendingAction = null;
    loginStatus = 'waiting';
    nav.unlock();
    const domFocus = previousDomFocus;
    const navFocus = previousNavFocus;
    previousDomFocus = null;
    previousNavFocus = null;
    if (navFocus?.el.isConnected) nav.restore(navFocus);
    void tick().then(() => {
      if (domFocus?.isConnected) domFocus.focus({ preventScroll: true });
    });
  }

  function notify(message: string): void {
    toast = message;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toast = ''), 2200);
  }

  function selectMenu(id: MenuId, index: number): void {
    activeQuizItem = null;
    // Pindah menu lain → keluar mode pencarian, area konten kembali normal.
    searchQuery = '';
    const preferHero = id === 'character';
    // `index` = indeks array menuItems; sidebarIndex = index + 1 (slot 0 = input Search).
    focusManager.selectMenu(id, index + 1, preferHero);
  }

  /** Pindahkan fokus D-Pad ke kotak input Search di puncak sidebar. */
  function focusSearchInput(): void {
    focusManager.enterSidebar(sidebarCount);
    focusManager.sidebarIndex = 0;
  }

  function togglePlaylistSave(item: MediaItem): void {
    if (isGuest) {
      pendingAction = { type: 'ADD_TO_PLAYLIST', itemId: item.id };
      openLoginModal();
      return;
    }
    const saved = savedPlaylist.toggle(
      toSavedItem({
        id: item.id,
        title: item.title,
        category: item.category,
        durationSec: item.durationSec,
        duration: item.duration,
        icon: item.theme.icon,
        gradient: item.theme.gradient,
        thumbnail: item.thumbnail || item.imageUrl,
        imageUrl: item.thumbnail || item.imageUrl,
        description: item.synopsis
      })
    );
    notify(saved ? `Ditambahkan ke Playlist: ${item.title}` : `Dihapus dari Playlist: ${item.title}`);
  }

  function openDetailOverlay(item: MediaItem): void {
    overlayItem = item;
    overlaySimPreset = null;
    overlayMode = 'detail';
    focusManager.openOverlay([3], 0, 0);
  }

  /** Asal modal Belajar dibuka dari pemutar penuh → × Tutup/Back kembali ke pemutar. */
  let belajarFromPlayer = $state(false);

  /** Mode Belajar artikel StikerNews (W6): tab Question/Quiz/Slide/Projek di PlayerOverlay.
   *  Grid: baris 0 = × Tutup, baris 1 = kontrol tab aktif, baris terakhir = tab bawah. */
  function openBelajarOverlay(item: MediaItem, fromPlayer = false): void {
    belajarFromPlayer = fromPlayer;
    overlayItem = item;
    overlaySimPreset = null;
    overlayMode = 'belajar';
    focusManager.openOverlay([1, 3, 4], 0, 0);
  }

  function openSimOverlay(preset: SimPreset | null, item: MediaItem | null): void {
    overlaySimPreset = preset;
    overlayItem = item;
    overlayMode = 'sim';
    focusManager.openOverlay([4], 0, 1);
  }

  function openPlayerFullscreenOverlay(): void {
    if (!player.info) return;
    overlayMode = 'player';
    overlayItem = null;
    overlaySimPreset = null;
    focusManager.openOverlay([1, 2, 5], 2, 2);
  }

  function launchMediaItem(item: MediaItem, rowItems?: MediaItem[]): void {
    if (item.locked) {
      notify(`"${item.title}" terkunci — masuk akun keluarga untuk membuka`);
      return;
    }

    if (item.kind === 'sim') {
      openSimOverlay(null, item);
      return;
    }

    if (item.kind === 'learn') {
      activeQuizItem = item;
      focusManager.enterQuiz([3, 1, 2, 2], 0, 0);
      return;
    }

    if (item.kind === 'playlist' && item.playlistSource) {
      const tracks = playlistQueue({
        id: item.id,
        title: item.title,
        source: item.playlistSource,
        meta: item.meta ?? '',
        duration: item.duration,
        locked: !!item.locked,
        icon: item.theme.icon,
        gradient: item.theme.gradient
      });
      if (tracks.length > 0) {
        player.load(tracks[0], true, tracks);
        player.closeExpanded();
        openPlayerFullscreenOverlay();
        return;
      }
    }

    const sourceList = rowItems?.filter((m) => !m.locked && m.kind !== 'sim' && m.kind !== 'learn');
    const { track, queue } = mediaToTrack(item, sourceList);
    // mediaToTrack tidak membawa gambar; suntikkan cover asli (player.load menormalisasi alias).
    const withImg = (t: typeof track, src?: string) => { const im = src || item.thumbnail || item.imageUrl; return im ? { ...t, thumbnail: im, coverUrl: im, image: im, artwork: im, imageUrl: im } : t; };
    const qImg = new Map(Object.values(contentCatalog).flatMap((rs) => rs.flatMap((r) => r.items)).map((m) => [m.id, m.thumbnail || m.imageUrl]));
    track.imageUrl = item.thumbnail || item.imageUrl; track.thumbnail = track.imageUrl;
    player.load(withImg(track), true, queue.map((t) => withImg(t, qImg.get(t.id))));
    player.closeExpanded();
    openPlayerFullscreenOverlay();
  }

  function closeQuizStage(): void {
    activeQuizItem = null;
    focusManager.exitQuizToRows();
  }

  function openExitOverlay(): void {
    overlayMode = 'exit';
    overlayItem = null;
    overlaySimPreset = null;
    focusManager.openOverlay([2], 0, 0);
  }

  function closeOverlay(): void {
    // × Tutup/Back pada Belajar yang dibuka dari pemutar → kembali ke modal pemutar penuh.
    if (overlayMode === 'belajar' && belajarFromPlayer && player.info) {
      belajarFromPlayer = false;
      openPlayerFullscreenOverlay();
      return;
    }
    belajarFromPlayer = false;
    if (overlayMode === 'player') {
      player.closeExpanded();
    }
    overlayMode = null;
    overlayItem = null;
    overlaySimPreset = null;
    focusManager.closeOverlay();
  }

  function confirmExit(): void {
    window.Hisense_Exit?.();
    closeOverlay();
    notify('Keluar dari ClassOS™ Family');
  }

  function handleHeroPrimary(item: MediaItem): void {
    const sourceRow = rows.find((row) => row.items.some((candidate) => candidate.id === item.id));
    launchMediaItem(item, sourceRow?.items);
  }

  function handleEnter(): void {
    switch (focusManager.zone) {
      case 'overlay':
        playerOverlayRef?.activateCurrent();
        break;
      case 'sidebar': {
        if (npSlot === 0) {
          openPlayerFullscreenOverlay();
          break;
        }
        if (npSlot === 1) {
          player.togglePlay();
          break;
        }
        if (npSlot === 2) {
          player.stopAndClear();
          break;
        }
        if (focusManager.sidebarIndex === 0) {
          // Enter pada input Search: lanjutkan ke kartu hasil pertama bila ada.
          if (searchResults.length > 0) focusManager.focusRowCard(0, 0);
          break;
        }
        const item = menuItems[focusManager.sidebarIndex - 1];
        if (item) selectMenu(item.id, focusManager.sidebarIndex - 1);
        break;
      }
      case 'topbar':
        topBarRef?.activateCurrent();
        break;
      case 'hero':
        if (isInteractiveMenu) {
          interactiveStageRef?.activateCurrent();
        } else heroBillboardRef?.activateCurrent();
        break;
      case 'rows':
        if (focusManager.activeMenu === 'settings') {
          settingsStageRef?.activateCurrent();
        } else if (focusManager.rowSub) {
          // Enter pada pill "+ Playlist" -> toggle simpan/hapus.
          if (focusedCard) togglePlaylistSave(focusedCard);
        } else {
          const currentRow = rows[focusManager.rowIndex]?.items ?? [];
          const item = currentRow[focusManager.colIndex];
          if (item) launchMediaItem(item, currentRow);
        }
        break;
      case 'quiz':
        quizStageRef?.activateCurrent();
        break;
      case 'player-bar':
        // Zona lama bar bawah (kini dihapus): Enter membuka NowPlaying layar penuh.
        openPlayerFullscreenOverlay();
        break;
    }
  }

  function handleBack(): void {
    if (overlayMode !== null) {
      closeOverlay();
      return;
    }
    if (focusManager.zone === 'sidebar') {
      focusManager.exitSidebarToContent();
      return;
    }
    if (activeQuizItem !== null) {
      closeQuizStage();
      return;
    }
    if (focusManager.zone === 'player-bar') {
      focusManager.move('up', sidebarCount);
      return;
    }
    if (focusManager.zone === 'rows' && focusManager.rowSub) {
      focusManager.rowSub = false;
      return;
    }
    if (focusManager.activeMenu !== 'home') {
      selectMenu('home', 0);
      return;
    }
    if (focusManager.zone === 'rows' && focusManager.rowIndex > 0) {
      focusManager.focusRowCard(0, 0);
      return;
    }
    openExitOverlay();
  }

  function onKeyDown(e: KeyboardEvent): void {
    if (loginModalOpen) {
      const action = resolveKey(e);
      if (!action) return;
      e.preventDefault();
      if (action === 'back') {
        closeLoginModal();
      } else if (action === 'left' || action === 'right' || action === 'up' || action === 'down') {
        nav.move(action);
      } else if (action === 'enter') {
        nav.select();
      }
      return;
    }
    // Remote media keys (VIDAA MediaPlayPause/MediaTrackNext/MediaTrackPrevious)
    // ditangani global di atas handler D-Pad agar tetap bekerja di semua zona.
    if (
      e.key === 'MediaPlayPause' ||
      e.key === 'MediaPlay' ||
      e.key === 'MediaPause' ||
      e.keyCode === 415 ||
      e.keyCode === 19
    ) {
      e.preventDefault();
      player.toggle();
      return;
    }
    if (e.key === 'MediaTrackNext' || e.keyCode === 425 || e.keyCode === 10252) {
      e.preventDefault();
      player.next();
      return;
    }
    if (e.key === 'MediaTrackPrevious' || e.keyCode === 424 || e.keyCode === 10253) {
      e.preventDefault();
      player.prev();
      return;
    }

    // Tombol Favorite remote (bukan huruf keyboard) tetap bisa toggle playlist.
    // Pintasan huruf 'P' dihapus: kontrol TV murni D-Pad.
    if (
      overlayMode === null &&
      activeQuizItem === null &&
      focusManager.zone === 'rows' &&
      e.key === 'Favorite'
    ) {
      if (focusedCard) {
        e.preventDefault();
        togglePlaylistSave(focusedCard);
        return;
      }
    }

    // Input Search sidebar fokus: karakter & Backspace mengedit query;
    // panah/Enter/Esc tetap jatuh ke resolver D-Pad di bawah.
    if (searchInputFocused) {
      if ((e.key === 'Backspace' || e.key === 'Delete') && searchQuery.length > 0) {
        e.preventDefault();
        searchQuery = searchQuery.slice(0, -1);
        return;
      }
      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        if (searchQuery.length < 80) searchQuery += e.key;
        return;
      }
    }

    if (
      e.key === 'ArrowUp' ||
      e.key === 'ArrowDown' ||
      e.key === 'ArrowLeft' ||
      e.key === 'ArrowRight' ||
      e.key === 'Enter' ||
      e.key === 'Backspace' ||
      e.key === 'Escape'
    ) {
      e.preventDefault();
    }

    const action = resolveKey(e);
    if (!action) return;
    e.preventDefault();

    // Stage Slide (mode Belajar) memakai ← → untuk ganti slide.
    if (
      (action === 'left' || action === 'right') &&
      overlayMode === 'belajar' &&
      playerOverlayRef?.handleSlideHorizontal(action)
    )
      return;

    switch (action) {
      case 'left':
      case 'up':
      case 'down':
        focusManager.move(action, sidebarCount);
        break;
      case 'right':
        // Dari input Search: ArrowRight langsung ke kartu hasil pertama
        // (bila ada hasil); selain itu perilaku sidebar normal.
        if (
          focusManager.zone === 'sidebar' &&
          focusManager.sidebarIndex === 0 &&
          searchResults.length > 0
        ) {
          focusManager.focusRowCard(0, 0);
        } else {
          focusManager.move('right', sidebarCount);
        }
        break;
      case 'enter':
        handleEnter();
        break;
      case 'back':
        handleBack();
        break;
      case 'home':
        if (overlayMode !== null) closeOverlay();
        selectMenu('home', 0);
        break;
    }
  }

  onMount(() => {
    fit();
    window.addEventListener('resize', fit);
    if (loginModalOpen) {
      nav.lock('modal');
      void tick().then(() => nav.focus('modal'));
    }

    // Token kosong / offline / API gagal → store tetap memakai dummy lokal.
    if ((import.meta.env.VITE_SITE_TOKEN ?? '').trim()) {
      void initContentFromApi();
    }

    if (!player.info) {
      player.load(
        {
          id: 'sod1',
          kind: 'song',
          title: 'Jejak Digitalku',
          subtitle: 'Lagu Edukasi · Lirik Tersinkron',
          category: 'Lagu Edukasi',
          duration: 154,
          icon: 'music',
          gradient: 'linear-gradient(135deg, #2e1065 0%, #7c3aed 55%, #c084fc 100%)',
          lyrics: songCues.sod1
        },
        false
      );
      player.closeExpanded();
    }

    return () => {
      window.removeEventListener('resize', fit);
      clearTimeout(toastTimer);
    };
  });
</script>

<svelte:window onkeydown={onKeyDown} />

<div class="viewport">
  <div
    class="stage"
    style:width={`${STAGE_W}px`}
    style:height={`${STAGE_H}px`}
    style:transform={`translate3d(-50%, -50%, 0) scale(${scale})`}
  >
    <SidebarRail
      items={menuItems}
      activeMenu={focusManager.activeMenu}
      expanded={focusManager.sidebarExpanded}
      focusedIndex={focusManager.sidebarIndex - 1}
      query={searchQuery}
      searchFocused={searchInputFocused}
      onSearchFocus={focusSearchInput}
      onClearSearch={() => {
        searchQuery = '';
      }}
      profileName={profileLabel}
      currentTrack={player.info}
      currentTime={player.time}
      duration={player.duration}
      isPlaying={player.status === 'playing'}
      nowPlayingFocused={nowPlayingFocused}
      {npToggleFocused}
      {npCloseFocused}
      onSelectMenu={selectMenu}
      onOpenNowPlaying={openPlayerFullscreenOverlay}
      onTogglePlay={() => player.togglePlay()}
      onStop={() => player.stopAndClear()}
    />

    <main class="canvas">
      <TopBar
        bind:this={topBarRef}
        active={focusManager.zone === 'topbar'}
        focusedCol={focusManager.topbarCol}
        profileName={profileLabel}
        guestMode={isGuest}
        audioActive={player.info !== null}
        menuLabel={activeMenuLabel}
        onFocusCol={(col) => focusManager.focusTopbar(col)}
        onOpenLogin={openLoginModal}
        onOpenPlayer={openPlayerFullscreenOverlay}
        onOpenSettings={() => selectMenu('settings', menuItems.length - 1)}
        onRefresh={() => notify('Katalog audio diperbarui')}
      />

      <div class="stage-body">
        {#if focusManager.activeMenu === 'settings'}
          <SettingsStage
            bind:this={settingsStageRef}
            focusedSide={focusManager.settingsSide}
            focusedRow={focusManager.rowIndex}
            focusedItem={focusManager.settingsItem}
            active={focusManager.zone === 'rows'}
            onFocusCell={(side, r, i) => focusManager.focusSettingsCell(side, r, i)}
            onNotify={notify}
          />
        {:else if activeQuizItem}
          <QuizStage
            bind:this={quizStageRef}
            item={activeQuizItem}
            active={focusManager.zone === 'quiz'}
            quizRow={focusManager.quizRow}
            quizCol={focusManager.quizCol}
            onUpdateGrid={(qRows, r, c) => {
              focusManager.setQuizRows(qRows);
              if (r !== undefined && c !== undefined) focusManager.focusQuizCell(r, c);
            }}
            onFocusCell={(r, c) => focusManager.focusQuizCell(r, c)}
            onClose={closeQuizStage}
            onNotify={notify}
          />
        {:else}
          <div class="tv-layout">
            <div class="rows-viewport" bind:this={rowsViewportEl}>
              <div
                class="rows-track"
                bind:this={rowsTrackEl}
                style:transform={`translate3d(0, -${clampedOffsetY}px, 0)`}
              >
                {#if focusManager.activeMenu === 'character' && !searchActive}
                  <InteractiveStage
                    bind:this={interactiveStageRef}
                    mode="character"
                    compressed={focusManager.heroCompressed}
                    heroActive={focusManager.zone === 'hero'}
                    heroRow={focusManager.heroRow}
                    heroCol={focusManager.heroCol}
                    onLaunchSim={(preset) => openSimOverlay(preset, null)}
                    onFocusControl={(r, c) => focusManager.focusHero(r, c)}
                    onNotify={notify}
                  />
                {:else if heroItems.length > 0}
                  <HeroBillboard
                    bind:this={heroBillboardRef}
                    items={heroItems}
                    compressed={focusManager.heroCompressed}
                    heroActive={focusManager.zone === 'hero'}
                    heroCol={focusManager.heroCol}
                    focusZone={focusManager.zone}
                    overlayOpen={overlayMode !== null}
                    isSaved={(id) => savedPlaylist.has(id)}
                    onPlay={handleHeroPrimary}
                    onTogglePlaylist={togglePlaylistSave}
                    onDetail={openDetailOverlay}
                    onFocusButton={(col) => focusManager.focusHero(0, col)}
                  />
                {/if}

                {#each rows as row, rIdx (row.id)}
                  <ContentRow
                    maxItems={focusManager.activeMenu === 'home' ? 6 : undefined}
                    {row}
                    rowIdx={rIdx}
                    isRowActive={focusManager.zone === 'rows' && focusManager.rowIndex === rIdx}
                    focusedCol={focusManager.colIndex}
                    subFocused={focusManager.zone === 'rows' && focusManager.rowSub && focusManager.rowIndex === rIdx}
                    isSaved={(id) => savedPlaylist.has(id)}
                    onSelectCard={(item, rowItems) => launchMediaItem(item, rowItems)}
                    onTogglePlaylist={togglePlaylistSave}
                    onFocusCard={(r, c) => focusManager.focusRowCard(r, c)}
                  />
                {/each}

                {#if searchActive && searchResults.length === 0}
                  <div class="search-empty">
                    <span class="search-empty-icon" aria-hidden="true">
                      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>
                    </span>
                    <p class="search-empty-title">Konten tidak ditemukan</p>
                    <p class="search-empty-sub">Tidak ada hasil untuk "{searchQuery.trim()}". Coba kata kunci lain.</p>
                  </div>
                {/if}
              </div>
            </div>
          </div>
        {/if}
      </div>

    </main>

    {#if overlayMode !== null}
      <PlayerOverlay
        bind:this={playerOverlayRef}
        mode={overlayMode}
        item={overlayItem}
        simPreset={overlaySimPreset}
        overlayRow={focusManager.overlayRow}
        overlayCol={focusManager.overlayCol}
        isSaved={overlayItem ? savedPlaylist.has(overlayItem.id) : false}
        onUpdateLayout={(oRows, r, c) => {
          if (r !== undefined && c !== undefined) {
            focusManager.setOverlayRows(oRows, false);
            focusManager.focusOverlay(r, c);
          } else {
            focusManager.setOverlayRows(oRows, true);
          }
        }}
        onFocusCell={(r, c) => focusManager.focusOverlay(r, c)}
        onToggleSave={togglePlaylistSave}
        onOpenBelajar={openBelajarOverlay}
        onLaunchItem={(item) => {
          overlayMode = null;
          focusManager.closeOverlay();
          launchMediaItem(item);
        }}
        onClose={closeOverlay}
        onConfirmExit={confirmExit}
        onNotify={notify}
      />
    {/if}

    {#if toast}
      <div class="toast" role="status">{toast}</div>
    {/if}
  </div>
</div>

{#if loginModalOpen}
  <div class="login-modal">
    <LoginView bind:status={loginStatus} onSuccess={handleLoginSuccess} />
  </div>
{/if}

<style>
  .login-modal {
    position: fixed;
    inset: 0;
    z-index: 100;
  }

  .viewport {
    position: fixed;
    inset: 0;
    width: 100vw;
    height: 100vh;
    overflow: hidden;
    background: var(--bg-base);
  }

  .stage {
    position: absolute;
    left: 50%;
    top: 50%;
    overflow: hidden;
    background: radial-gradient(circle at 80% 10%, #101944 0%, var(--bg-base) 58%);
  }

  .canvas {
    position: absolute;
    inset: 0;
    padding: var(--safe-y) var(--safe-x);
    display: flex;
    flex-direction: column;
    gap: 14px;
    overflow: hidden;
    overflow-x: clip;
  }

  .stage-body {
    flex: 1;
    min-height: 0;
    overflow: hidden;
    overflow-x: clip;
  }

  .tv-layout {
    height: 100%;
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-height: 0;
    overflow-x: clip;
  }

  .rows-viewport {
    flex: 1;
    min-height: 0;
    overflow: hidden;
    overflow-x: clip;
    padding: 10px 18px 0 6px;
    margin: -10px -18px 0 -6px;
  }

  .rows-track {
    overflow-x: clip;
    display: flex;
    flex-direction: column;
    gap: 20px;
    transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1);
    will-change: transform;
  }

  .search-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 10px;
    padding: 90px 0 40px;
    text-align: center;
  }

  .search-empty-icon {
    display: grid;
    place-items: center;
    width: 96px;
    height: 96px;
    border-radius: 24px;
    color: var(--violet-light);
    background: rgba(124, 58, 237, 0.14);
    border: 1.5px solid rgba(168, 85, 247, 0.35);
    margin-bottom: 6px;
  }

  .search-empty-title {
    font-size: 1.875rem;
    font-weight: 800;
    color: var(--text);
  }

  .search-empty-sub {
    font-size: 1.125rem;
    font-weight: 600;
    color: var(--muted);
    max-width: 640px;
  }

  .toast {
    position: absolute;
    left: 50%;
    bottom: 36px;
    transform: translate3d(-50%, 0, 0);
    padding: 10px 26px;
    border-radius: 999px;
    font-size: 1.0625rem;
    font-weight: 700;
    color: #ffffff;
    background: rgba(124, 58, 237, 0.96);
    border: 2px solid rgba(255, 255, 255, 0.65);
    z-index: 80;
    box-shadow: 0 10px 28px rgba(6, 9, 26, 0.7);
  }
</style>
