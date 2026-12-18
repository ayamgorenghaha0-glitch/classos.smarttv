<script lang="ts">
  import { onDestroy } from 'svelte';
  import CategoryArt from './CategoryArt.svelte';
  import Icon from './Icon.svelte';
  import SmartImage from './SmartImage.svelte';
  import LyricsScroller from './LyricsScroller.svelte';
  import { SIM_SCRIPTS } from '../data/mockContent';
  import { planFor } from '../data/learnSession';
  import { AUDIO_OUTPUT_OPTIONS, AUDIO_RESOLUTION_OPTIONS, settings } from '../settings.svelte';
  import { player, fmtTime } from '../stores/player.svelte';
  import type { MediaItem, OverlayKind, SimPreset } from '../types';

  interface Props {
    mode: OverlayKind;
    item: MediaItem | null;
    simPreset: SimPreset | null;
    overlayRow: number;
    overlayCol: number;
    isSaved: boolean;
    onUpdateLayout: (rows: number[], resetRow?: number, resetCol?: number) => void;
    onFocusCell: (row: number, col: number) => void;
    onToggleSave: (item: MediaItem) => void;
    onOpenBelajar: (item: MediaItem, fromPlayer?: boolean) => void;
    onLaunchItem: (item: MediaItem) => void;
    onClose: () => void;
    onConfirmExit: () => void;
    onNotify: (message: string) => void;
  }
  let {
    mode,
    item,
    simPreset,
    overlayRow,
    overlayCol,
    isSaved,
    onUpdateLayout,
    onFocusCell,
    onToggleSave,
    onOpenBelajar,
    onLaunchItem,
    onClose,
    onConfirmExit,
    onNotify
  }: Props = $props();

  // ---------------- Mode: Media Player ----------------
  const info = $derived(player.info);
  const playing = $derived(player.status === 'playing');
  const isNews = $derived(info?.kind === 'news');
  const hasLyrics = $derived((info?.lyrics?.length ?? 0) > 0);
  const playerProgress = $derived(
    player.duration > 0 ? Math.min(100, (player.time / player.duration) * 100) : 0
  );

  const explanationText = $derived.by(() => {
    if (!info) return '';
    if (player.newsMode === 'podcast') {
      return (
        info.podcastText ??
        `Halo keluarga ClassOS! Hari ini kita membahas ${info.title}. ${
          info.description ??
          'Yuk dengarkan obrolan santai penuh fakta menarik yang mudah dipahami anak dan orang tua.'
        }`
      );
    }
    return (
      info.description ??
      'Penjelasan singkat penuh ilmu dengan bahasa ramah anak — cocok ditonton dan didengarkan bersama keluarga.'
    );
  });

  const words = $derived(explanationText.trim().split(/\s+/).filter(Boolean));
  const activeWordIdx = $derived.by(() => {
    if (!words.length) return -1;
    const ratio =
      player.duration > 0 ? Math.min(0.999, Math.max(0, player.time / player.duration)) : 0;
    return Math.floor(ratio * words.length);
  });

  // ---------------- Mode: Interactive Simulation ----------------
  const activeSimSteps = $derived.by(() => {
    const key = simPreset?.simKey ?? item?.simKey ?? 'planet';
    return (
      simPreset?.steps ??
      SIM_SCRIPTS[key] ?? [
        { label: 'Tahap 1', icon: item?.theme.icon ?? 'rocket', hint: 'Amati bagian pertama simulasi.' },
        { label: 'Tahap 2', icon: item?.theme.icon ?? 'rocket', hint: 'Bandingkan hasil pengamatan.' },
        { label: 'Tahap 3', icon: item?.theme.icon ?? 'rocket', hint: 'Tarik kesimpulan bersama keluarga.' }
      ]
    );
  });

  const simTitle = $derived(simPreset?.title ?? item?.title ?? 'Simulasi Interaktif');
  const simControls = $derived(
    simPreset?.controls ?? item?.simControls ?? '← → pilih tombol · OK jalankan'
  );
  const simGradient = $derived(
    simPreset?.theme.gradient ?? item?.theme.gradient ?? 'linear-gradient(135deg, #12193d, #4c1d95)'
  );
  const simIcon = $derived(simPreset?.theme.icon ?? item?.theme.icon ?? 'rocket');

  let simCursor = $state(0);
  let simPhase = $state<'play' | 'done'>('play');
  const currentSimStep = $derived(activeSimSteps[simCursor] ?? activeSimSteps[0]);
  const simProgress = $derived(
    Math.round(((simCursor + (simPhase === 'done' ? 1 : 0)) / activeSimSteps.length) * 100)
  );

  function simMove(delta: number): void {
    if (simPhase === 'done') return;
    const n = activeSimSteps.length;
    simCursor = (simCursor + delta + n) % n;
  }

  function simActivate(): void {
    if (simPhase === 'done') {
      simReset();
      return;
    }
    if (simCursor >= activeSimSteps.length - 1) {
      simPhase = 'done';
      onNotify(`Simulasi selesai: ${simTitle}`);
    } else {
      simCursor += 1;
    }
  }

  function simReset(): void {
    simCursor = 0;
    simPhase = 'play';
    onNotify(`Simulasi direset: ${simTitle}`);
  }

  // ---------------- Mode: Learn Session (Video -> Quiz -> Done) ----------------
  type LearnStage = 'video' | 'quiz' | 'done';
  const learnPlan = $derived(
    planFor({
      title: item?.title ?? 'Materi Belajar',
      desc: item?.synopsis,
      category: item?.category,
      icon: item?.theme.icon,
      gradient: item?.theme.gradient
    })
  );

  let learnStage = $state<LearnStage>('video');
  let learnQIdx = $state(0);
  let learnRevealed = $state<number | null>(null);
  let learnScore = $state(0);
  let learnCharCount = $state(0);
  let learnTimer: ReturnType<typeof setInterval> | undefined;

  const learnQuestion = $derived(learnPlan.questions[learnQIdx]);
  const learnTotalQ = $derived(learnPlan.questions.length);
  const learnStars = $derived(
    learnScore >= learnTotalQ ? 3 : learnScore >= Math.ceil(learnTotalQ / 2) ? 2 : 1
  );

  // ---------------- Mode: Belajar Artikel StikerNews (W6: Question/Quiz/Slides/Proyek) ----------------
  type BelajarTab = 'question' | 'quiz' | 'slides' | 'proyek';
  const BELAJAR_TABS: { id: BelajarTab; label: string }[] = [
    { id: 'slides', label: 'Slide' },
    { id: 'question', label: 'Pertanyaan' },
    { id: 'quiz', label: 'Kuis' },
    { id: 'proyek', label: 'Proyek' }
  ];
  let belajarTab = $state<BelajarTab>('slides');
  const belajarCoverSrc = $derived(
    (item as unknown as Record<string, string | undefined> | null)?.thumbnail ||
      (item as unknown as Record<string, string | undefined> | null)?.coverUrl ||
      (item as unknown as Record<string, string | undefined> | null)?.image ||
      (item as unknown as Record<string, string | undefined> | null)?.artwork ||
      item?.imageUrl ||
      ''
  );
  const currentTrackCover = $derived(
    (info as unknown as Record<string, string | undefined> | null)?.thumbnail ||
      (info as unknown as Record<string, string | undefined> | null)?.coverUrl ||
      (info as unknown as Record<string, string | undefined> | null)?.image ||
      (info as unknown as Record<string, string | undefined> | null)?.artwork ||
      info?.imageUrl ||
      ''
  );
  const coverSrc = $derived(belajarCoverSrc || currentTrackCover);
  let coverImgFailed = $state(false);
  $effect(() => { void coverSrc; coverImgFailed = false; });
  let questionRevealed = $state(false);
  /** Nomor soal tab Question (stepper < n/total > pada kotak PIKIRKAN…). */
  let belajarQIdx = $state(0);
  let prevOverlayMode = $state<OverlayKind | null>(null);

  /** Script siklus existing yang paling dekat dengan topik artikel. */
  const belajarSlideKey = $derived.by(() => {
    if (!item) return 'brain';
    if (item.simKey && SIM_SCRIPTS[item.simKey]) return item.simKey;
    if (SIM_SCRIPTS[item.theme.icon]) return item.theme.icon;
    const text = `${item.title} ${item.category}`.toLowerCase();
    if (/gunung|magma|letusan|vulkan/.test(text)) return 'flame';
    if (/laut|air|penyu|ombak/.test(text)) return 'wave';
    if (/langit|planet|bintang|bulan|matahari/.test(text)) return 'planet';
    if (/daun|hutan|hewan|tumbuhan|lebah/.test(text)) return 'leaf';
    if (/robot|data|internet|komputer|ai\b/.test(text)) return 'robot';
    if (/tubuh|otak|lapar|makan/.test(text)) return 'brain';
    if (/pelangi|hujan|cuaca|awan/.test(text)) return 'cyclone';
    return 'brain';
  });
  const belajarSteps = $derived(SIM_SCRIPTS[belajarSlideKey] ?? SIM_SCRIPTS.brain);
  const belajarStep = $derived(belajarSteps[simCursor] ?? belajarSteps[0]);
  const belajarQuestion = $derived(learnPlan.questions[belajarQIdx] ?? learnPlan.questions[0]);
  /** Soal yang ditampilkan kartu kiri: soal quiz aktif saat tab Quiz, selain itu soal Question. */
  const belajarLeftQuestion = $derived(
    belajarTab === 'quiz'
      ? (learnPlan.questions[learnQIdx] ?? belajarQuestion)
      : belajarQuestion
  );
  const belajarLeftIdx = $derived(belajarTab === 'quiz' ? learnQIdx : belajarQIdx);

  function belajarQuestionMove(delta: number): void {
    const n = learnPlan.questions.length;
    if (!n) return;
    belajarQIdx = (belajarQIdx + delta + n) % n;
    questionRevealed = false;
  }

  /** Jumlah opsi jawaban soal quiz yang sedang aktif. */
  const belajarQuizOptsLen = $derived(
    learnPlan.questions[learnQIdx]?.options.length ?? 2
  );
  /** Opsi dirender grid 2 kolom (.quiz-opts) → tiap baris fokus memuat maks 2 opsi. */
  const belajarQuizOptRows = $derived(Math.max(1, Math.ceil(belajarQuizOptsLen / 2)));
  /** Baris fokus tombol "Soal Berikutnya/Selesai" (muncul saat jawaban terungkap). */
  const belajarQuizRevealedRow = $derived(1 + belajarQuizOptRows);
  /** Baris fokus tab (paling bawah): 0=× Tutup, kontrol per tab, terakhir=tab.
   *  Question: stepper / Lihat Jawaban / tab → tab di baris 3.
   *  Quiz: opsi (2-kolom per baris) / [Berikutnya] / tab. */
  const belajarTabsRow = $derived(
    belajarTab === 'question'
      ? 3
      : belajarTab === 'quiz'
        ? belajarQuizRevealedRow + (learnRevealed !== null ? 1 : 0)
        : 2
  );
  /** Kolom baris pill Slide: 0..n-1 = pill, n = panah <, n+1 = panah >. */
  const belajarSlideArrowPrevCol = $derived(belajarSteps.length);
  const belajarSlideArrowNextCol = $derived(belajarSteps.length + 1);
  const belajarProjectSteps = $derived.by(() => {
    if (!item) return [];
    return [
      `Siapkan bahan sederhana di rumah dan baca sekilas artikel "${item.title}".`,
      ...learnPlan.points,
      'Ceritakan kembali hasil pengamatanmu kepada keluarga, lalu coba simulasi proyek di bawah.'
    ];
  });

  function selectBelajarTab(tab: BelajarTab): void {
    belajarTab = tab;
  }

  function belajarSlideTo(idx: number): void {
    const n = belajarSteps.length;
    if (!n) return;
    simCursor = Math.max(0, Math.min(n - 1, idx));
  }

  /** Geser slide ±1 (tombol panah kanvas & D-Pad ArrowLeft/ArrowRight), dijepit di ujung. */
  function belajarSlideMove(delta: number): void {
    belajarSlideTo(simCursor + delta);
  }

  function nextBelajarQuiz(): void {
    if (learnQIdx < learnTotalQ - 1) {
      learnQIdx += 1;
      learnRevealed = null;
    } else {
      onNotify(`Quiz selesai: ${learnScore}/${learnTotalQ} benar`);
    }
  }

  /** Buka simulasi proyek existing (mode sim) untuk topik artikel ini. */
  function launchBelajarProject(): void {
    if (!item) return;
    onLaunchItem({
      ...item,
      kind: 'sim',
      simKey: belajarSlideKey,
      title: `Proyek: ${item.title}`,
      synopsis: `Panduan proyek mini dari artikel "${item.title}" — ${item.synopsis}`,
      simControls: '← → pilih langkah · OK jalankan langkah'
    });
  }

  // Reset state tiap masuk mode Belajar + atur grid fokus per tab.
  // Grid: [× Tutup] / [kontrol tab aktif] / (quiz terungkap: [Berikutnya]) / [4 tab bawah].
  $effect(() => {
    if (mode === 'belajar' && prevOverlayMode !== 'belajar') {
      belajarTab = 'slides';
      questionRevealed = false;
      belajarQIdx = 0;
      learnQIdx = 0;
      learnRevealed = null;
      learnScore = 0;
      simCursor = 0;
      simPhase = 'play';
    }
    prevOverlayMode = mode;
    if (mode !== 'belajar') return;
    if (belajarTab === 'question') {
      // [× Tutup] / [< > stepper soal] / [Lihat Jawaban] / [4 tab] — urutan visual.
      onUpdateLayout([1, 2, 1, 4]);
    } else if (belajarTab === 'quiz') {
      // Opsi quiz = grid visual 2 kolom → pecah jadi baris fokus 2-kolom agar
      // ArrowUp/Down berpindah antar baris opsi seperti di layar.
      // [× Tutup] / [opsi 2-kolom …] / [Berikutnya?] / [4 tab]
      const rows: number[] = [1];
      for (let i = 0; i < belajarQuizOptsLen; i += 2) {
        rows.push(Math.min(2, belajarQuizOptsLen - i));
      }
      if (learnRevealed !== null) rows.push(1);
      rows.push(4);
      onUpdateLayout(rows);
    } else if (belajarTab === 'slides') {
      // Baris 1 = pill slide + tombol < > dalam satu baris, baris 2 = tab utama.
      onUpdateLayout([1, Math.max(1, belajarSteps.length + 2), 4]);
    } else {
      onUpdateLayout([1, 1, 4]);
    }
  });

  // Detail artikel StikerNews punya tombol ekstra "Belajar" → 4 kolom fokus.
  $effect(() => {
    if (mode === 'detail') onUpdateLayout([item?.kind === 'news' ? 4 : 3]);
  });

  function stopLearnSpeech(): void {
    clearInterval(learnTimer);
    try {
      window.speechSynthesis?.cancel();
    } catch {
      /* abaikan */
    }
  }

  function startLearnNarration(text: string): void {
    stopLearnSpeech();
    learnCharCount = 0;
    learnTimer = setInterval(() => {
      learnCharCount += 3;
      if (learnCharCount >= text.length) clearInterval(learnTimer);
    }, 30);

    if (typeof window !== 'undefined' && window.speechSynthesis) {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'id-ID';
      u.rate = 0.95;
      try {
        const v = window.speechSynthesis
          .getVoices()
          .find((voice) => voice.lang?.toLowerCase().startsWith('id'));
        if (v) u.voice = v;
        window.speechSynthesis.speak(u);
      } catch {
        /* abaikan */
      }
    }
  }

  $effect(() => {
    if (mode === 'learn' && learnStage === 'video') {
      startLearnNarration(learnPlan.narration);
      onUpdateLayout([2], 0, 0);
      return () => stopLearnSpeech();
    }
    if (mode === 'learn' && learnStage === 'quiz') {
      const optsLen = learnQuestion?.options.length ?? 2;
      const rows = learnRevealed !== null ? [optsLen, 2] : [optsLen, 1];
      onUpdateLayout(rows, learnRevealed !== null ? 1 : 0, 0);
    }
    if (mode === 'learn' && learnStage === 'done') {
      onUpdateLayout([1], 0, 0);
    }
  });

  // Grid fokus pemutar: baris 0 = Tutup, baris 1 = Report + tab mode, baris 2 = transport.
  const isStikerNews = $derived(
    isNews && (info?.category ?? '').toLowerCase().includes('stikernews')
  );
  /** Badge kategori format "StikerNews · n" (nomor episode) — disembunyikan di semua mode. */
  function isEpisodeCategory(cat: string | undefined | null): boolean {
    return !!cat && /^stikernews\s*·/i.test(cat.trim());
  }
  type MusicTab = 'info' | 'lyrics';
  let musicTab = $state<MusicTab>('lyrics');

  // Baris aksi pemutar (kiri→kanan): [Report?] [Insight/Podcast | Music Info/Lirik] [Belajar].
  const insightCol = $derived(isStikerNews ? 1 : 0);
  const belajarCol = $derived(isNews ? insightCol + 2 : 0);
  /** Panel lirik menjadi baris fokus tersendiri saat tab Lirik aktif dan lirik tersedia.
   *  Konten news tidak pernah memakai tab lirik — "lyrics"-nya adalah transkrip artikel. */
  const lyricsRowActive = $derived(!isNews && hasLyrics && musicTab === 'lyrics');
  /** Mode Podcast (StikerNews): area teks diganti visualizer + kontrol kecepatan. */
  const isPodcastView = $derived(isNews && player.newsMode === 'podcast');
  const PODCAST_RATES = [1, 1.25, 1.5] as const;
  const playerGrid = $derived.by(() => {
    const action = isNews ? (isStikerNews ? 4 : 3) : 2;
    // Urutan = tata letak visual atas→bawah:
    // [× Tutup] / [konten: lirik|kecepatan]? / [aksi] / [transport 3 kolom]
    if (lyricsRowActive) return [1, 1, action, 3];
    if (isPodcastView) return [1, 3, action, 3];
    return [1, action, 3];
  });
  const transportRowIdx = $derived(playerGrid.length - 1);
  const actionRowIdx = $derived(playerGrid.length - 2);
  const lyricsFocusRow = $derived(lyricsRowActive ? 1 : -1);
  const speedRowIdx = $derived(isPodcastView ? 1 : -1);

  /** MediaItem sintesis dari track player untuk membuka modal Belajar dari pemutar. */
  function belajarItemFromPlayer(): MediaItem | null {
    if (!info) return null;
    return {
      id: info.id,
      title: info.title,
      synopsis:
        info.description ??
        info.podcastText ??
        info.subtitle ??
        'Penjelasan ramah keluarga tentang episode ini.',
      category: info.category ?? (isNews ? 'StikerNews' : 'Lagu Edukasi'),
      duration: fmtTime(player.duration),
      durationSec: player.duration,
      kind: info.kind ?? 'news',
      badge: isNews ? 'StikerNews' : undefined,
      lyrics: info.lyrics,
      podcastText: info.podcastText,
      thumbnail: info.thumbnail || info.coverUrl || info.image || info.artwork || info.imageUrl,
      imageUrl: info.thumbnail || info.coverUrl || info.image || info.artwork || info.imageUrl,
      theme: {
        gradient: info.gradient ?? 'linear-gradient(135deg, #131B3A, #6366F1)',
        accent: '#F59E0B',
        secondary: '#6366F1',
        pattern: 'notes',
        icon: info.icon ?? (isNews ? 'audio' : 'music')
      }
    };
  }

  function openBelajarFromPlayer(): void {
    const belajarItem = belajarItemFromPlayer();
    if (belajarItem) onOpenBelajar(belajarItem, true);
  }

  // ---------------- Pemetaan spasial baris aksi/lirik ↔ transport ----------------
  // Baris aksi (.mode-row), panel lirik (.lyrics-host), dan transport
  // (.transport-row) punya jumlah & lebar berbeda, jadi indeks kolom tidak bisa
  // dipetakan 1:1. Petakan via posisi horizontal nyata (getBoundingClientRect)
  // agar ArrowUp/Down mendarat di tombol yang tepat di atas/bawahnya secara visual.
  let overlayEl = $state<HTMLElement | undefined>(undefined);

  function playerRowSelector(row: number): string {
    if (row === transportRowIdx) return '.transport-row .obtn';
    if (row === lyricsFocusRow) return '.lyrics-host';
    if (row === speedRowIdx) return '.podcast-speed .spd';
    return '.mode-row .mbtn';
  }

  function mapActionTransportCol(fromRow: number, toRow: number, col: number): number {
    const root = overlayEl;
    if (!root) return Math.min(col, (playerGrid[toRow] ?? 1) - 1);
    const fromEls = Array.from(root.querySelectorAll<HTMLElement>(playerRowSelector(fromRow)));
    const toEls = Array.from(root.querySelectorAll<HTMLElement>(playerRowSelector(toRow)));
    const fromEl = fromEls[col];
    if (!fromEl || toEls.length === 0) return Math.min(col, toEls.length - 1);
    const fr = fromEl.getBoundingClientRect();
    const cx = fr.left + fr.width / 2;
    let best = 0;
    let bestDist = Infinity;
    toEls.forEach((el, i) => {
      const r = el.getBoundingClientRect();
      const d = Math.abs(r.left + r.width / 2 - cx);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    });
    return best;
  }

  function handleOverlayKeydownCapture(event: KeyboardEvent): void {
    handleReportKeydown(event);
    if (event.defaultPrevented) return;
    handlePlayerGridKeydown(event);
  }

  function handlePlayerGridKeydown(event: KeyboardEvent): void {
    if (mode !== 'player' || reportOpen) return;
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    const toRow = event.key === 'ArrowUp' ? overlayRow - 1 : overlayRow + 1;
    // Semua transisi vertikal antar baris konten (≥1) dipetakan spasial;
    // baris Tutup (0) dan gerakan lain diteruskan ke focusManager.
    if (overlayRow < 1 || toRow < 1) return;
    event.preventDefault();
    event.stopPropagation();
    onFocusCell(toRow, mapActionTransportCol(overlayRow, toRow, overlayCol));
  }
  $effect(() => {
    if (mode === 'player') onUpdateLayout(playerGrid);
  });

  // Fokus awal modal pemutar: selalu ke tombol Putar (baris transport, kolom 1)
  // setiap kali modal dibuka atau trek baru dimuat — bukan saat ganti mode/tab.
  let lastPlayerFocusKey = '';
  $effect(() => {
    const key = `${mode}:${info?.id ?? ''}`;
    if (key === lastPlayerFocusKey) return;
    lastPlayerFocusKey = key;
    if (mode === 'player' && info) onFocusCell(playerGrid.length - 1, 1);
  });

  $effect(() => {
    if (info?.id === undefined) return;
    musicTab = hasLyrics ? 'lyrics' : 'info';
  });

  onDestroy(() => {
    stopLearnSpeech();
    clearTimeout(reportTimer);
  });

  function pickQuizOption(idx: number): void {
    if (learnRevealed !== null || !learnQuestion) return;
    learnRevealed = idx;
    const ok = idx === learnQuestion.answer;
    if (ok) learnScore += 1;
    onNotify(ok ? 'Benar! Hebat sekali' : 'Belum tepat, lihat jawaban yang benar');
  }

  function nextQuizStep(): void {
    if (learnQIdx < learnTotalQ - 1) {
      learnQIdx += 1;
      learnRevealed = null;
    } else {
      learnStage = 'done';
      stopLearnSpeech();
      onNotify(`Sesi selesai: ${learnScore}/${learnTotalQ} benar`);
    }
  }

  // ---------------- Report Konten (khusus StikerNews) ----------------
  const REPORT_PROVINCES = ['Bali', 'DKI Jakarta', 'Jawa Barat', 'Jawa Timur', 'Kepulauan Riau'];
  const REPORT_KABUPATEN: Record<string, string[]> = {
    Bali: ['Kota Denpasar', 'Kab. Badung', 'Kab. Gianyar', 'Kab. Tabanan'],
    'DKI Jakarta': ['Kota Jakarta Pusat', 'Kota Jakarta Selatan', 'Kota Jakarta Barat', 'Kota Jakarta Timur', 'Kota Jakarta Utara'],
    'Jawa Barat': ['Kota Bandung', 'Kab. Bogor', 'Kab. Bekasi', 'Kab. Karawang'],
    'Jawa Timur': ['Kota Malang', 'Kota Surabaya', 'Kab. Malang', 'Kab. Jombang'],
    'Kepulauan Riau': ['Kota Batam', 'Kab. Bintan', 'Kab. Karimun', 'Kab. Lingga']
  };
  const REPORT_SCHOOLS = ['Sekolah Trial', 'SDN 1 Merdeka', 'SMPN 2 Harapan', 'SMAN 5 Cendekia', 'PAUD Ceria', 'TK Pelita'];
  const REPORT_LEVELS = ['PAUD / TK', 'SD', 'SMP', 'SMA / SMK'];
  const REPORT_ISSUES = [
    'Fakta / Materi Kurang Tepat',
    'Audio Tidak Sinkron / Bermasalah',
    'Kurang Sesuai Usia Anak',
    'Kesalahan Teks / Ejaan'
  ];

  let reportOpen = $state(false);
  let reportSubmitted = $state(false);
  let reportRow = $state(1); // 0 = Tutup, 1..5 = selector, 6 = Kirim
  let reportProv = $state(0);
  let reportKab = $state(0);
  let reportSchool = $state(0);
  let reportLevel = $state(0);
  let reportIssue = $state(0);
  let reportTimer: ReturnType<typeof setTimeout> | undefined;

  const reportKabOptions = $derived(
    REPORT_KABUPATEN[REPORT_PROVINCES[reportProv] ?? ''] ?? ['Kota Denpasar']
  );

  const reportValues = $derived([
    REPORT_PROVINCES,
    reportKabOptions,
    REPORT_SCHOOLS,
    REPORT_LEVELS,
    REPORT_ISSUES
  ]);
  const reportIndexes = $derived([reportProv, reportKab, reportSchool, reportLevel, reportIssue]);

  function openReportModal(): void {
    reportProv = 0;
    reportKab = 0;
    reportSchool = 0;
    reportLevel = 0;
    reportIssue = 0;
    reportRow = 1;
    reportSubmitted = false;
    reportOpen = true;
  }

  function closeReportModal(): void {
    clearTimeout(reportTimer);
    reportOpen = false;
    reportSubmitted = false;
    onFocusCell(1, 0);
  }

  function cycleReportValue(row: number, delta: number): void {
    const options = reportValues[row - 1];
    const idx = reportIndexes[row - 1];
    if (idx === undefined || !options?.length) return;
    const next = (idx + delta + options.length) % options.length;
    if (row === 1) {
      reportProv = next;
      reportKab = 0;
    } else if (row === 2) reportKab = next;
    else if (row === 3) reportSchool = next;
    else if (row === 4) reportLevel = next;
    else if (row === 5) reportIssue = next;
  }

  function submitReport(): void {
    if (reportSubmitted) return;
    reportSubmitted = true;
    reportTimer = setTimeout(closeReportModal, 1800);
  }

  function handleReportKeydown(event: KeyboardEvent): void {
    // Arrow Left/Right pada baris pill Slide kini dinavigasi D-Pad biasa
    // (pill dan tombol < > berada di baris fokus yang sama).
    if (!reportOpen) return;
    if (reportSubmitted) {
      if (['Enter', 'Escape', 'Backspace'].includes(event.key)) {
        event.preventDefault();
        event.stopPropagation();
        closeReportModal();
      }
      return;
    }
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'Escape', 'Backspace'].includes(event.key)) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();

    if (event.key === 'ArrowUp') reportRow = Math.max(0, reportRow - 1);
    else if (event.key === 'ArrowDown') reportRow = Math.min(6, reportRow + 1);
    else if (event.key === 'ArrowLeft') {
      if (reportRow >= 1 && reportRow <= 5) cycleReportValue(reportRow, -1);
    } else if (event.key === 'ArrowRight') {
      if (reportRow >= 1 && reportRow <= 5) cycleReportValue(reportRow, 1);
    } else if (event.key === 'Enter') {
      if (reportRow === 0) closeReportModal();
      else if (reportRow === 6) submitReport();
      else cycleReportValue(reportRow, 1);
    } else {
      closeReportModal();
    }
  }

  /** Eksekusi kontrol yang sedang fokus saat tombol Enter ditekan. */
  export function activateCurrent(): void {
    if (mode === 'exit') {
      if (overlayCol === 0) onClose();
      else onConfirmExit();
      return;
    }

    if (mode === 'detail' && item) {
      if (item.kind === 'news') {
        if (overlayCol === 0) onLaunchItem(item);
        else if (overlayCol === 1) onOpenBelajar(item);
        else if (overlayCol === 2) onToggleSave(item);
        else onClose();
      } else {
        if (overlayCol === 0) onLaunchItem(item);
        else if (overlayCol === 1) onToggleSave(item);
        else onClose();
      }
      return;
    }

    if (mode === 'belajar') {
      if (overlayRow === 0) {
        onClose();
        return;
      }
      if (overlayRow === belajarTabsRow) {
        const tab = BELAJAR_TABS[overlayCol];
        if (tab) selectBelajarTab(tab.id);
        return;
      }
      if (belajarTab === 'question') {
        if (overlayRow === 1) {
          if (overlayCol === 0) belajarQuestionMove(-1);
          else belajarQuestionMove(1);
        } else {
          questionRevealed = !questionRevealed;
        }
      } else if (belajarTab === 'quiz') {
        // Opsi = grid 2 kolom: baris 1..optRows, kolom = i % 2.
        if (overlayRow >= 1 && overlayRow <= belajarQuizOptRows) {
          const optIdx = (overlayRow - 1) * 2 + overlayCol;
          if (optIdx < belajarQuizOptsLen) pickQuizOption(optIdx);
        } else if (overlayRow === belajarQuizRevealedRow && overlayCol === 0) {
          nextBelajarQuiz();
        }
      } else if (belajarTab === 'slides') {
        if (overlayRow === 1) {
          if (overlayCol === belajarSlideArrowPrevCol) belajarSlideMove(-1);
          else if (overlayCol === belajarSlideArrowNextCol) belajarSlideMove(1);
          else belajarSlideTo(overlayCol);
        }
      } else if (belajarTab === 'proyek') {
        launchBelajarProject();
      }
      return;
    }

    if (mode === 'sim') {
      if (overlayCol === 0) simMove(-1);
      else if (overlayCol === 1) simActivate();
      else if (overlayCol === 2) simReset();
      else onClose();
      return;
    }

    if (mode === 'learn') {
      if (learnStage === 'video') {
        if (overlayCol === 0) {
          stopLearnSpeech();
          learnStage = 'quiz';
          learnQIdx = 0;
          learnRevealed = null;
          learnScore = 0;
        } else {
          stopLearnSpeech();
          onClose();
        }
      } else if (learnStage === 'quiz') {
        if (overlayRow === 0) {
          pickQuizOption(overlayCol);
        } else {
          if (learnRevealed !== null && overlayCol === 0) nextQuizStep();
          else {
            stopLearnSpeech();
            onClose();
          }
        }
      } else {
        stopLearnSpeech();
        onClose();
      }
      return;
    }

    if (mode === 'player') {
      if (overlayRow === 0) {
        onClose();
      } else if (overlayRow === actionRowIdx) {
        if (isStikerNews && overlayCol === 0) {
          openReportModal();
        } else if (isNews && overlayCol === belajarCol) {
          openBelajarFromPlayer();
        } else {
          const tabCol = overlayCol - insightCol;
          if (isNews) player.setNewsMode(tabCol === 0 ? 'insight' : 'podcast');
          else musicTab = tabCol === 0 ? 'info' : 'lyrics';
        }
      } else if (overlayRow === lyricsFocusRow) {
        player.toggle();
      } else if (overlayRow === speedRowIdx) {
        player.setPlaybackRate(PODCAST_RATES[overlayCol] ?? 1);
      } else if (overlayRow === transportRowIdx) {
        if (overlayCol === 0) player.prev();
        else if (overlayCol === 1) player.toggle();
        else if (overlayCol === 2) player.next();
      }
    }
  }
</script>

<svelte:window onkeydowncapture={handleOverlayKeydownCapture} />

<div class="overlay" bind:this={overlayEl} role="dialog" aria-modal="true" aria-label="Layar Penuh ClassOS">
  {#if mode === 'exit'}
    <div class="exit-box">
      <div class="exit-icon">
        <Icon name="home" size={44} />
      </div>
      <h2>Keluar dari ClassOS™ Family?</h2>
      <p>Tekan Batal untuk kembali menjelajahi materi dan lagu edukasi.</p>
      <div class="exit-actions">
        <button
          type="button"
          class="obtn secondary"
          class:focused={overlayRow === 0 && overlayCol === 0}
          onclick={onClose}
          onmouseenter={() => onFocusCell(0, 0)}
        >
          Batal
        </button>
        <button
          type="button"
          class="obtn primary"
          class:focused={overlayRow === 0 && overlayCol === 1}
          onclick={onConfirmExit}
          onmouseenter={() => onFocusCell(0, 1)}
        >
          Keluar Aplikasi
        </button>
      </div>
    </div>
  {:else if mode === 'detail' && item}
    <div class="detail-shell">
      <div class="detail-art">
        <CategoryArt theme={item.theme} variant="hero" />
        <div class="art-vignette"></div>
      </div>
      <div class="detail-body">
        <div class="detail-pills">
          {#if item.badge}<span class="pill-gold">{item.badge}</span>{/if}
          {#if !isEpisodeCategory(item.category)}<span class="pill-dark">{item.category}</span>{/if}
          <span class="pill-dark"><Icon name="clock" size={14} /> {item.duration}</span>
        </div>
        <h2>{item.title}</h2>
        <p class="detail-desc">{item.synopsis}</p>
        {#if item.meta}
          <p class="detail-meta">{item.meta}</p>
        {/if}

        <div class="detail-actions">
          <button
            type="button"
            class="obtn primary"
            class:focused={overlayRow === 0 && overlayCol === 0}
            onclick={() => onLaunchItem(item)}
            onmouseenter={() => onFocusCell(0, 0)}
          >
            <Icon name="play" size={20} />
            <span>{item.kind === 'sim' ? 'Mulai Simulasi' : item.kind === 'learn' ? 'Mulai Belajar' : 'Putar Sekarang'}</span>
          </button>

          {#if item.kind === 'news'}
            <button
              type="button"
              class="obtn belajar-btn"
              class:focused={overlayRow === 0 && overlayCol === 1}
              onclick={() => onOpenBelajar(item)}
              onmouseenter={() => onFocusCell(0, 1)}
            >
              <Icon name="cap" size={20} />
              <span>Belajar</span>
            </button>
          {/if}

          <button
            type="button"
            class="obtn secondary"
            class:focused={overlayRow === 0 && overlayCol === (item.kind === 'news' ? 2 : 1)}
            onclick={() => onToggleSave(item)}
            onmouseenter={() => onFocusCell(0, item.kind === 'news' ? 2 : 1)}
          >
            <Icon name={isSaved ? 'check' : 'plus'} size={20} />
            <span>{isSaved ? 'Hapus dari Playlist' : 'Tambah ke Playlist'}</span>
          </button>

          <button
            type="button"
            class="obtn secondary"
            class:focused={overlayRow === 0 && overlayCol === (item.kind === 'news' ? 3 : 2)}
            onclick={onClose}
            onmouseenter={() => onFocusCell(0, item.kind === 'news' ? 3 : 2)}
          >
            <Icon name="back" size={20} />
            <span>Kembali</span>
          </button>
        </div>
      </div>
    </div>
  {:else if mode === 'belajar' && item}
    <div class="belajar-shell">
      <header class="belajar-head">
        <div class="belajar-titles">
          <span class="belajar-eyebrow">STIKERNEWS · BELAJAR</span>
          <h2>{item.title}</h2>
        </div>
        <button
          type="button"
          class="obtn secondary compact belajar-close"
          class:focused={overlayRow === 0 && overlayCol === 0}
          onclick={onClose}
          onmouseenter={() => onFocusCell(0, 0)}
          aria-label="Tutup modal Belajar"
        >
          <Icon name="close" size={18} /> Tutup
        </button>
      </header>

      <div class="belajar-grid" class:slides-active={belajarTab === 'slides'}>
        <aside class="belajar-card" style:background={item.theme.gradient}>
          {#if coverSrc && !coverImgFailed}
            <SmartImage src={coverSrc} alt={item.title} onerror={() => (coverImgFailed = true)} />
            <div class="belajar-cover-shade" aria-hidden="true"></div>
          {/if}
          {#if !isEpisodeCategory(item.category)}<span class="pill-dark belajar-card-top">{item.category}</span>{/if}
          <div class="belajar-card-icon belajar-card-top">
            {#if !(coverSrc && !coverImgFailed)}
              <Icon name={item.theme.icon} size={110} strokeWidth={1.3} />
            {/if}
          </div>
          <span class="belajar-card-count belajar-card-top"
            >PERTANYAAN {belajarLeftIdx + 1} / {learnTotalQ}</span
          >
          <h3 class="belajar-card-q belajar-card-top">{belajarLeftQuestion?.q ?? item.title}</h3>
        </aside>

        <section class="belajar-main" class:question-active={belajarTab === 'question'}>
          {#if belajarTab !== 'slides'}
            <div class="belajar-box">
              <span class="belajar-box-label">PENJELASAN EPISODE</span>
              <p>{item.synopsis}</p>
            </div>
          {/if}

          {#if belajarTab === 'question'}
            <div class="belajar-box belajar-think">
              <span class="belajar-box-label">PIKIRKAN JAWABANNYA DULU</span>
              <p>Menurutmu, apa jawabannya? Pikirkan perlahan, lalu buka kunci jawaban di bawah.</p>
              <div class="belajar-stepper" aria-label="Pilih nomor soal">
                <button
                  type="button"
                  class="bstep"
                  class:focused={overlayRow === 1 && overlayCol === 0}
                  onclick={() => belajarQuestionMove(-1)}
                  onmouseenter={() => onFocusCell(1, 0)}
                  aria-label="Soal sebelumnya"
                >
                  <Icon name="chevLeft" size={20} />
                </button>
                <span class="bstep-count">{belajarQIdx + 1}/{learnTotalQ}</span>
                <button
                  type="button"
                  class="bstep"
                  class:focused={overlayRow === 1 && overlayCol === 1}
                  onclick={() => belajarQuestionMove(1)}
                  onmouseenter={() => onFocusCell(1, 1)}
                  aria-label="Soal berikutnya"
                >
                  <Icon name="chevRight" size={20} />
                </button>
              </div>
              {#if questionRevealed && belajarQuestion}
                <div class="answer-box">
                  <span class="answer-label">Jawaban</span>
                  <p>{belajarQuestion.options[belajarQuestion.answer]}</p>
                </div>
              {/if}
            </div>
            <button
              type="button"
              class="obtn primary belajar-reveal"
              class:focused={overlayRow === 2 && overlayCol === 0}
              onclick={() => (questionRevealed = !questionRevealed)}
              onmouseenter={() => onFocusCell(2, 0)}
            >
              <Icon name={questionRevealed ? 'close' : 'bulb'} size={18} />
              {questionRevealed ? 'Sembunyikan Jawaban' : 'Lihat Jawaban'}
            </button>
          {:else if belajarTab === 'quiz'}
            {@const bq = learnPlan.questions[learnQIdx] ?? belajarQuestion}
            <div class="belajar-box belajar-quiz-box">
              <span class="belajar-box-label">SOAL {learnQIdx + 1} / {learnTotalQ}</span>
              <h3 class="belajar-h">{bq?.q}</h3>
              <div class="quiz-opts">
                {#each bq?.options ?? [] as opt, i (opt)}
                  {@const isCorrect = learnRevealed !== null && bq && i === bq.answer}
                  {@const isWrong = learnRevealed === i && bq && i !== bq.answer}
                  {@const optRow = 1 + Math.floor(i / 2)}
                  {@const optCol = i % 2}
                  <button
                    type="button"
                    class="qopt"
                    class:correct={isCorrect}
                    class:wrong={isWrong}
                    class:focused={overlayRow === optRow && overlayCol === optCol}
                    onclick={() => pickQuizOption(i)}
                    onmouseenter={() => onFocusCell(optRow, optCol)}
                  >
                    <span class="qletter">{String.fromCharCode(65 + i)}</span>
                    <span class="qtext">{opt}</span>
                  </button>
                {/each}
              </div>
            </div>
            {#if learnRevealed !== null}
              <button
                type="button"
                class="obtn primary belajar-reveal"
                class:focused={overlayRow === belajarQuizRevealedRow && overlayCol === 0}
                onclick={nextBelajarQuiz}
                onmouseenter={() => onFocusCell(belajarQuizRevealedRow, 0)}
              >
                <Icon name="chevRight" size={18} />
                {learnQIdx < learnTotalQ - 1 ? 'Soal Berikutnya' : 'Selesai'}
              </button>
            {/if}
          {:else if belajarTab === 'slides'}
            <div class="slide-canvas" style:background={item.theme.gradient}>
              {#if coverSrc && !coverImgFailed}
                <SmartImage src={coverSrc} alt="" onerror={() => (coverImgFailed = true)} />
                <div class="slide-bg-shade" aria-hidden="true"></div>
              {/if}
              <div class="slide-orb" aria-hidden="true">
                {#if belajarStep}<Icon name={belajarStep.icon} size={96} strokeWidth={1.3} />{/if}
              </div>
              <div class="slide-copy">
                <span class="slide-badge">SLIDE {simCursor + 1} / {belajarSteps.length}</span>
                <h3 class="belajar-h">{belajarStep?.label}</h3>
                <p class="slide-hint">{belajarStep?.hint}</p>
              </div>
              <div class="slide-progress" aria-hidden="true">
                <span
                  class="slide-progress-fill"
                  style:width={`${belajarSteps.length ? ((simCursor + 1) / belajarSteps.length) * 100 : 0}%`}
                ></span>
              </div>
            </div>
            <div class="slide-pills" aria-label="Pilih slide">
              {#each belajarSteps as step, i (step.label)}
                <button
                  type="button"
                  class="slide-pill"
                  class:selected={i === simCursor}
                  class:focused={overlayRow === 1 && overlayCol === i}
                  onclick={() => belajarSlideTo(i)}
                  onmouseenter={() => onFocusCell(1, i)}
                  aria-label={`Slide ${i + 1}: ${step.label}`}
                  aria-current={i === simCursor ? 'true' : undefined}
                >
                  {i + 1}. {step.label}
                </button>
              {/each}
              <button
                type="button"
                class="slide-pill-arrow"
                class:focused={overlayRow === 1 && overlayCol === belajarSlideArrowPrevCol}
                class:dim={simCursor === 0}
                onclick={() => belajarSlideMove(-1)}
                onmouseenter={() => onFocusCell(1, belajarSlideArrowPrevCol)}
                aria-label="Slide sebelumnya"
              >
                <Icon name="chevLeft" size={22} />
              </button>
              <button
                type="button"
                class="slide-pill-arrow"
                class:focused={overlayRow === 1 && overlayCol === belajarSlideArrowNextCol}
                class:dim={simCursor >= belajarSteps.length - 1}
                onclick={() => belajarSlideMove(1)}
                onmouseenter={() => onFocusCell(1, belajarSlideArrowNextCol)}
                aria-label="Slide berikutnya"
              >
                <Icon name="chevRight" size={22} />
              </button>
            </div>
          {:else}
            <div class="belajar-box belajar-project-box">
              <span class="belajar-box-label">PANDUAN PROYEK MINI</span>
              <ol class="project-steps">
                {#each belajarProjectSteps as step, idx (step)}
                  <li><span class="step-no">{idx + 1}</span><p>{step}</p></li>
                {/each}
              </ol>
            </div>
            <button
              type="button"
              class="obtn primary belajar-reveal"
              class:focused={overlayRow === 1 && overlayCol === 0}
              onclick={launchBelajarProject}
              onmouseenter={() => onFocusCell(1, 0)}
            >
              <Icon name="rocket" size={18} /> Buka Simulasi Proyek
            </button>
          {/if}
        </section>
      </div>

      <div class="belajar-tabs" role="tablist" aria-label="Mode Belajar">
        {#each BELAJAR_TABS as tab, tabIdx (tab.id)}
          <button
            type="button"
            role="tab"
            aria-selected={belajarTab === tab.id}
            class="btab"
            class:selected={belajarTab === tab.id}
            class:focused={overlayRow === belajarTabsRow && overlayCol === tabIdx}
            onclick={() => selectBelajarTab(tab.id)}
            onmouseenter={() => onFocusCell(belajarTabsRow, tabIdx)}
          >
            {tab.label}
          </button>
        {/each}
      </div>
    </div>
  {:else if mode === 'sim'}
    <div class="sim-shell">
      <header class="o-head">
        <div class="o-title">
          <Icon name={simIcon} size={32} />
          <h2>{simTitle}</h2>
        </div>
        <span class="o-hint"><Icon name="dpad" size={18} /> {simControls}</span>
      </header>

      <div class="sim-stage" style:background={simGradient}>
        <div class="sim-orb">
          <Icon name={currentSimStep.icon} size={112} strokeWidth={1.3} />
        </div>
        <div class="sim-copy">
          <span class="pill-gold">LANGKAH {simCursor + 1} / {activeSimSteps.length}</span>
          <strong>{simPhase === 'done' ? 'Simulasi Selesai' : currentSimStep.label}</strong>
          <p>
            {simPhase === 'done'
              ? 'Tekan OK untuk mengulang simulasi dari awal, atau Back untuk keluar.'
              : currentSimStep.hint}
          </p>
        </div>
        <div class="sim-progress">
          <div class="sim-progress-fill" style:width={`${simProgress}%`}></div>
        </div>
      </div>

      <div class="sim-steps">
        {#each activeSimSteps as s, idx (s.label)}
          <span class="schip" class:active={idx === simCursor && simPhase === 'play'} class:done={idx < simCursor || simPhase === 'done'}>
            <Icon name={s.icon} size={16} />
            {s.label}
          </span>
        {/each}
      </div>

      <div class="o-controls">
        <button
          type="button"
          class="obtn secondary"
          class:focused={overlayRow === 0 && overlayCol === 0}
          onclick={() => simMove(-1)}
          onmouseenter={() => onFocusCell(0, 0)}
        >
          <Icon name="chevLeft" size={18} /> Sebelumnya
        </button>

        <button
          type="button"
          class="obtn primary"
          class:focused={overlayRow === 0 && overlayCol === 1}
          onclick={simActivate}
          onmouseenter={() => onFocusCell(0, 1)}
        >
          <Icon name={simPhase === 'done' ? 'refresh' : 'play'} size={18} />
          {simPhase === 'done' ? 'Ulangi' : 'Jalankan'}
        </button>

        <button
          type="button"
          class="obtn secondary"
          class:focused={overlayRow === 0 && overlayCol === 2}
          onclick={simReset}
          onmouseenter={() => onFocusCell(0, 2)}
        >
          <Icon name="refresh" size={18} /> Reset
        </button>

        <button
          type="button"
          class="obtn secondary"
          class:focused={overlayRow === 0 && overlayCol === 3}
          onclick={onClose}
          onmouseenter={() => onFocusCell(0, 3)}
        >
          <Icon name="back" size={18} /> Keluar
        </button>
      </div>
    </div>
  {:else if mode === 'learn'}
    <div class="learn-shell">
      <header class="o-head">
        <div class="o-title">
          <Icon name={item?.theme.icon ?? 'cap'} size={32} />
          <h2>{item?.title ?? 'Sesi Belajar'}</h2>
        </div>
        <div class="step-pills">
          {#each ['1. Penjelasan', '2. Latihan', '3. Ringkasan'] as label, i (label)}
            {@const currentIdx = learnStage === 'video' ? 0 : learnStage === 'quiz' ? 1 : 2}
            <span class="spill" class:active={i === currentIdx} class:done={i < currentIdx}>
              {label}
            </span>
          {/each}
        </div>
      </header>

      {#if learnStage === 'video'}
        <div class="learn-video">
          <div class="lv-art" style:background={item?.theme.gradient ?? 'linear-gradient(135deg, #4c1d95, #7c3aed)'}>
            <div class="lv-orb">
              <Icon name={item?.theme.icon ?? 'cap'} size={98} strokeWidth={1.3} />
            </div>
            {#if !isEpisodeCategory(item?.category)}<span class="pill-dark">{item?.category ?? 'Belajar Interaktif'}</span>{/if}
          </div>
          <div class="lv-copy">
            <span class="pill-gold">NARASI AUDIO AKTIF</span>
            <h3>{item?.title}</h3>
            <div class="subtitle-box">
              <Icon name="audio" size={22} />
              <p>{learnPlan.narration.slice(0, learnCharCount)}</p>
            </div>
          </div>
        </div>
        <div class="o-controls">
          <button
            type="button"
            class="obtn primary"
            class:focused={overlayRow === 0 && overlayCol === 0}
            onclick={() => {
              stopLearnSpeech();
              learnStage = 'quiz';
              learnQIdx = 0;
              learnRevealed = null;
              learnScore = 0;
            }}
            onmouseenter={() => onFocusCell(0, 0)}
          >
            <Icon name="play" size={18} /> Lanjut ke Latihan
          </button>
          <button
            type="button"
            class="obtn secondary"
            class:focused={overlayRow === 0 && overlayCol === 1}
            onclick={() => {
              stopLearnSpeech();
              onClose();
            }}
            onmouseenter={() => onFocusCell(0, 1)}
          >
            <Icon name="back" size={18} /> Kembali
          </button>
        </div>
      {:else if learnStage === 'quiz' && learnQuestion}
        <div class="learn-quiz">
          <span class="pill-gold">SOAL {learnQIdx + 1} / {learnTotalQ}</span>
          <h3>{learnQuestion.q}</h3>
          <div class="quiz-opts">
            {#each learnQuestion.options as opt, i (opt)}
              {@const isCorrect = learnRevealed !== null && i === learnQuestion.answer}
              {@const isWrong = learnRevealed === i && i !== learnQuestion.answer}
              <button
                type="button"
                class="qopt"
                class:correct={isCorrect}
                class:wrong={isWrong}
                class:focused={overlayRow === 0 && overlayCol === i}
                onclick={() => pickQuizOption(i)}
                onmouseenter={() => onFocusCell(0, i)}
              >
                <span class="qletter">{String.fromCharCode(65 + i)}</span>
                <span class="qtext">{opt}</span>
              </button>
            {/each}
          </div>
        </div>
        <div class="o-controls">
          {#if learnRevealed !== null}
            <button
              type="button"
              class="obtn primary"
              class:focused={overlayRow === 1 && overlayCol === 0}
              onclick={nextQuizStep}
              onmouseenter={() => onFocusCell(1, 0)}
            >
              <Icon name="chevRight" size={18} />
              {learnQIdx < learnTotalQ - 1 ? 'Soal Berikutnya' : 'Lihat Hasil'}
            </button>
            <button
              type="button"
              class="obtn secondary"
              class:focused={overlayRow === 1 && overlayCol === 1}
              onclick={() => {
                stopLearnSpeech();
                onClose();
              }}
              onmouseenter={() => onFocusCell(1, 1)}
            >
              <Icon name="back" size={18} /> Keluar
            </button>
          {:else}
            <button
              type="button"
              class="obtn secondary"
              class:focused={overlayRow === 1 && overlayCol === 0}
              onclick={() => {
                stopLearnSpeech();
                onClose();
              }}
              onmouseenter={() => onFocusCell(1, 0)}
            >
              <Icon name="back" size={18} /> Keluar Latihan
            </button>
          {/if}
        </div>
      {:else}
        <div class="learn-done">
          <div class="stars-row">
            {#each [0, 1, 2] as idx (idx)}
              <span class="star-item" class:on={idx < learnStars}>
                <Icon name="star" size={52} />
              </span>
            {/each}
          </div>
          <h3>Sesi Belajar Selesai</h3>
          <p class="score-line">Skor: {learnScore} / {learnTotalQ} jawaban benar</p>
          <ul class="summary-list">
            {#each learnPlan.points as pt (pt)}
              <li><Icon name="check" size={18} /> {pt}</li>
            {/each}
          </ul>
        </div>
        <div class="o-controls">
          <button
            type="button"
            class="obtn primary"
            class:focused={overlayRow === 0 && overlayCol === 0}
            onclick={() => {
              stopLearnSpeech();
              onClose();
            }}
            onmouseenter={() => onFocusCell(0, 0)}
          >
            <Icon name="check" size={18} /> Selesai &amp; Kembali
          </button>
        </div>
      {/if}
    </div>
  {:else if mode === 'player' && info}
    {@const newsTabs = isNews}
    {@const transportRow = transportRowIdx}
    {@const tabBase = insightCol}
    <div class="player-shell">
      <div class="cover-col" class:is-playing={playing} style:background={info.gradient ?? 'linear-gradient(145deg, #1b2260, #6d28d9)'}>
        {#if info.thumbnail || info.coverUrl || info.image || info.artwork || info.imageUrl}
          <SmartImage src={info.thumbnail || info.coverUrl || info.image || info.artwork || info.imageUrl || ''} alt={info.title} />
        {/if}
        <div class="cover-ring"></div>
        {#if !(info.thumbnail || info.coverUrl || info.image || info.artwork || info.imageUrl)}
        <div class="cover-icon">
          <Icon name={info.icon ?? (isNews ? 'audio' : 'music')} size={118} strokeWidth={1.3} />
        </div>
        {/if}
        <div class="eq-bars" aria-hidden="true">
          {#each [0.5, 0.9, 0.65, 1, 0.72, 0.88, 0.55, 0.95, 0.7, 0.6] as h, idx (idx)}
            <span style={`--h:${h}; --d:${idx * 85}ms`}></span>
          {/each}
        </div>
        <span class="pill-dark cover-tag">
          {AUDIO_RESOLUTION_OPTIONS.find((o) => o.id === settings.audioResolution)?.label} · {AUDIO_OUTPUT_OPTIONS.find((o) => o.id === settings.audioOutput)?.label}
        </span>
      </div>

      <div class="player-col">
        <div class="p-top">
          <div class="detail-pills">
            <span class="pill-violet">{isNews ? 'StikerNews' : 'Lagu Edukasi'}</span>
            {#if info.category && !isStikerNews && info.category.toLowerCase() !== (isNews ? 'stikernews' : 'lagu edukasi')}<span class="pill-dark">{info.category}</span>{/if}
          </div>
          <button
            type="button"
            class="obtn secondary compact"
            class:focused={overlayRow === 0 && overlayCol === 0}
            onclick={onClose}
            onmouseenter={() => onFocusCell(0, 0)}
          >
            <Icon name="close" size={18} /> Tutup
          </button>
        </div>

        <div class="p-titles">
          <h2>{info.title}</h2>
          {#if info.subtitle}<p>{info.subtitle}</p>{/if}
        </div>

        <div class="p-dynamic">
          {#if newsTabs}
            {#if player.newsMode === 'podcast'}
              <div class="podcast-stage">
                <div class="podcast-eq" class:paused={!playing} aria-hidden="true">
                  {#each [0.9, 0.6, 1.1, 0.75, 1, 0.85, 0.7, 1.05, 0.8, 0.95] as h, i (i)}
                    <span style={`--h:${h}; --d:${i * 90}ms`}></span>
                  {/each}
                </div>
                <p class="podcast-status">{player.podcastAudioMissing ? 'Audio podcast belum tersedia' : playing ? 'Sedang Memutar Podcast' : 'Podcast Dijeda'}</p>
                <p class="podcast-time">{fmtTime(player.time)}<span class="sep"> / </span>{fmtTime(player.duration)}</p>
                <div class="podcast-speed">
                  {#each PODCAST_RATES as rate, i (rate)}
                    <button
                      type="button"
                      class="spd"
                      class:selected={Math.abs(player.playbackRate - rate) < 0.01}
                      class:focused={overlayRow === speedRowIdx && overlayCol === i}
                      onclick={() => player.setPlaybackRate(rate)}
                      onmouseenter={() => speedRowIdx >= 0 && onFocusCell(speedRowIdx, i)}
                    >
                      {rate}x
                    </button>
                  {/each}
                </div>
              </div>
            {:else}
              <div class="karaoke-box">
                <p class="karaoke-text">
                  {#each words as w, idx (idx)}
                    <span class:active={idx === activeWordIdx} class:passed={idx < activeWordIdx}>{w}</span>{' '}
                  {/each}
                </p>
              </div>
            {/if}
          {:else if musicTab === 'lyrics' && hasLyrics}
            <div
              class="lyrics-host"
              class:focused={overlayRow === lyricsFocusRow}
              onmouseenter={() => lyricsFocusRow >= 0 && onFocusCell(lyricsFocusRow, 0)}
            >
              <LyricsScroller fill cues={info.lyrics ?? []} time={player.time} {playing} height={260} />
            </div>
          {:else}
            <div class="karaoke-box">
              <p class="karaoke-text">
                {musicTab === 'lyrics'
                  ? 'Lirik belum tersedia untuk lagu ini.'
                  : (info.description ?? info.subtitle ?? info.title)}
              </p>
            </div>
          {/if}
          <div class="mode-row">
            {#if isStikerNews}
              <button
                type="button"
                class="mbtn report-btn"
                class:focused={overlayRow === actionRowIdx && overlayCol === 0}
                onclick={openReportModal}
                onmouseenter={() => onFocusCell(actionRowIdx, 0)}
              >
                🚩 Laporkan
              </button>
            {/if}
            {#if newsTabs}
              <button
                type="button"
                class="mbtn"
                class:selected={player.newsMode === 'insight'}
                class:focused={overlayRow === actionRowIdx && overlayCol === tabBase}
                onclick={() => player.setNewsMode('insight')}
                onmouseenter={() => onFocusCell(actionRowIdx, tabBase)}
              >
                Ringkasan
              </button>
              <button
                type="button"
                class="mbtn"
                class:selected={player.newsMode === 'podcast'}
                class:focused={overlayRow === actionRowIdx && overlayCol === tabBase + 1}
                onclick={() => player.setNewsMode('podcast')}
                onmouseenter={() => onFocusCell(actionRowIdx, tabBase + 1)}
              >
                Podcast
              </button>
            {:else}
              <button
                type="button"
                class="mbtn"
                class:selected={musicTab === 'info'}
                class:focused={overlayRow === actionRowIdx && overlayCol === tabBase}
                onclick={() => (musicTab = 'info')}
                onmouseenter={() => onFocusCell(actionRowIdx, tabBase)}
              >
                Info Musik
              </button>
              <button
                type="button"
                class="mbtn"
                class:selected={musicTab === 'lyrics'}
                class:focused={overlayRow === actionRowIdx && overlayCol === tabBase + 1}
                onclick={() => (musicTab = 'lyrics')}
                onmouseenter={() => onFocusCell(actionRowIdx, tabBase + 1)}
              >
                Lirik
              </button>
            {/if}
            {#if isNews}
              <button
                type="button"
                class="mbtn belajar-mbtn"
                class:focused={overlayRow === actionRowIdx && overlayCol === belajarCol}
                onclick={openBelajarFromPlayer}
                onmouseenter={() => onFocusCell(actionRowIdx, belajarCol)}
              >
                <Icon name="cap" size={16} /> Belajar
              </button>
            {/if}
          </div>
        </div>

        <div class="p-footer">
          <div class="seekbar">
            <span>{fmtTime(player.time)}</span>
            <div class="seek-track"><i style:width={`${playerProgress}%`}></i></div>
            <span>{fmtTime(player.duration)}</span>
          </div>

          <div class="transport-row">
            <button
              type="button"
              class="obtn secondary"
              class:focused={overlayRow === transportRow && overlayCol === 0}
              onclick={() => player.prev()}
              onmouseenter={() => onFocusCell(transportRow, 0)}
            >
              <Icon name="skipBack" size={18} /> Sebelumnya
            </button>
            <button
              type="button"
              class="obtn primary"
              class:focused={overlayRow === transportRow && overlayCol === 1}
              onclick={() => player.toggle()}
              onmouseenter={() => onFocusCell(transportRow, 1)}
            >
              <Icon name={playing ? 'pause' : 'play'} size={20} />
              {playing ? 'Jeda' : 'Putar'}
            </button>
            <button
              type="button"
              class="obtn secondary"
              class:focused={overlayRow === transportRow && overlayCol === 2}
              onclick={() => player.next()}
              onmouseenter={() => onFocusCell(transportRow, 2)}
            >
              <Icon name="skipForward" size={18} /> Berikutnya
            </button>
          </div>
        </div>
      </div>
    </div>
  {/if}

  {#if reportOpen}
    <div class="report-modal" role="dialog" aria-modal="true" aria-label="Report Konten">
      <div class="rm-card">
        <header class="rm-head">
          <span class="rm-flag" aria-hidden="true">🚩</span>
          <div class="rm-titles">
            <h3>Laporkan Konten</h3>
            <p>Laporkan jika konten edukasi ClassOS mengandung kesalahan/keliru.</p>
          </div>
          <button
            type="button"
            class="rm-close"
            class:focused={reportRow === 0}
            aria-label="Tutup laporan"
            onclick={closeReportModal}
          >
            <Icon name="close" size={18} />
          </button>
        </header>

        {#if reportSubmitted}
          <div class="rm-done">
            <Icon name="check" size={30} />
            <p>Laporan terkirim. Terima kasih telah membantu menjaga kualitas ClassOS!</p>
          </div>
        {:else}
          <div class="rm-rows">
            {#each [
              { label: 'Provinsi', value: REPORT_PROVINCES[reportProv] ?? '' },
              { label: 'Kab/Kota', value: reportKabOptions[reportKab] ?? '' },
              { label: 'Sekolah', value: REPORT_SCHOOLS[reportSchool] ?? '' },
              { label: 'Tingkat', value: REPORT_LEVELS[reportLevel] ?? '' },
              { label: 'Kendala / Kekeliruan', value: REPORT_ISSUES[reportIssue] ?? '' }
            ] as r, i (r.label)}
              {@const rowIdx = i + 1}
              <button
                type="button"
                class="rm-row"
                class:focused={reportRow === rowIdx}
                onclick={() => cycleReportValue(rowIdx, 1)}
              >
                <span class="rm-label">{r.label}</span>
                <span class="rm-value">
                  <Icon name="chevLeft" size={16} />
                  <span>{r.value}</span>
                  <Icon name="chevRight" size={16} />
                </span>
              </button>
            {/each}
            <button
              type="button"
              class="rm-submit"
              class:focused={reportRow === 6}
              onclick={submitReport}
            >
              Kirim Laporan
            </button>
          </div>
        {/if}
      </div>
    </div>
  {/if}
</div>

<style>
  .overlay {
    position: absolute;
    inset: 0;
    z-index: 60;
    padding: var(--safe-y) var(--safe-x);
    display: grid;
    place-items: center;
    background: rgba(6, 9, 26, 0.94);
  }

  .obtn {
    height: 52px;
    padding: 0 22px;
    border-radius: 10px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    font-size: 17px;
    font-weight: 700;
    transition: transform 140ms ease-out, box-shadow 140ms ease-out;
  }

  .obtn.compact {
    height: 44px;
    padding: 0 18px;
  }

  .obtn.primary {
    background: linear-gradient(90deg, var(--violet), var(--violet-2));
    color: #ffffff;
    border: 2px solid rgba(255, 255, 255, 0.22);
  }

  .obtn.secondary {
    background: rgba(24, 33, 78, 0.9);
    color: var(--text);
    border: 2px solid rgba(255, 255, 255, 0.2);
  }

  .obtn.focused {
    transform: translate3d(0, 0, 0) scale(1.05);
    border-color: var(--focus);
    box-shadow: 0 0 0 3px var(--focus), 0 10px 24px rgba(124, 58, 237, 0.45);
  }

  /* Exit */
  .exit-box {
    width: 640px;
    padding: 40px;
    border-radius: 24px;
    background: var(--panel);
    border: 2px solid rgba(168, 85, 247, 0.45);
    display: grid;
    justify-items: center;
    text-align: center;
    gap: 18px;
  }

  .exit-icon {
    width: 84px;
    height: 84px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: rgba(124, 58, 237, 0.25);
    color: var(--violet-light);
  }

  .exit-box h2 {
    font-size: 30px;
    font-weight: 800;
  }

  .exit-box p {
    font-size: 18px;
    color: var(--muted);
  }

  .exit-actions {
    display: flex;
    gap: 16px;
    margin-top: 8px;
  }

  /* Detail */
  .detail-shell {
    position: relative;
    width: 100%;
    height: 100%;
    border-radius: 24px;
    overflow: hidden;
    background: var(--bg-top);
    border: 1px solid rgba(255, 255, 255, 0.14);
    display: flex;
    align-items: flex-end;
  }

  .detail-art {
    position: absolute;
    inset: 0;
  }

  .art-vignette {
    position: absolute;
    inset: 0;
    background:
      linear-gradient(90deg, var(--bg-base) 0%, rgba(6, 9, 26, 0.9) 48%, rgba(6, 9, 26, 0.35) 100%),
      linear-gradient(0deg, var(--bg-base) 0%, transparent 65%);
  }

  .detail-body {
    position: relative;
    z-index: 2;
    max-width: 960px;
    padding: 52px 56px;
    display: flex;
    flex-direction: column;
    gap: 18px;
  }

  .detail-pills {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
  }

  .pill-gold {
    height: 30px;
    padding: 0 12px;
    border-radius: 6px;
    display: inline-flex;
    align-items: center;
    font-size: 13px;
    font-weight: 800;
    color: #090e26;
    background: var(--gold);
  }

  .pill-violet {
    height: 30px;
    padding: 0 14px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    font-size: 14px;
    font-weight: 800;
    color: #ffffff;
    background: linear-gradient(90deg, var(--violet), var(--violet-2));
  }

  .pill-dark {
    height: 30px;
    padding: 0 12px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    font-weight: 700;
    color: var(--text);
    background: rgba(18, 25, 61, 0.85);
    border: 1px solid rgba(255, 255, 255, 0.16);
  }

  .detail-body h2 {
    font-size: 46px;
    font-weight: 800;
    line-height: 1.12;
  }

  .detail-desc {
    font-size: 22px;
    line-height: 1.45;
    color: rgba(243, 245, 255, 0.88);
  }

  .detail-meta {
    font-size: 17px;
    font-weight: 700;
    color: var(--gold);
  }

  .detail-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 14px;
    margin-top: 8px;
  }

  .obtn.belajar-btn {
    background: linear-gradient(90deg, #f59e0b, #d97706);
    color: #090e26;
    border: 2px solid rgba(255, 255, 255, 0.35);
  }

  /* Mode Belajar artikel StikerNews (W6) */
  .belajar-shell {
    width: 100%;
    height: 100%;
    border-radius: 24px;
    padding: 28px 40px 32px;
    background: linear-gradient(150deg, #131b3a 0%, var(--panel) 55%, #0b1026 100%);
    border: 2px solid rgba(245, 158, 11, 0.55);
    display: flex;
    flex-direction: column;
    gap: 18px;
    min-height: 0;
    overflow: hidden;
  }

  .belajar-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 20px;
    flex-shrink: 0;
  }

  .belajar-titles {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .belajar-eyebrow {
    font-size: 13px;
    font-weight: 800;
    letter-spacing: 2px;
    color: #f59e0b;
  }

  .belajar-titles h2 {
    font-size: 32px;
    font-weight: 800;
    line-height: 1.15;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .belajar-close {
    flex-shrink: 0;
    background: #131b3a;
  }

  .belajar-grid {
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-columns: 42% 1fr;
    gap: 24px;
  }

  .belajar-cover-img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
  .belajar-cover-shade {
    position: absolute;
    inset: 0;
    background: linear-gradient(180deg, rgba(10, 14, 35, 0.35) 0%, rgba(10, 14, 35, 0.72) 78%);
  }
  .belajar-card-top { position: relative; z-index: 1; }
  .slide-bg-img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
  .slide-bg-shade {
    position: absolute;
    inset: 0;
    background: rgba(10, 14, 35, 0.72);
  }
  .slide-canvas > .slide-orb,
  .slide-canvas > .slide-copy,
  .slide-canvas > .slide-progress { position: relative; z-index: 1; }

  .belajar-card {
    position: relative;
    border-radius: 20px;
    padding: 28px;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 18px;
    border: 1px solid rgba(255, 255, 255, 0.18);
    overflow: hidden;
    min-height: 0;
  }

  .belajar-card-icon {
    flex: 1;
    width: 100%;
    display: grid;
    place-items: center;
    color: #ffffff;
    min-height: 0;
  }

  .belajar-card-count {
    font-size: 13px;
    font-weight: 800;
    letter-spacing: 1.6px;
    color: #f59e0b;
  }

  .belajar-card-q {
    font-size: 27px;
    font-weight: 800;
    line-height: 1.3;
    color: #ffffff;
  }

  .belajar-main {
    min-height: 0;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 16px;
    overflow: hidden;
  }

  .belajar-box {
    border-radius: 18px;
    padding: 20px 24px;
    background: #131b3a;
    border: 1px solid rgba(255, 255, 255, 0.14);
    display: flex;
    flex-direction: column;
    gap: 10px;
    flex-shrink: 0;
  }

  /* W8 Question: kolom kanan penuh — penjelasan atas, kotak pikir mengisi tengah,
     tombol Lihat Jawaban menempel di bawah tepat di atas baris tab. */
  .belajar-main.question-active {
    height: 100%;
    justify-content: space-between;
  }

  .belajar-main.question-active .belajar-think {
    flex: 1;
    justify-content: center;
  }

  .belajar-main.question-active .belajar-reveal {
    margin-top: auto;
  }

  .belajar-box p {
    font-size: 19px;
    line-height: 1.5;
    color: rgba(243, 245, 255, 0.92);
  }

  .belajar-box-label {
    font-size: 12px;
    font-weight: 800;
    letter-spacing: 1.8px;
    color: #f59e0b;
  }

  .belajar-quiz-box,
  .belajar-project-box {
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }

  /* Tab Slide: kanvas lebar penuh ala referensi Proyek (kartu kiri disembunyikan). */
  .belajar-grid.slides-active {
    grid-template-columns: 1fr;
  }

  .belajar-grid.slides-active .belajar-card {
    display: none;
  }

  .slide-canvas {
    position: relative;
    flex: 1;
    min-height: 0;
    width: 100%;
    border-radius: 24px;
    padding: 40px 48px 52px;
    display: grid;
    grid-template-columns: auto 1fr;
    align-items: center;
    gap: 44px;
    overflow: hidden;
    color: #ffffff;
    border: 2px solid rgba(255, 255, 255, 0.22);
    box-shadow: 0 18px 48px rgba(4, 7, 22, 0.45);
  }

  /* W9: tombol < > menempel di kanan pill terakhir dalam satu baris pill. */
  .slide-pill-arrow {
    width: 44px;
    height: 44px;
    border-radius: 999px;
    display: grid;
    place-items: center;
    flex-shrink: 0;
    color: #ffffff;
    background: rgba(11, 16, 38, 0.55);
    border: 2px solid rgba(255, 255, 255, 0.45);
    transition: transform 140ms ease-out, box-shadow 140ms ease-out, background-color 140ms ease-out, opacity 140ms ease-out;
  }

  .slide-pill-arrow.dim { opacity: 0.35; }

  .slide-pill-arrow.focused {
    transform: scale(1.08);
    background: #6366f1;
    border-color: #ffffff;
    box-shadow: 0 0 0 3px #6366f1, 0 0 18px rgba(99, 102, 241, 0.7);
  }

  .slide-copy {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
    min-width: 0;
  }

  .slide-copy .belajar-h {
    font-size: 44px;
    line-height: 1.15;
  }

  .slide-badge {
    height: 38px;
    padding: 0 18px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    font-size: 16px;
    font-weight: 800;
    letter-spacing: 1.2px;
    color: #fef3c7;
    background: rgba(11, 16, 38, 0.55);
    border: 1px solid rgba(245, 158, 11, 0.65);
  }

  .slide-progress {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 8px;
    background: rgba(11, 16, 38, 0.55);
  }

  .slide-progress-fill {
    display: block;
    height: 100%;
    border-radius: 0 999px 999px 0;
    background: linear-gradient(90deg, #f59e0b, #fb923c);
    transition: width 240ms ease-out;
  }

  .slide-pills {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    flex-wrap: nowrap;
    gap: 8px;
    width: 100%;
    min-width: 0;
  }

  .slide-pill {
    height: 44px;
    padding: 0 18px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    font-size: 16px;
    font-weight: 700;
    white-space: nowrap;
    color: var(--muted);
    background: rgba(19, 27, 58, 0.9);
    border: 2px solid rgba(255, 255, 255, 0.16);
    transition: transform 140ms ease-out, box-shadow 140ms ease-out, background-color 140ms ease-out, color 140ms ease-out;
  }

  .slide-pill.selected {
    color: #ffffff;
    background: linear-gradient(90deg, #6366f1, #7c3aed);
    border-color: rgba(255, 255, 255, 0.4);
  }

  .slide-pill.focused {
    transform: scale(1.06);
    color: #ffffff;
    border-color: #6366f1;
    box-shadow: 0 0 0 3px #6366f1, 0 0 18px rgba(99, 102, 241, 0.65);
  }

  .belajar-stepper {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 18px;
    margin-top: 4px;
  }

  .bstep-count {
    font-size: 20px;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
    color: #ffffff;
    min-width: 64px;
    text-align: center;
  }

  .bstep {
    width: 48px;
    height: 48px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    color: #ffffff;
    background: rgba(99, 102, 241, 0.25);
    border: 2px solid rgba(99, 102, 241, 0.55);
    transition: transform 140ms ease-out, box-shadow 140ms ease-out, background-color 140ms ease-out;
  }

  .bstep.focused {
    transform: scale(1.08);
    background: #6366f1;
    border-color: #6366f1;
    box-shadow: 0 0 0 3px #6366f1, 0 0 18px rgba(99, 102, 241, 0.65);
  }

  .belajar-reveal {
    width: 100%;
    flex-shrink: 0;
    justify-content: center;
    background: linear-gradient(90deg, #6366f1, #7c3aed);
  }

  .belajar-reveal.focused {
    border-color: #6366f1;
    box-shadow: 0 0 0 3px #6366f1, 0 10px 24px rgba(99, 102, 241, 0.55);
    background: #6366f1;
  }

  .belajar-tabs {
    flex-shrink: 0;
  }

  .belajar-tabs {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 12px;
    width: 100%;
  }

  .btab {
    height: 54px;
    border-radius: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    text-align: center;
    font-size: 19px;
    font-weight: 800;
    letter-spacing: 0.3px;
    color: var(--muted);
    background: rgba(255, 255, 255, 0.07);
    border: 2px solid rgba(255, 255, 255, 0.16);
    transition: transform 140ms ease-out, box-shadow 140ms ease-out, background-color 140ms ease-out, color 140ms ease-out;
  }

  .btab.selected {
    color: #ffffff;
    background: linear-gradient(90deg, #6366f1, #7c3aed);
    border-color: rgba(255, 255, 255, 0.35);
  }

  .btab.focused {
    transform: scale(1.04);
    border-color: #6366f1;
    box-shadow: 0 0 0 3px #6366f1, 0 10px 24px rgba(99, 102, 241, 0.5);
    z-index: 2;
  }

  .belajar-h {
    font-size: 36px;
    font-weight: 800;
    line-height: 1.25;
    max-width: 1100px;
  }

  .answer-box {
    width: 100%;
    flex-shrink: 0;
    border-radius: 18px;
    padding: 22px 28px;
    background: rgba(34, 197, 94, 0.16);
    border: 2px solid rgba(74, 222, 128, 0.55);
  }

  .answer-label {
    font-size: 13px;
    font-weight: 800;
    letter-spacing: 1.2px;
    text-transform: uppercase;
    color: var(--green);
  }

  .answer-box p {
    margin-top: 8px;
    font-size: 26px;
    font-weight: 700;
    color: #ffffff;
    line-height: 1.4;
  }

  .slide-orb {
    width: 190px;
    height: 190px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    color: #ffffff;
    background: radial-gradient(circle at 35% 30%, rgba(255, 255, 255, 0.3), rgba(11, 16, 38, 0.55));
    border: 3px solid rgba(255, 255, 255, 0.55);
    box-shadow: 0 0 44px 8px rgba(129, 140, 248, 0.55);
    flex-shrink: 0;
  }

  .slide-hint {
    font-size: 23px;
    line-height: 1.45;
    color: rgba(243, 245, 255, 0.9);
    max-width: 900px;
  }

  .project-steps {
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-top: 6px;
    overflow: hidden;
  }

  .project-steps li {
    display: flex;
    align-items: center;
    gap: 16px;
    border-radius: 14px;
    padding: 14px 20px;
    background: rgba(255, 255, 255, 0.07);
    border: 1px solid rgba(255, 255, 255, 0.14);
  }

  .step-no {
    width: 38px;
    height: 38px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    font-size: 17px;
    font-weight: 800;
    color: #090e26;
    background: #f59e0b;
    flex-shrink: 0;
  }

  .project-steps p {
    font-size: 20px;
    line-height: 1.4;
    color: rgba(243, 245, 255, 0.92);
  }

  /* Shared Sim & Learn Shell */
  .sim-shell,
  .learn-shell {
    width: 100%;
    height: 100%;
    border-radius: 24px;
    padding: 32px 40px;
    background: linear-gradient(150deg, var(--panel-2) 0%, var(--panel) 55%, var(--bg-top) 100%);
    border: 2px solid rgba(168, 85, 247, 0.45);
    display: grid;
    grid-template-rows: auto 1fr auto;
    gap: 22px;
  }

  .sim-shell {
    grid-template-rows: auto 1fr auto auto;
  }

  .o-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
  }

  .o-title {
    display: flex;
    align-items: center;
    gap: 14px;
    color: var(--violet-light);
  }

  .o-title h2 {
    font-size: 30px;
    font-weight: 800;
    color: var(--text);
  }

  .o-hint {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 16px;
    font-weight: 600;
    color: var(--muted);
  }

  .sim-stage {
    position: relative;
    border-radius: 20px;
    padding: 32px 40px;
    border: 1px solid rgba(255, 255, 255, 0.16);
    display: grid;
    grid-template-columns: 220px 1fr;
    grid-template-rows: 1fr auto;
    gap: 24px 36px;
    align-items: center;
  }

  .sim-orb {
    width: 200px;
    height: 200px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: radial-gradient(circle at 35% 30%, rgba(255, 255, 255, 0.25), rgba(6, 9, 26, 0.65));
    border: 3px solid rgba(255, 255, 255, 0.45);
    box-shadow: 0 0 36px rgba(96, 165, 250, 0.4);
  }

  .sim-copy {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }

  .sim-copy strong {
    font-size: 42px;
    font-weight: 800;
    line-height: 1.1;
  }

  .sim-copy p {
    font-size: 21px;
    line-height: 1.45;
    color: rgba(243, 245, 255, 0.9);
  }

  .sim-progress {
    grid-column: 1 / -1;
    height: 12px;
    border-radius: 999px;
    background: rgba(6, 9, 26, 0.55);
    overflow: hidden;
  }

  .sim-progress-fill {
    height: 100%;
    border-radius: 999px;
    background: linear-gradient(90deg, var(--gold), #fb923c);
    transition: width 200ms ease-out;
  }

  .sim-steps {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }

  .schip {
    height: 40px;
    padding: 0 14px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 15px;
    font-weight: 700;
    color: var(--muted);
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.14);
  }

  .schip.active {
    color: #090e26;
    background: var(--gold);
    border-color: var(--focus);
  }

  .schip.done {
    color: var(--green);
    border-color: rgba(74, 222, 128, 0.45);
  }

  .o-controls {
    display: flex;
    align-items: center;
    gap: 14px;
  }

  /* Learn Session */
  .step-pills {
    display: flex;
    gap: 10px;
  }

  .spill {
    height: 36px;
    padding: 0 14px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    font-size: 14px;
    font-weight: 700;
    color: var(--muted);
    background: rgba(255, 255, 255, 0.07);
    border: 1px solid rgba(255, 255, 255, 0.16);
  }

  .spill.active {
    color: #090e26;
    background: var(--gold);
  }

  .spill.done {
    color: var(--green);
    border-color: rgba(74, 222, 128, 0.55);
  }

  .learn-video {
    display: grid;
    grid-template-columns: 440px 1fr;
    gap: 32px;
    min-height: 0;
  }

  .lv-art {
    border-radius: 20px;
    padding: 24px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 24px;
    border: 1px solid rgba(255, 255, 255, 0.16);
  }

  .lv-orb {
    width: 170px;
    height: 170px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: rgba(6, 9, 26, 0.45);
    border: 3px solid rgba(255, 255, 255, 0.45);
  }

  .lv-copy {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
  }

  .lv-copy h3 {
    font-size: 36px;
    font-weight: 800;
  }

  .subtitle-box {
    flex: 1;
    width: 100%;
    border-radius: 18px;
    padding: 24px;
    background: rgba(6, 9, 26, 0.55);
    border: 1px solid rgba(255, 255, 255, 0.14);
    display: flex;
    gap: 14px;
    color: var(--violet-light);
  }

  .subtitle-box p {
    font-size: 24px;
    line-height: 1.5;
    color: var(--text);
  }

  .learn-quiz {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 20px;
  }

  .learn-quiz h3 {
    font-size: 34px;
    font-weight: 800;
    line-height: 1.25;
  }

  .quiz-opts {
    width: 100%;
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 16px;
  }

  .qopt {
    min-height: 86px;
    padding: 16px 20px;
    border-radius: 16px;
    display: flex;
    align-items: center;
    gap: 16px;
    background: rgba(255, 255, 255, 0.08);
    border: 2px solid rgba(255, 255, 255, 0.22);
    transition: transform 140ms ease-out, border-color 140ms ease-out;
  }

  .qopt.focused {
    transform: scale(1.03);
    border-color: var(--focus);
    box-shadow: 0 0 0 3px var(--focus);
  }

  .qopt.correct {
    background: rgba(22, 163, 74, 0.45);
    border-color: var(--green);
  }

  .qopt.wrong {
    background: rgba(159, 18, 57, 0.45);
    border-color: #fb7185;
  }

  .qletter {
    width: 44px;
    height: 44px;
    border-radius: 10px;
    display: grid;
    place-items: center;
    font-size: 20px;
    font-weight: 800;
    color: #090e26;
    background: var(--gold);
    flex-shrink: 0;
  }

  .qtext {
    font-size: 21px;
    font-weight: 700;
  }

  .learn-done {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 16px;
    text-align: center;
  }

  .stars-row {
    display: flex;
    gap: 12px;
    color: rgba(255, 255, 255, 0.16);
  }

  .star-item.on {
    color: var(--gold);
  }

  .learn-done h3 {
    font-size: 36px;
    font-weight: 800;
  }

  .score-line {
    font-size: 22px;
    font-weight: 700;
    color: var(--gold);
  }

  .summary-list {
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 10px;
    text-align: left;
    margin-top: 8px;
  }

  .summary-list li {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 19px;
    color: var(--text);
  }

  /* Player Shell */
  .player-shell {
    width: 100%;
    height: 100%;
    border-radius: 24px;
    padding: 36px;
    display: grid;
    grid-template-columns: 42% 1fr;
    gap: 36px;
    background: linear-gradient(145deg, var(--panel-2) 0%, var(--panel) 55%, var(--bg-top) 100%);
    border: 2px solid rgba(168, 85, 247, 0.45);
  }

  .cover-col {
    position: relative;
    border-radius: 20px;
    display: grid;
    place-items: center;
    overflow: hidden;
    border: 1px solid rgba(255, 255, 255, 0.18);
  }

  .cover-ring {
    position: absolute;
    width: 340px;
    height: 340px;
    border-radius: 50%;
    border: 2px solid rgba(255, 255, 255, 0.18);
    background: radial-gradient(circle, rgba(255, 255, 255, 0.08), transparent 70%);
  }

  .cover-icon {
    position: relative;
    z-index: 1;
    color: #ffffff;
  }

  .cover-tag {
    position: absolute;
    left: 20px;
    bottom: 20px;
  }

  .eq-bars {
    position: absolute;
    bottom: 68px;
    display: flex;
    align-items: flex-end;
    gap: 8px;
    height: 46px;
    z-index: 1;
  }

  .eq-bars span {
    width: 8px;
    height: calc(12px + 34px * var(--h));
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.85);
    transform-origin: bottom center;
    transform: scaleY(0.32);
    transition: transform 180ms ease-out;
  }

  .cover-col.is-playing .eq-bars span {
    animation: eqPulse 700ms ease-in-out infinite alternate;
    animation-delay: var(--d);
  }

  @keyframes eqPulse {
    from {
      transform: scaleY(0.28);
      opacity: 0.6;
    }
    to {
      transform: scaleY(1);
      opacity: 1;
    }
  }

  .player-col {
    min-width: 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 18px;
  }

  .p-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
  }

  .p-titles h2 {
    font-size: 36px;
    font-weight: 800;
    line-height: 1.15;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .p-titles p {
    margin-top: 6px;
    font-size: 18px;
    color: var(--muted);
  }

  .p-dynamic {
    flex: 1;
    min-height: 0;
    padding: 20px 24px;
    border-radius: 18px;
    background: rgba(6, 9, 26, 0.55);
    border: 1px solid rgba(255, 255, 255, 0.12);
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 14px;
  }

  .karaoke-box {
    flex: 1;
    min-height: 0;
    overflow: hidden;
    display: flex;
    align-items: center;
  }

  .lyrics-host {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    border-radius: 16px;
  }

  .lyrics-host.focused {
    outline: 3px solid var(--focus);
    outline-offset: 3px;
  }

  .lyrics-host :global(.lyrics) {
    flex: 1;
    min-height: 0;
  }

  .karaoke-text {
    font-size: 24px;
    line-height: 1.5;
    font-weight: 600;
    color: rgba(203, 213, 240, 0.45);
  }

  .karaoke-text span.passed {
    color: var(--text);
  }

  .karaoke-text span.active {
    color: var(--gold);
    font-weight: 800;
  }

  .mode-row {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
  }

  .mbtn {
    height: 40px;
    padding: 0 18px;
    border-radius: 999px;
    font-size: 15px;
    font-weight: 700;
    color: var(--muted);
    background: rgba(255, 255, 255, 0.08);
    border: 2px solid rgba(255, 255, 255, 0.18);
  }

  .mbtn.selected {
    color: #ffffff;
    background: linear-gradient(90deg, var(--violet), var(--violet-2));
  }

  .mbtn.focused {
    border-color: var(--focus);
    box-shadow: 0 0 0 2px var(--focus);
  }

  .mbtn.belajar-mbtn {
    color: #090e26;
    background: linear-gradient(90deg, #f59e0b, #d97706);
    border-color: rgba(245, 158, 11, 0.7);
    display: inline-flex;
    align-items: center;
    gap: 7px;
  }

  .mbtn.belajar-mbtn.focused {
    border-color: #6366f1;
    box-shadow: 0 0 0 3px #6366f1, 0 0 14px rgba(99, 102, 241, 0.6);
  }

  .mbtn.report-btn {
    margin-right: auto;
    color: #fecdd3;
    background: rgba(225, 29, 72, 0.28);
    border-color: rgba(251, 113, 133, 0.55);
  }

  .p-footer {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .seekbar {
    display: grid;
    grid-template-columns: 52px 1fr 52px;
    gap: 12px;
    align-items: center;
    font-size: 15px;
    font-weight: 700;
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }

  .seekbar span:last-child {
    text-align: right;
  }

  .seek-track {
    height: 8px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.16);
    overflow: hidden;
  }

  .seek-track i {
    display: block;
    height: 100%;
    border-radius: 999px;
    background: linear-gradient(90deg, var(--violet), var(--violet-2));
  }

  .transport-row {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 12px;
  }

  /* Mode Podcast — audio-only: visualizer + status + kontrol kecepatan */
  .podcast-stage {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 20px;
  }

  .podcast-eq {
    display: flex;
    align-items: flex-end;
    gap: 10px;
    height: 110px;
  }

  .podcast-eq span {
    width: 14px;
    height: calc(var(--h) * 100%);
    border-radius: 999px;
    background: linear-gradient(180deg, var(--violet-2), var(--violet));
    transform-origin: bottom;
    animation: podcastBar 1.1s ease-in-out var(--d) infinite alternate;
  }

  .podcast-eq.paused span {
    animation: none;
    height: 10px;
    opacity: 0.45;
  }

  @keyframes podcastBar {
    from {
      transform: scaleY(0.25);
    }
    to {
      transform: scaleY(1);
    }
  }

  .podcast-status {
    margin: 0;
    font-size: 24px;
    font-weight: 800;
    color: #fff;
  }

  .podcast-time {
    margin: 0;
    font-size: 34px;
    font-weight: 800;
    color: var(--gold);
    font-variant-numeric: tabular-nums;
  }

  .podcast-time .sep {
    color: var(--muted);
    font-weight: 600;
  }

  .podcast-speed {
    display: flex;
    gap: 12px;
  }

  .spd {
    height: 44px;
    padding: 0 22px;
    border-radius: 999px;
    font-size: 17px;
    font-weight: 800;
    color: var(--muted);
    background: rgba(255, 255, 255, 0.08);
    border: 2px solid transparent;
    cursor: pointer;
  }

  .spd.selected {
    color: #fff;
    background: rgba(139, 92, 246, 0.28);
    border-color: var(--violet);
  }

  .spd.focused,
  .spd:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: 2px;
    border-color: #fff;
  }

  /* Report Konten Modal */
  .report-modal {
    position: absolute;
    inset: 0;
    z-index: 20;
    display: grid;
    place-items: center;
    padding: var(--safe-y) var(--safe-x);
    background: rgba(6, 9, 26, 0.86);
  }

  .rm-card {
    width: min(780px, 100%);
    border-radius: 22px;
    padding: 30px 34px;
    display: flex;
    flex-direction: column;
    gap: 20px;
    background: linear-gradient(150deg, var(--panel-2) 0%, var(--panel) 60%, var(--bg-top) 100%);
    border: 2px solid rgba(251, 113, 133, 0.5);
    box-shadow: 0 24px 60px rgba(6, 9, 26, 0.6);
  }

  .rm-head {
    display: flex;
    align-items: center;
    gap: 16px;
  }

  .rm-flag {
    width: 58px;
    height: 58px;
    border-radius: 14px;
    display: grid;
    place-items: center;
    font-size: 28px;
    flex-shrink: 0;
    background: rgba(225, 29, 72, 0.25);
    border: 2px solid rgba(251, 113, 133, 0.6);
  }

  .rm-titles {
    flex: 1;
    min-width: 0;
  }

  .rm-titles h3 {
    font-size: 28px;
    font-weight: 800;
    color: var(--text);
  }

  .rm-titles p {
    margin-top: 4px;
    font-size: 15px;
    font-weight: 600;
    color: var(--muted);
  }

  .rm-close {
    width: 46px;
    height: 46px;
    border-radius: 10px;
    display: grid;
    place-items: center;
    flex-shrink: 0;
    color: var(--text);
    background: rgba(255, 255, 255, 0.08);
    border: 2px solid rgba(255, 255, 255, 0.2);
    transition: transform 140ms ease-out, box-shadow 140ms ease-out;
  }

  .rm-close.focused,
  .rm-row.focused,
  .rm-submit.focused {
    transform: translate3d(0, 0, 0) scale(1.02);
    border-color: var(--focus);
    box-shadow: 0 0 0 3px var(--focus), 0 10px 24px rgba(225, 29, 72, 0.35);
    z-index: 4;
  }

  .rm-rows {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .rm-row {
    min-height: 66px;
    padding: 12px 20px;
    border-radius: 14px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    text-align: left;
    color: var(--text);
    background: rgba(255, 255, 255, 0.07);
    border: 2px solid rgba(255, 255, 255, 0.16);
    transition: transform 140ms ease-out, border-color 140ms ease-out, box-shadow 140ms ease-out;
  }

  .rm-label {
    font-size: 16px;
    font-weight: 700;
    color: var(--muted);
    flex-shrink: 0;
  }

  .rm-value {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    font-size: 18px;
    font-weight: 800;
    color: var(--text);
  }

  .rm-value span {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .rm-submit {
    height: 58px;
    border-radius: 14px;
    font-size: 20px;
    font-weight: 800;
    color: #ffffff;
    background: linear-gradient(90deg, #e11d48, #fb7185);
    border: 2px solid rgba(255, 255, 255, 0.28);
    transition: transform 140ms ease-out, box-shadow 140ms ease-out;
  }

  .rm-done {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 20px 22px;
    border-radius: 14px;
    color: var(--text);
    font-size: 18px;
    font-weight: 700;
    background: rgba(34, 197, 94, 0.16);
    border: 2px solid rgba(74, 222, 128, 0.55);
  }

</style>
