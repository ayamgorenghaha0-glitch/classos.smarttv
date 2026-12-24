<script lang="ts">
  import { onMount, tick } from 'svelte';
  import ContentRow from './lib/components/ContentRow.svelte';
  import HeroBillboard from './lib/components/HeroBillboard.svelte';
  import Icon from './lib/components/Icon.svelte';
  import InteractiveStage from './lib/components/InteractiveStage.svelte';
  import LoginView, { type LoginStatus } from './lib/components/LoginView.svelte';
  import TeacherLoginModal from './lib/components/TeacherLoginModal.svelte';
  import TeacherLibraryView from './lib/components/TeacherLibraryView.svelte';
  import {
    clearTeacherSession,
    loadTeacherSession,
    type TeacherSession
  } from './lib/services/teacherLibrary';
  import PlayerOverlay from './lib/components/PlayerOverlay.svelte';
  import PremiumModal from './lib/components/PremiumModal.svelte';
  import QuizStage from './lib/components/QuizStage.svelte';
  import SettingsStage from './lib/components/SettingsStage.svelte';
  import SidebarRail from './lib/components/SidebarRail.svelte';
  import TopBar from './lib/components/TopBar.svelte';
  import { mediaToTrack, menuItems } from './lib/data/mockContent';
  import { contentCatalog, initContentFromApi } from './lib/stores/contentStore.svelte';
  import { playlistQueue } from './lib/data/playlistTracks';
  import { songCues } from './lib/data/songSources';
  import { resolveKey } from './lib/nav/keys';
  import { focusable } from './lib/nav/focusable';
  import { nav } from './lib/nav/nav.svelte';
  import { focusManager } from './lib/navigation/focusManager.svelte';
  import { settings } from './lib/settings.svelte';
  import { player, fmtTime } from './lib/stores/player.svelte';
  import { resolveSavedImage, savedPlaylist } from './lib/stores/playlist.svelte';
  import type { ContentRowData, MediaItem, MenuId, OverlayKind, SimPreset } from './lib/types';

  const STAGE_W = 1920;
  const STAGE_H = 1080;
  /** Setara scroll-padding-top: tinggi topbar-float (48px) + jarak napas,
   *  dipakai sebagai padding atas saat menghitung scroll baris terfokus. */
  const TOPBAR_CLEARANCE = 64;


  const params = new URLSearchParams(window.location.search);
  let loginStatus = $state<LoginStatus>('waiting');
  let isAuthenticated = $state(Boolean(localStorage.getItem('classos_token')));
  if (params.get('view') === 'login') isAuthenticated = false;
  if (params.get('view') === 'home') isAuthenticated = true;
  const isGuest = $derived(!isAuthenticated);
  let loginModalOpen = $state(params.get('view') === 'login');
  let teacherSession = $state<TeacherSession | null>(loadTeacherSession());
  /** Premium demo lokal: diset setelah aktivasi paket di modal QRIS (Step 4 OK). */
  let demoPremiumActive = $state(false);
  /** Tanggal kedaluwarsa paket premium dari Step 4 aktivasi (demo). */
  let premiumUntil = $state<Date | null>(null);
  /** Akses konten premium: sesi akun keluarga (non-guest) dengan teacher session aktif. */
  const hasPremiumAccess = $derived(
    !isGuest &&
      (Boolean(teacherSession?.teacherUserId) || demoPremiumActive)
  );
  /** Trek aktif berasal dari konten premium tapi user belum punya akses. */
  const premiumPlaybackBlocked = $derived(Boolean(player.info?.isPremium) && !hasPremiumAccess);
  /** Pesan konteks yang ditampilkan di TeacherLoginModal (mis. guard report/premium). */
  let loginNotice = $state('');
  /** Item premium yang ditunda: disimpan saat guest membuka login dari konten premium,
   *  diputar/dialihkan ke PremiumModal setelah login berhasil. */
  let pendingPremiumItem = $state<MediaItem | null>(null);
  /** Popup upgrade (QR) untuk user yang sudah login tapi belum premium. */
  let premiumModalOpen = $state(false);
  /** Step awal PremiumModal: 'gate' (popup premium guest) atau 'plans' (langganan/QRIS). */
  let premiumModalStep = $state<'gate' | 'plans'>('plans');
  /** Popover akun (Pengaturan / Keluar) dari pill profil topbar & footer sidebar. */
  let accountPopoverOpen = $state(false);
  let accountAnchor = $state<'top' | 'side'>('top');
  let accountPrevFocus: HTMLElement | null = null;
  let premiumReturnFocus = nav.snapshot();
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
  const footVisible = $derived(player.info === null);
  const footIndex = 1 + menuItems.length;
  const sidebarCount = $derived(
    1 + menuItems.length + (player.info !== null ? 3 : footVisible ? 1 : 0)
  );
  const npSlot = $derived(
    focusManager.zone === 'sidebar' && player.info !== null
      ? focusManager.sidebarIndex - (menuItems.length + 1)
      : -1
  );
  const nowPlayingFocused = $derived(npSlot === 0);
  const npToggleFocused = $derived(npSlot === 1);
  const npCloseFocused = $derived(npSlot === 2);

  const profileLabel = $derived(settings.profile === 'family' ? 'Keluarga' : 'Bagus');

  /** Tanggal kedaluwarsa premium untuk badge sidebar: state Step 4, atau field
   *  premiumUntil/endDate yang mungkin dibawa sesi guru dari API. */
  const premiumExpiry = $derived.by<Date | null>(() => {
    if (premiumUntil) return premiumUntil;
    const s = teacherSession as
      | (TeacherSession & {
          premiumUntil?: string | number | Date;
          endDate?: string | number | Date;
          premium_until?: string | number | Date;
        })
      | null;
    const raw = s?.premiumUntil ?? s?.endDate ?? s?.premium_until;
    if (!raw) return null;
    const d = new Date(raw);
    return Number.isNaN(d.getTime()) ? null : d;
  });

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
      // Category dari API bisa membawa id channel numerik ("StikerNews · 7") —
      // buang segmen angka murni agar metadata hero tidak berakhir menggantung.
      const category =
        s.category
          .split('·')
          .map((part) => part.trim())
          .filter((part) => part !== '' && !/^\d+$/.test(part))
          .join(' · ') || s.category;
      return ({
      id: s.id,
      title: s.title,
      synopsis: `Tersimpan di Playlist Saya · Kategori ${category}.`,
      category,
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

  /** Playlist Saya terisi: halaman khusus 2 kolom (cover + antrean), tanpa hero banner. */
  const playlistFilled = $derived(
    focusManager.activeMenu === 'playlist' && savedPlaylist.items.length > 0 && !searchActive
  );
  const playlistCover = $derived(savedMediaItems[0]?.thumbnail || savedMediaItems[0]?.imageUrl || '');
  const playlistTotalSec = $derived(
    savedPlaylist.items.reduce((sum, s) => sum + (s.durationSec || 0), 0)
  );
  const playlistTotalLabel = $derived.by(() => {
    const sec = playlistTotalSec;
    if (sec >= 3600) return `${Math.floor(sec / 3600)}j ${Math.floor((sec % 3600) / 60)}m`;
    return fmtTime(sec);
  });
  /** Baris ghost minimal agar antrean selalu terbaca sebagai daftar (target 3 baris). */
  const playlistPlaceholders = $derived(Math.max(0, 3 - savedPlaylist.items.length));
  let plQueueEl = $state<HTMLElement | null>(null);

  /** Putar seluruh antrean tersimpan; mode acak = shuffle Fisher-Yates. */
  function playSavedQueue(shuffle = false): void {
    const q = savedPlaylist.items.map((s) => s.track);
    if (q.length === 0) return;
    if (shuffle) {
      for (let i = q.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [q[i], q[j]] = [q[j], q[i]];
      }
    }
    player.load(q[0], true, q);
    player.closeExpanded();
    openPlayerFullscreenOverlay();
  }

  /** Baris ghost ke-N: ganjil -> Lagu Edukasi, genap -> Beranda. */
  function placeholderMenu(j: number): { id: 'songs' | 'home'; index: number } {
    return j % 2 === 1 ? { id: 'songs', index: 2 } : { id: 'home', index: 0 };
  }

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

  /** [DEMO-QA] Sisipkan 1 kartu premium dummy di awal daftar StikerNews.
   *  Shape dikloning dari item pertama yang ada (thumbnail/media URL valid
   *  dipakai ulang); guard premium di launchMediaItem tetap menahan playback
   *  untuk user guest/non-premium. */
  const DEMO_PREMIUM_ID = 'demo-premium-01';
  function withDemoPremiumItem(rows: ContentRowData[]): ContentRowData[] {
    const pool = rows.flatMap((r) => r.items);
    if (pool.length === 0 || pool.some((i) => i.id === DEMO_PREMIUM_ID)) return rows;
    const seed = pool[0];
    const demo: MediaItem = {
      ...seed,
      id: DEMO_PREMIUM_ID,
      title: '[DEMO] Rahasia Antariksa & Lubang Hitam',
      is_premium: true,
      isPremium: true,
      premium: true,
      locked: false,
      progress: 0
    };
    const out = rows.map((r) => ({ ...r, items: [...r.items] }));
    out.find((r) => r.items.length > 0)?.items.unshift(demo);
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
    // Menu StikerNews: +1 item premium dummy [DEMO] di posisi pertama.
    if (menu !== 'home') {
      return chunkCatalogRows(menu === 'news' ? withDemoPremiumItem(base) : base);
    }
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

  /** HeroBillboard tampil → topbar melayang di atas artwork & stage full-bleed. */
  const billboardVisible = $derived(
    activeQuizItem === null &&
      !searchActive &&
      !playlistFilled &&
      focusManager.activeMenu !== 'character' &&
      !(focusManager.activeMenu === 'playlist' && savedPlaylist.items.length === 0) &&
      heroItems.length > 0
  );

  const isInteractiveMenu = $derived(focusManager.activeMenu === 'character');

  /** Anak pertama rows-track = hero/stage (InteractiveStage/HeroBillboard), bukan section baris. */
  const hasHeroChild = $derived(
    (!searchActive && focusManager.activeMenu === 'character') || heroItems.length > 0
  );

  const rawRowOffsetY = $derived.by(() => {
    if (focusManager.activeMenu === 'settings' || activeQuizItem !== null) return 0;
    if (focusManager.zone === 'hero' || focusManager.zone === 'topbar') return 0;
    // Fokus di baris konten pertama tepat di bawah Hero: kunci scroll ke 0
    // agar Hero Billboard tetap terlihat penuh dan tidak menabrak topbar-float.
    if (focusManager.zone !== 'rows' || (hasHeroChild && focusManager.rowIndex === 0)) return 0;
    // Ukur posisi aktual baris yang difokuskan agar scroll transform selalu
    // menampilkan baris utuh (setara scrollIntoView block:'nearest' + scroll-margin).
    const m = rowMetrics[focusManager.rowIndex];
    if (!m) return 0;
    // TOP_PAD besar saat topbar melayang di atas konten (mode billboard):
    // setara scroll-padding-top agar baris fokus tidak menabrak topbar-float.
    const TOP_PAD = billboardVisible ? TOPBAR_CLEARANCE : 10;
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
    // Playlist Saya terisi: hero = 2 tombol (Putar Semua / Acak), rows =
    // satu target per baris antrean (+ baris ghost hingga total 3 baris).
    if (playlistFilled) {
      focusManager.setConfig({
        topbarCount,
        heroRows: [2],
        rowCounts: [
          ...savedMediaItems.map(() => 1),
          ...Array.from({ length: playlistPlaceholders }, () => 1)
        ],
        playerBarCount: 9,
        sidebarMenuCount,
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
            // dengan 1 item bar hero hanya punya 2 tombol fokus (0..1).
            (rows[0]?.items.length ?? 0) > 1
            ? [4]
            : [2]
          : menu === 'playlist' && savedPlaylist.items.length === 0
            ? [2]
            : [2];
    focusManager.setConfig({
      topbarCount,
      heroRows,
      rowCounts,
      playerBarCount: 9,
      sidebarMenuCount,
      // TV view-only: pill "+ Playlist" dihapus dari semua kartu — ArrowDown
      // dari kartu langsung turun ke baris berikutnya (tanpa sub-fokus).
      rowSubEnabled: false
    });
  });

  // Playlist Saya kosong: pindahkan fokus ke tombol utama kartu empty-state
  // segera setelah masuk / setelah item terakhir dihapus (baris lama unmount).
  $effect(() => {
    if (
      focusManager.activeMenu === 'playlist' &&
      savedPlaylist.items.length === 0 &&
      !searchActive &&
      focusManager.zone === 'rows'
    ) {
      focusManager.rowSub = false;
      focusManager.focusHero(0, 0);
    }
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
    if (player.info === null && focusManager.sidebarIndex > menuItems.length + 1) {
      focusManager.sidebarIndex = menuItems.length;
    }
    if (player.barDismissed && focusManager.zone === 'player-bar') {
      focusManager.move('up', sidebarCount);
    }
  });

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

  // Antrean Playlist Saya: jaga baris terfokus tetap terlihat saat D-Pad
  // menelusuri daftar (kontainer punya overflow internal, bukan rows-track).
  $effect(() => {
    if (!playlistFilled || !plQueueEl) return;
    const idx = focusManager.rowIndex;
    void idx;
    plQueueEl
      .querySelector<HTMLElement>(`[data-pl-row="${idx}"]`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
  });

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
    closeLoginModal();
    notify('Berhasil masuk ke ClassOS');
  }

  function handleTeacherLoginSuccess(session: TeacherSession): void {
    // Simpan pending SEBELUM handleLoginSuccess -> closeLoginModal membersihkannya.
    const pending = pendingPremiumItem;
    teacherSession = session;
    handleLoginSuccess(session.accessToken);
    if (!pending) return;
    // Flag is_premium/isPremium opsional (mis. akun demo); tanpa flag, sesi guru
    // yang berhasil = akses premium (selaras hasPremiumAccess).
    const flags = session as TeacherSession & { is_premium?: boolean; isPremium?: boolean };
    const flagged = flags.is_premium !== undefined || flags.isPremium !== undefined;
    const premium =
      demoPremiumActive ||
      (flagged
        ? Boolean(flags.is_premium || flags.isPremium)
        : Boolean(session.teacherUserId));
    if (premium) {
      launchMediaItem(pending);
    } else {
      // Pertahankan pendingPremiumItem (closeLoginModal sudah membersihkannya)
      // agar Step 4 aktivasi bisa memutar konten yang ditunda.
      pendingPremiumItem = pending;
      openPremiumModal('plans');
    }
  }

  /** Step 4 PremiumModal: tandai premium demo lokal, tutup modal, putar konten pending. */
  function handlePremiumActivated(_planLabel: string, _start: Date, end: Date): void {
    demoPremiumActive = true;
    premiumUntil = end;
    const pending = pendingPremiumItem;
    pendingPremiumItem = null;
    closePremiumModal();
    notify('Paket ClassOS Family aktif — selamat menikmati kontennya');
    if (pending) launchMediaItem(pending);
  }

  function playTeacherItems(items: MediaItem[], startIndex: number): void {
    const first = items[startIndex];
    if (!first) return;
    launchMediaItem(first, items);
  }

  function openLoginModal(reason?: 'report' | 'premium'): void {
    loginNotice =
      reason === 'premium'
        ? 'Konten premium — masuk atau upgrade akun di aplikasi ClassOS mobile untuk memutar.'
        : reason === 'report'
          ? 'Masuk akun keluarga terlebih dahulu untuk melaporkan konten.'
          : '';
    if (loginModalOpen) return;
    previousDomFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    previousNavFocus = nav.snapshot();
    loginStatus = 'waiting';
    loginModalOpen = true;
    nav.lock('modal');
    void tick().then(() => nav.focus('modal'));
  }

  /** Guard konten premium: guest -> gate popup (Step 1); user login non-premium -> plans (Step 3). */
  function requestPremiumAccess(item: MediaItem | null): void {
    if (isGuest) {
      pendingPremiumItem = item;
      openPremiumModal('gate');
    } else {
      pendingPremiumItem = item;
      openPremiumModal('plans');
    }
  }

  function openPremiumModal(step: 'gate' | 'plans' = 'plans'): void {
    if (premiumModalOpen) return;
    premiumModalStep = step;
    premiumReturnFocus = nav.snapshot();
    premiumModalOpen = true;
    nav.lock('modal');
    void tick().then(() => nav.focus('modal'));
  }

  function closePremiumModal(): void {
    if (!premiumModalOpen) return;
    premiumModalOpen = false;
    nav.unlock();
    const back = premiumReturnFocus;
    premiumReturnFocus = null;
    nav.restore(back);
  }

  /** Buka/tutup popover akun dari pill profil (topbar) atau footer sidebar. */
  function toggleAccountPopover(anchor: 'top' | 'side'): void {
    if (accountPopoverOpen) {
      if (accountAnchor === anchor) closeAccountPopover();
      else accountAnchor = anchor;
      return;
    }
    accountAnchor = anchor;
    accountPrevFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    accountPopoverOpen = true;
    nav.lock('modal');
    void tick().then(() => nav.focus('modal', 0));
  }

  function closeAccountPopover(): void {
    if (!accountPopoverOpen) return;
    accountPopoverOpen = false;
    nav.unlock();
    const el = accountPrevFocus;
    accountPrevFocus = null;
    void tick().then(() => {
      if (el?.isConnected) el.focus({ preventScroll: true });
    });
  }

  /** Keluar: hapus token + sesi guru, kembali ke Mode Tamu (guest). */
  function handleLogout(): void {
    clearTeacherSession();
    try {
      localStorage.removeItem('classos_token');
    } catch {
      /* storage tidak tersedia */
    }
    teacherSession = null;
    isAuthenticated = false;
    demoPremiumActive = false;
    premiumUntil = null;
    closeAccountPopover();
    notify('Mode Tamu — Anda telah keluar');
  }

  function closeLoginModal(): void {
    if (!loginModalOpen) return;
    loginModalOpen = false;
    loginStatus = 'waiting';
    pendingPremiumItem = null;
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

  function openDetailOverlay(item: MediaItem): void {
    if (isPremiumMedia(item) && !hasPremiumAccess) {
      requestPremiumAccess(item);
      return;
    }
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

  function isPremiumMedia(m: MediaItem | null | undefined): boolean {
    return Boolean(m?.is_premium ?? m?.isPremium ?? m?.premium);
  }

  /** Putar/jeda dengan guard premium: resume trek premium tanpa akses dialihkan ke login. */
  function togglePlayerPlayback(): void {
    if (player.info?.isPremium && !hasPremiumAccess && player.status !== 'playing') {
      requestPremiumAccess(player.info);
      return;
    }
    player.toggle();
  }

  /** Prev/Next dengan guard premium: trek aktif premium tanpa akses diblokir. */
  function stepPlayerPlayback(step: () => void): void {
    if (premiumPlaybackBlocked) {
      requestPremiumAccess(player.info);
      return;
    }
    step();
  }

  function launchMediaItem(item: MediaItem, rowItems?: MediaItem[]): void {
    if (item.locked) {
      notify(`"${item.title}" terkunci — masuk akun keluarga untuk membuka`);
      return;
    }

    if (isPremiumMedia(item) && !hasPremiumAccess) {
      requestPremiumAccess(item);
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
          togglePlayerPlayback();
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
        if (footVisible && focusManager.sidebarIndex === footIndex) {
          if (isGuest) openLoginModal();
          else toggleAccountPopover('side');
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
        if (playlistFilled) {
          playSavedQueue(focusManager.heroCol === 1);
          break;
        }
        if (focusManager.activeMenu === 'playlist' && savedPlaylist.items.length === 0) {
          if (isGuest && focusManager.heroCol === 0) openLoginModal();
          else selectMenu('home', 0);
          break;
        }
        if (isInteractiveMenu) {
          interactiveStageRef?.activateCurrent();
        } else heroBillboardRef?.activateCurrent();
        break;
      case 'rows':
        if (playlistFilled) {
          const qi = focusManager.rowIndex;
          if (qi < savedMediaItems.length) {
            const item = savedMediaItems[qi];
            if (item) launchMediaItem(item, savedMediaItems);
          } else {
            const target = placeholderMenu(qi - savedPlaylist.items.length);
            selectMenu(target.id, target.index);
          }
        } else if (focusManager.activeMenu === 'settings') {
          settingsStageRef?.activateCurrent();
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
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        // Biarkan input menangani ketik, Backspace/Delete, kursor kiri/kanan, dan paste (Ctrl+V).
        if (
          e.key !== 'ArrowUp' &&
          e.key !== 'ArrowDown' &&
          e.key !== 'Escape' &&
          e.key !== 'Enter'
        ) {
          return;
        }
      }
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
    if (premiumModalOpen) {
      const action = resolveKey(e);
      if (!action) return;
      e.preventDefault();
      if (action === 'back') {
        closePremiumModal();
      } else if (action === 'left' || action === 'right' || action === 'up' || action === 'down') {
        nav.move(action);
      } else if (action === 'enter') {
        nav.select();
      }
      return;
    }
    if (accountPopoverOpen) {
      const action = resolveKey(e);
      if (!action) return;
      e.preventDefault();
      if (action === 'back') {
        closeAccountPopover();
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
      togglePlayerPlayback();
      return;
    }
    if (e.key === 'MediaTrackNext' || e.keyCode === 425 || e.keyCode === 10252) {
      e.preventDefault();
      stepPlayerPlayback(() => player.next());
      return;
    }
    if (e.key === 'MediaTrackPrevious' || e.keyCode === 424 || e.keyCode === 10253) {
      e.preventDefault();
      stepPlayerPlayback(() => player.prev());
      return;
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
        // TeacherLibraryView menelan semua ArrowLeft kecuali dari elemen
        // paling kiri (tombol "<" judul koleksi): di sini fokus diserahkan
        // langsung ke rail sidebar.
        if (
          focusManager.activeMenu === 'playlist' &&
          !searchActive &&
          overlayMode === null &&
          !loginModalOpen
        ) {
          focusManager.enterSidebar(sidebarCount);
        } else if (playlistFilled && focusManager.zone === 'rows') {
          focusManager.focusHero(0, 1);
        } else {
          focusManager.move('left', sidebarCount);
        }
        break;
      case 'up':
      case 'down':
        focusManager.move(action, sidebarCount);
        break;
      case 'right':
        // Playlist Saya terisi: sidebar -> Putar Semua; Shuffle -> baris 01.
        if (
          playlistFilled &&
          focusManager.zone === 'sidebar' &&
          focusManager.sidebarIndex <= menuItems.length
        ) {
          focusManager.focusHero(0, 0);
        } else if (
          playlistFilled &&
          focusManager.zone === 'hero' &&
          focusManager.heroCol >= 1
        ) {
          focusManager.focusRowCard(0, 0);
        } else if (
          // Dari input Search: ArrowRight langsung ke kartu hasil pertama
          // (bila ada hasil); selain itu perilaku sidebar normal.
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
      guestMode={isGuest}
      premium={hasPremiumAccess}
      premiumUntil={premiumExpiry}
      footFocused={footVisible &&
        focusManager.zone === 'sidebar' &&
        focusManager.sidebarIndex === footIndex}
      onOpenLogin={openLoginModal}
      onOpenAccount={() => toggleAccountPopover('side')}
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

    <main class="canvas" class:billboard={billboardVisible}>
      <div class="topbar-float">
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
          onOpenAccount={() => toggleAccountPopover('top')}
          onOpenPlayer={openPlayerFullscreenOverlay}
          onOpenSettings={() => selectMenu('settings', menuItems.length - 1)}
          onRefresh={() => notify('Katalog audio diperbarui')}
        />
      </div>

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
            {#if focusManager.activeMenu === 'playlist' && !searchActive}
              <TeacherLibraryView
                session={teacherSession}
                active={focusManager.activeMenu === 'playlist' &&
                  !searchActive &&
                  overlayMode === null &&
                  !loginModalOpen &&
                  (focusManager.zone === 'rows' || focusManager.zone === 'hero')}
                onOpenLogin={openLoginModal}
                onBrowseCatalog={() => selectMenu('home', 0)}
                onSessionChange={(next) => (teacherSession = next)}
                onPlay={playTeacherItems}
              />
            {:else if playlistFilled}
              <div class="pl-wrap">
                <div class="pl-grid">
                  <div class="pl-left">
                    <div
                      class="pl-cover"
                      style:background={savedMediaItems[0]?.theme.gradient ?? 'linear-gradient(140deg,#1b2260,#121c4d)'}
                    >
                      {#if playlistCover}
                        <img
                          src={playlistCover}
                          alt={savedMediaItems[0]?.title ?? 'Playlist Saya'}
                          onerror={(e) => {
                            (e.currentTarget as HTMLElement).style.display = 'none';
                          }}
                        />
                      {:else}
                        <Icon name={savedMediaItems[0]?.theme.icon ?? 'playlist'} size={104} strokeWidth={1.4} />
                      {/if}
                    </div>
                    <h2 class="pl-title">Playlist Saya</h2>
                    <p class="pl-sub">{savedPlaylist.items.length} konten · {playlistTotalLabel}</p>
                    <div class="pl-actions">
                      <button
                        type="button"
                        class="pl-btn primary"
                        class:focused={focusManager.zone === 'hero' && focusManager.heroCol === 0}
                        onclick={() => playSavedQueue(false)}
                        onmouseenter={() => focusManager.focusHero(0, 0)}
                      >
                        <Icon name="play" size={30} />
                        <span>Putar Semua</span>
                      </button>
                      <button
                        type="button"
                        class="pl-btn shuffle"
                        class:focused={focusManager.zone === 'hero' && focusManager.heroCol === 1}
                        aria-label="Putar acak"
                        onclick={() => playSavedQueue(true)}
                        onmouseenter={() => focusManager.focusHero(0, 1)}
                      >
                        <Icon name="shuffle" size={32} />
                      </button>
                    </div>
                  </div>

                  <div class="pl-right">
                    <p class="pl-label">Semua Konten</p>
                    <div class="pl-queue" bind:this={plQueueEl}>
                      {#each savedMediaItems as item, i (item.id)}
                        {@const qFocused =
                          focusManager.zone === 'rows' && focusManager.rowIndex === i}
                        <button
                          type="button"
                          class="pl-row"
                          class:focused={qFocused}
                          data-pl-row={i}
                          onclick={() => launchMediaItem(item, savedMediaItems)}
                          onmouseenter={() => focusManager.focusRowCard(i, 0)}
                        >
                          <span class="pl-idx">{String(i + 1).padStart(2, '0')}</span>
                          <span class="pl-thumb">
                            {#if item.thumbnail || item.imageUrl}
                              <img
                                src={item.thumbnail || item.imageUrl}
                                alt=""
                                loading="lazy"
                                onerror={(e) => {
                                  (e.currentTarget as HTMLElement).style.display = 'none';
                                }}
                              />
                            {:else}
                              <Icon name={item.theme.icon} size={30} strokeWidth={1.7} />
                            {/if}
                          </span>
                          <span class="pl-text">
                            <strong>{item.title}</strong>
                            <span>{item.category}</span>
                          </span>
                          <span class="pl-dur">{item.duration}</span>
                          {#if qFocused}
                            <span class="pl-live" aria-hidden="true">
                              <Icon name="audio" size={26} />
                            </span>
                          {/if}
                        </button>
                      {/each}
                      {#each Array.from({ length: playlistPlaceholders }) as _, j (j)}
                        {@const pIdx = savedPlaylist.items.length + j}
                        {@const target = placeholderMenu(j)}
                        <button
                          type="button"
                          class="pl-row ghost"
                          class:focused={
                            focusManager.zone === 'rows' && focusManager.rowIndex === pIdx
                          }
                          data-pl-row={pIdx}
                          onclick={() => selectMenu(target.id, target.index)}
                          onmouseenter={() => focusManager.focusRowCard(pIdx, 0)}
                        >
                          <span class="pl-idx">{String(pIdx + 1).padStart(2, '0')}</span>
                          <span class="pl-thumb ghost-thumb">
                            <Icon name="plus" size={30} strokeWidth={1.8} />
                          </span>
                          <span class="pl-text">
                            <strong>Tambah konten dari katalog</strong>
                            <span>{target.id === 'songs' ? 'Jelajahi Lagu Edukasi' : 'Jelajahi Beranda'}</span>
                          </span>
                          <span class="pl-dur">—</span>
                        </button>
                      {/each}
                    </div>
                  </div>
                </div>
              </div>
            {:else if focusManager.activeMenu === 'playlist' && savedPlaylist.items.length === 0 && !searchActive}
              <div class="playlist-empty">
                <div class="pe-grid" role="group" aria-label="Playlist Saya kosong">
                  <div class="pe-copy">
                    <span class="pe-label">Playlist Saya</span>
                    {#if isGuest}
                      <h2 class="pe-title">Simpan Playlist Favoritmu</h2>
                      <p class="pe-sub">
                        Masuk untuk membuat daftar putar dan menyimpan lagu edukasi favoritmu di TV.
                      </p>
                      <div class="pe-actions">
                        <button
                          type="button"
                          class="pe-btn primary"
                          class:focused={focusManager.zone === 'hero' && focusManager.heroCol === 0}
                          onclick={openLoginModal}
                          onmouseenter={() => focusManager.focusHero(0, 0)}
                        >
                          Masuk Sekarang
                        </button>
                        <button
                          type="button"
                          class="pe-btn secondary"
                          class:focused={focusManager.zone === 'hero' && focusManager.heroCol === 1}
                          onclick={() => selectMenu('home', 0)}
                          onmouseenter={() => focusManager.focusHero(0, 1)}
                        >
                          Jelajahi Katalog
                        </button>
                      </div>
                    {:else}
                      <h2 class="pe-title">Belum Ada Playlist</h2>
                      <p class="pe-sub">
                        Tambahkan lagu atau materi favoritmu agar mudah diputar ulang.
                      </p>
                      <div class="pe-actions">
                        <button
                          type="button"
                          class="pe-btn primary"
                          class:focused={focusManager.zone === 'hero' && focusManager.heroCol === 0}
                          onclick={() => selectMenu('home', 0)}
                          onmouseenter={() => focusManager.focusHero(0, 0)}
                        >
                          Jelajahi Katalog
                        </button>
                        <button
                          type="button"
                          class="pe-btn secondary"
                          class:focused={focusManager.zone === 'hero' && focusManager.heroCol === 1}
                          onclick={() => selectMenu('home', 0)}
                          onmouseenter={() => focusManager.focusHero(0, 1)}
                        >
                          Kembali
                        </button>
                      </div>
                    {/if}
                  </div>

                  <div class="pe-visual" aria-hidden="true">
                    <div class="pe-stack">
                      <div class="pe-preview pv-1">
                        <span class="pe-picon"><Icon name="music" size={30} strokeWidth={1.8} /></span>
                        <span class="pe-ptext">
                          <strong>Fokus Pagi</strong>
                          <span>12 lagu edukasi</span>
                        </span>
                        <span class="pe-pplay"><Icon name="play" size={20} /></span>
                      </div>
                      <div class="pe-preview pv-2">
                        <span class="pe-picon"><Icon name="music" size={30} strokeWidth={1.8} /></span>
                        <span class="pe-ptext">
                          <strong>Lagu Edukasi</strong>
                          <span>8 podcast &amp; lagu</span>
                        </span>
                        <span class="pe-pplay"><Icon name="play" size={20} /></span>
                      </div>
                      <div class="pe-preview pv-3">
                        <span class="pe-picon"><Icon name="star" size={30} strokeWidth={1.8} /></span>
                        <span class="pe-ptext">
                          <strong>Cerita Malam</strong>
                          <span>5 cerita pengantar tidur</span>
                        </span>
                        <span class="pe-pplay"><Icon name="play" size={20} /></span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            {:else}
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
                    wideScrim={
                      (focusManager.activeMenu === 'playlist' && savedPlaylist.items.length > 0) ||
                      focusManager.activeMenu === 'home'
                    }
                    onPlay={handleHeroPrimary}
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
                    savedRow={row.id.startsWith('playlist-saved')}
                    subFocused={focusManager.zone === 'rows' && focusManager.rowSub && focusManager.rowIndex === rIdx}
                    isSaved={(id) => savedPlaylist.has(id)}
                    onSelectCard={(item, rowItems) => launchMediaItem(item, rowItems)}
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
            {/if}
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
        onUpdateLayout={(oRows, r, c) => {
          if (r !== undefined && c !== undefined) {
            focusManager.setOverlayRows(oRows, false);
            focusManager.focusOverlay(r, c);
          } else {
            focusManager.setOverlayRows(oRows, true);
          }
        }}
        onFocusCell={(r, c) => focusManager.focusOverlay(r, c)}
        onOpenBelajar={openBelajarOverlay}
        onLaunchItem={(item) => {
          overlayMode = null;
          focusManager.closeOverlay();
          launchMediaItem(item);
        }}
        isGuest={isGuest}
        hasPremiumAccess={hasPremiumAccess}
        onOpenLogin={openLoginModal}
        onClose={closeOverlay}
        onConfirmExit={confirmExit}
        onNotify={notify}
      />
    {/if}

    {#if accountPopoverOpen}
      <div
        class="account-pop"
        class:anchored-side={accountAnchor === 'side'}
        role="dialog"
        aria-label="Menu akun"
      >
        <p class="ap-name">{profileLabel}</p>
        <button
          type="button"
          class="ap-btn"
          use:focusable={{
            zone: 'modal',
            index: 0,
            onSelect: () => {
              closeAccountPopover();
              selectMenu('settings', menuItems.length - 1);
            }
          }}
        >
          Pengaturan
        </button>
        <button
          type="button"
          class="ap-btn danger"
          use:focusable={{ zone: 'modal', index: 1, onSelect: handleLogout }}
        >
          Keluar (Logout)
        </button>
      </div>
    {/if}

    {#if toast}
      <div class="toast" role="status">{toast}</div>
    {/if}
  </div>
</div>

{#if loginModalOpen}
  <div class="login-modal">
    <TeacherLoginModal notice={loginNotice} onSuccess={handleTeacherLoginSuccess} onClose={closeLoginModal} />
  </div>
{/if}

{#if premiumModalOpen}
  <div class="premium-modal">
    <PremiumModal
      initialStep={premiumModalStep}
      onClose={closePremiumModal}
      onGateClose={() => {
        pendingPremiumItem = null;
        closePremiumModal();
      }}
      onLogin={() => {
        closePremiumModal();
        openLoginModal();
      }}
      onActivated={handlePremiumActivated}
    />
  </div>
{/if}

<style>
  .login-modal {
    position: fixed;
    inset: 0;
    z-index: 100;
  }

  .premium-modal {
    position: fixed;
    inset: 0;
    z-index: 110;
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

  .topbar-float {
    position: relative;
  }

  /* Mode billboard: topbar transparan melayang di atas artwork hero. */
  .canvas.billboard .topbar-float {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    z-index: 20;
    padding: 0 var(--safe-x);
    box-sizing: border-box;
  }

  .canvas.billboard .topbar-float::after {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 170px;
    background: linear-gradient(
      180deg,
      rgba(6, 9, 26, 0.62) 0%,
      rgba(6, 9, 26, 0.28) 55%,
      transparent 100%
    );
    pointer-events: none;
    z-index: -1;
  }

  /* Stage-body menembus padding canvas agar artwork hero sampai ke tepi layar. */
  .canvas.billboard .stage-body {
    margin: calc(-1 * var(--safe-y)) calc(-1 * var(--safe-x)) 0;
  }

  /* Kartu baris tetap inset safe-x; hanya hero yang full-bleed. */
  .canvas.billboard .rows-viewport {
    padding-left: calc(6px + var(--safe-x));
    padding-right: calc(18px + var(--safe-x));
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
    /* Setara scroll-padding-top: konten hasil scrollIntoView/native scroll
       tidak boleh berhenti di bawah topbar-float yang melayang. */
    scroll-padding-top: 64px;
  }

  .rows-track {
    overflow-x: clip;
    display: flex;
    flex-direction: column;
    gap: 20px;
    transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1);
    will-change: transform;
  }

  /* ===== Playlist Saya terisi: layout 2 kolom ala Apple Music/Spotify TV ===== */
  .pl-wrap {
    flex: 1;
    min-height: 0;
    display: grid;
    place-items: center;
    padding: 8px 0 16px;
    overflow: hidden;
  }

  .pl-grid {
    width: 100%;
    max-width: 1520px;
    margin: 0 auto;
    box-sizing: border-box;
    padding: 32px 48px;
    display: grid;
    grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
    gap: 56px;
    align-items: center;
  }

  .pl-left {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 22px;
    min-width: 0;
  }

  .pl-cover {
    width: min(420px, 100%);
    aspect-ratio: 1 / 1;
    border-radius: 24px;
    display: grid;
    place-items: center;
    color: #ffffff;
    overflow: hidden;
    border: 1px solid rgba(255, 255, 255, 0.12);
    box-shadow:
      0 24px 60px rgba(3, 6, 20, 0.55),
      0 4px 16px rgba(124, 58, 237, 0.25);
  }

  .pl-cover img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .pl-title {
    margin: 0;
    font-size: 3rem;
    font-weight: 800;
    letter-spacing: -0.02em;
    color: var(--text);
  }

  .pl-sub {
    margin: -10px 0 0;
    font-size: 1.25rem;
    font-weight: 600;
    color: rgba(255, 255, 255, 0.55);
  }

  .pl-actions {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-top: 10px;
  }

  .pl-btn {
    height: 64px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 14px;
    font-size: 1.25rem;
    font-weight: 800;
    border: 1px solid transparent;
    transition: transform 140ms ease-out, box-shadow 140ms ease-out, background 140ms ease-out;
    cursor: pointer;
  }

  .pl-btn.primary {
    min-width: 300px;
    padding: 0 36px;
    color: #0b1020;
    background: #ffffff;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
  }

  .pl-btn.shuffle {
    width: 64px;
    height: 64px;
    padding: 0;
    color: #ffffff;
    background: rgba(255, 255, 255, 0.1);
    border-color: rgba(255, 255, 255, 0.15);
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
  }

  .pl-btn.focused {
    transform: scale(1.05);
  }

  .pl-btn.primary.focused {
    box-shadow:
      0 0 0 3px #ffffff,
      0 0 0 6px rgba(168, 85, 247, 0.55),
      0 12px 30px rgba(124, 58, 237, 0.4);
  }

  .pl-btn.shuffle.focused {
    color: #ffffff;
    background: rgba(124, 58, 237, 0.3);
    box-shadow:
      0 0 0 3px #ffffff,
      0 0 0 6px rgba(168, 85, 247, 0.5),
      0 0 18px rgba(168, 85, 247, 0.45);
  }

  .pl-right {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 18px;
  }

  .pl-label {
    margin: 0 0 22px;
    font-size: 1rem;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: rgba(255, 255, 255, 0.6);
  }

  .pl-queue {
    display: flex;
    flex-direction: column;
    gap: 14px;
    max-height: 800px;
    overflow-y: auto;
    overflow-x: hidden;
    scrollbar-width: none;
    padding: 2px 4px 2px 2px;
  }

  .pl-queue::-webkit-scrollbar {
    display: none;
  }

  .pl-row {
    display: flex;
    align-items: center;
    gap: 24px;
    width: 100%;
    padding: 24px 28px;
    border-radius: 16px;
    border: 1px solid transparent;
    background: transparent;
    text-align: left;
    cursor: pointer;
    transition: all 200ms ease-out;
  }

  .pl-row.focused {
    background: rgba(255, 255, 255, 0.1);
    box-shadow:
      0 0 0 1px rgba(255, 255, 255, 0.4),
      0 6px 20px rgba(0, 0, 0, 0.28);
    transform: scale(1.015);
  }

  .pl-row:active {
    transform: scale(0.98);
  }

  .pl-idx {
    width: 48px;
    flex-shrink: 0;
    font-size: 1.5rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    color: rgba(255, 255, 255, 0.45);
    text-align: right;
  }

  .pl-row.focused .pl-idx {
    color: rgba(255, 255, 255, 0.85);
  }

  .pl-thumb {
    width: 128px;
    aspect-ratio: 16 / 9;
    flex-shrink: 0;
    border-radius: 12px;
    overflow: hidden;
    display: grid;
    place-items: center;
    color: #ffffff;
    background: rgba(8, 13, 36, 0.55);
    border: 1px solid rgba(255, 255, 255, 0.1);
  }

  .pl-thumb img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .pl-thumb.ghost-thumb {
    color: rgba(255, 255, 255, 0.5);
    background: transparent;
    border-style: dashed;
    border-color: rgba(255, 255, 255, 0.22);
  }

  .pl-text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  .pl-text strong {
    font-size: 1.5rem;
    font-weight: 600;
    color: #f2f4ff;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .pl-text span {
    font-size: 1.125rem;
    font-weight: 600;
    color: rgba(255, 255, 255, 0.55);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .pl-dur {
    flex-shrink: 0;
    font-size: 1.25rem;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    color: rgba(255, 255, 255, 0.6);
  }

  .pl-live {
    flex-shrink: 0;
    width: 48px;
    height: 48px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    color: #c4b5fd;
    background: rgba(124, 58, 237, 0.35);
    border: 1px solid rgba(196, 181, 253, 0.4);
  }

  .pl-row.ghost {
    border: 1.5px dashed rgba(255, 255, 255, 0.18);
  }

  .pl-row.ghost .pl-text strong {
    color: rgba(255, 255, 255, 0.6);
    font-weight: 600;
  }

  .pl-row.ghost.focused {
    border-color: rgba(255, 255, 255, 0.35);
    background: rgba(255, 255, 255, 0.06);
  }

  @media (min-width: 901px) {
    .pl-left {
      position: sticky;
      top: 32px;
      align-self: start;
    }
  }

  @media (max-width: 900px) {
    .pl-grid {
      grid-template-columns: 1fr;
      gap: 32px;
      align-items: start;
      padding: 24px 24px 32px;
    }
    .pl-cover {
      width: min(320px, 100%);
    }
    .pl-queue {
      max-height: 52vh;
    }
  }

  .playlist-empty {
    flex: 1;
    min-height: 0;
    position: relative;
    overflow: hidden;
    padding: 12px 0 44px;
  }

  /* Ambient sudut: indigo/violet lembut yang larut ke navy gelap.
     Statis (tanpa animasi/filter) agar aman untuk GPU TV. */
  .playlist-empty::before {
    content: '';
    position: absolute;
    inset: 0;
    pointer-events: none;
    background:
      radial-gradient(
        62% 85% at 88% 8%,
        rgba(99, 102, 241, 0.18) 0%,
        rgba(124, 58, 237, 0.1) 42%,
        transparent 72%
      ),
      radial-gradient(
        45% 65% at 6% 96%,
        rgba(67, 56, 202, 0.12) 0%,
        transparent 70%
      );
  }

  .pe-grid {
    position: relative;
    z-index: 1;
    width: min(1520px, 100%);
    height: 100%;
    margin: 0 auto;
    padding: 0 64px;
    box-sizing: border-box;
    display: grid;
    grid-template-columns: minmax(0, 1.12fr) minmax(0, 1fr);
    gap: 48px;
    align-items: center;
  }

  .pe-copy {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 20px;
    max-width: 620px;
  }

  .pe-label {
    font-size: 0.95rem;
    font-weight: 800;
    letter-spacing: 0.3em;
    text-transform: uppercase;
    color: #a78bfa;
  }

  .pe-title {
    font-size: 2.25rem;
    line-height: 1.15;
    font-weight: 800;
    letter-spacing: -0.01em;
    color: var(--text);
  }

  .pe-sub {
    max-width: 28rem;
    font-size: 1.0625rem;
    line-height: 1.5;
    font-weight: 600;
    color: rgba(255, 255, 255, 0.7);
  }

  .pe-actions {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-top: 10px;
  }

  .pe-btn {
    min-width: 230px;
    height: 58px;
    padding: 0 30px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 1.125rem;
    font-weight: 800;
    border: 1px solid transparent;
    transition: transform 140ms ease-out, box-shadow 140ms ease-out, background 140ms ease-out, border-color 140ms ease-out;
  }

  .pe-btn.primary {
    color: #ffffff;
    background: #7c3aed;
    box-shadow: 0 10px 26px rgba(124, 58, 237, 0.35);
  }

  .pe-btn.secondary {
    color: #dfe3ff;
    background: rgba(255, 255, 255, 0.1);
    border-color: rgba(255, 255, 255, 0.15);
  }

  .pe-btn.focused {
    transform: scale(1.04);
  }

  .pe-btn.primary.focused {
    box-shadow:
      0 0 0 3px #ffffff,
      0 0 0 6px rgba(168, 85, 247, 0.55),
      0 12px 30px rgba(124, 58, 237, 0.45);
  }

  .pe-btn.secondary.focused {
    color: #ffffff;
    background: rgba(124, 58, 237, 0.28);
    box-shadow:
      0 0 0 3px #ffffff,
      0 0 0 6px rgba(168, 85, 247, 0.5),
      0 0 18px rgba(168, 85, 247, 0.45);
  }

  /* Kolom kanan: preview kartu playlist non-interaktif. */
  .pe-visual {
    position: relative;
    height: 100%;
    display: grid;
    place-items: center;
    pointer-events: none;
  }

  .pe-stack {
    position: relative;
    width: min(430px, 100%);
    height: 520px;
  }

  .pe-preview {
    position: absolute;
    left: 0;
    width: 100%;
    height: 136px;
    border-radius: 20px;
    display: flex;
    align-items: center;
    gap: 18px;
    padding: 0 22px;
    border: 1px solid rgba(255, 255, 255, 0.14);
    box-shadow:
      0 16px 36px rgba(3, 6, 20, 0.45),
      inset 0 1px 0 rgba(255, 255, 255, 0.1);
  }

  .pv-1 {
    top: 1%;
    transform: rotate(-3deg) translateX(-12px);
    background: linear-gradient(115deg, rgba(251, 191, 36, 0.2), rgba(124, 58, 237, 0.3) 60%, rgba(30, 27, 75, 0.55));
  }

  .pv-2 {
    top: 37%;
    transform: rotate(2deg) translateX(14px);
    background: linear-gradient(115deg, rgba(124, 58, 237, 0.34), rgba(59, 130, 246, 0.22) 65%, rgba(17, 24, 56, 0.55));
  }

  .pv-3 {
    top: 73%;
    transform: rotate(-1.5deg) translateX(-6px);
    background: linear-gradient(115deg, rgba(49, 46, 129, 0.55), rgba(124, 58, 237, 0.3) 70%, rgba(15, 23, 55, 0.6));
  }

  .pe-picon {
    width: 56px;
    height: 56px;
    border-radius: 16px;
    display: grid;
    place-items: center;
    flex-shrink: 0;
    color: #ffffff;
    background: rgba(8, 13, 36, 0.5);
    border: 1px solid rgba(255, 255, 255, 0.16);
  }

  .pe-ptext {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
    flex: 1;
  }

  .pe-ptext strong {
    font-size: 1.2rem;
    font-weight: 800;
    color: #f2f4ff;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .pe-ptext span {
    font-size: 0.95rem;
    font-weight: 600;
    color: rgba(255, 255, 255, 0.65);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .pe-pplay {
    width: 38px;
    height: 38px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    flex-shrink: 0;
    color: #ffffff;
    background: rgba(255, 255, 255, 0.12);
    border: 1px solid rgba(255, 255, 255, 0.2);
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

  .account-pop {
    position: absolute;
    z-index: 90;
    top: calc(var(--safe-y) + 60px);
    right: calc(var(--safe-x) + 8px);
    min-width: 230px;
    padding: 10px;
    border-radius: 16px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    background: rgba(13, 19, 48, 0.97);
    border: 1px solid rgba(255, 255, 255, 0.14);
    box-shadow: 0 18px 44px rgba(3, 6, 20, 0.6);
  }

  .account-pop.anchored-side {
    top: auto;
    right: auto;
    left: 96px;
    bottom: calc(var(--safe-y) + 56px);
  }

  .ap-name {
    padding: 4px 12px 8px;
    font-size: 15px;
    font-weight: 800;
    color: var(--muted);
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .ap-btn {
    min-height: 52px;
    padding: 0 18px;
    border-radius: 12px;
    display: flex;
    align-items: center;
    font-size: 17px;
    font-weight: 700;
    color: var(--text);
    background: rgba(255, 255, 255, 0.08);
    border: 1px solid rgba(255, 255, 255, 0.12);
    transition: background-color 140ms ease-out;
  }

  .ap-btn.danger {
    color: #fecaca;
    background: rgba(239, 68, 68, 0.14);
    border-color: rgba(248, 113, 113, 0.35);
  }

  :global(.account-pop .ap-btn.is-focused) {
    outline: 3px solid #ffffff;
    outline-offset: 2px;
    box-shadow: 0 0 0 5px rgba(168, 85, 247, 0.45);
    background: rgba(124, 58, 237, 0.3);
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
