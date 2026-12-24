import type { IconName } from '../icons';

/**
 * Pemutar audio global satu instance untuk seluruh aplikasi (Lagu Edukasi & StikerNews).
 * Mendukung mode audio nyata (URL) maupun mode simulasi timer, persistent MiniPlayerBar,
 * serta ExpandedMediaModal 2 kolom.
 */
export type PlayerStatus = 'idle' | 'playing' | 'paused';
export type MediaKind = 'song' | 'news';
export type NewsViewMode = 'insight' | 'podcast';

export interface TrackSource {
  id: string;
  title: string;
  /** URL audio. Kosong = mode simulasi (tanpa berkas). */
  src?: string;
  /** URL audio khusus mode Podcast (StikerNews). Kosong = "belum tersedia". */
  podcastSrc?: string;
  /** Durasi dalam detik (untuk mode simulasi / fallback metadata). */
  duration: number;
  /** Opsional, dipakai bilah pemutar global & modal expanded. */
  kind?: MediaKind;
  /** Trek berasal dari konten premium — dipakai guard akses saat playback. */
  isPremium?: boolean;
  subtitle?: string;
  category?: string;
  icon?: IconName;
  gradient?: string;
  imageUrl?: string;
  thumbnail?: string;
  coverUrl?: string;
  image?: string;
  artwork?: string;
  description?: string;
  podcastText?: string;
  lyrics?: { at: number; text: string }[];
}

export function parseDurationSec(label: string): number {
  const parts = label.split(':').map((n) => Number(n));
  if (parts.length === 2 && parts.every((n) => !Number.isNaN(n))) {
    return parts[0] * 60 + parts[1];
  }
  return 150;
}

export interface RecentTrackEntry {
  track: TrackSource;
  playedAt: number;
  /** Progres terakhir dalam detik untuk item ini. */
  progress: number;
}

export const RECENT_HISTORY_KEY = 'classos_recent_history';
export const RECENT_HISTORY_MAX = 6;

function loadRecentHistory(): RecentTrackEntry[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(RECENT_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RecentTrackEntry[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((e) => e && typeof e === 'object' && e.track && typeof e.track.id === 'string')
      .slice(0, RECENT_HISTORY_MAX);
  } catch {
    return [];
  }
}

export function fmtTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

class AudioPlayer {
  private el: HTMLAudioElement | null = null;
  private raf = 0;
  /** Interval detikan live 1000ms: menaikkan `currentTime` tiap detik saat playing (W8). */
  private secondTimer: ReturnType<typeof setInterval> | null = null;
  private track: TrackSource | null = null;
  /** True saat utterance TTS sedang aktif/di-jeda (mode tanpa file audio). */
  private speaking = false;

  status = $state<PlayerStatus>('idle');
  /** Posisi putar (detik). */
  time = $state(0);
  /** Durasi efektif (detik). */
  duration = $state(0);
  /** Id trek aktif — dipakai UI untuk menandai kartu yang sedang diputar. */
  trackId = $state<string | null>(null);
  /** Info trek aktif (judul, kategori, sampul) untuk MiniPlayerBar & ExpandedMediaModal. */
  info = $state<TrackSource | null>(null);
  /** Antrean media aktif untuk navigasi Prev / Next. */
  queue = $state<TrackSource[]>([]);
  /** Ulangi trek saat selesai. */
  loop = $state(false);
  /** Volume 0..1 dan status senyap. */
  volume = $state(0.8);
  muted = $state(false);
  /** Kecepatan putar 0.5–2 (file audio & narasi TTS). */
  playbackRate = $state(1);
  /** Status tampilan modal pemutar 2 kolom. */
  expanded = $state(false);
  /** Mode konten untuk StikerNews di ExpandedMediaModal. */
  newsMode = $state<NewsViewMode>('insight');
  /** True saat mode Podcast aktif tapi trek tidak punya audio podcast tersendiri. */
  podcastAudioMissing = $state(false);
  /** Mini player bar disembunyikan pengguna via tombol ×; load() baru menampilkannya lagi. */
  barDismissed = $state(false);
  /** Riwayat putar persisten (terbaru di [0], maks 6, tanpa duplikat id). */
  recentTracks = $state<RecentTrackEntry[]>(loadRecentHistory());
  /** Alias spec: state riwayat putar yang sama. */
  get continueItems(): RecentTrackEntry[] {
    return this.recentTracks;
  }

  private persistRecent(): void {
    try {
      localStorage.setItem(RECENT_HISTORY_KEY, JSON.stringify(this.recentTracks));
    } catch {
      /* storage penuh/tidak tersedia */
    }
  }

  /** Pindahkan/tempatkan track di indeks [0] tanpa duplikat; simpan timestamp + progres 0. */
  private recordRecent(track: TrackSource): void {
    const entry: RecentTrackEntry = { track, playedAt: Date.now(), progress: 0 };
    this.recentTracks = [entry, ...this.recentTracks.filter((e) => e.track.id !== track.id)].slice(
      0,
      RECENT_HISTORY_MAX
    );
    this.persistRecent();
  }

  /** Perbarui progres trek aktif tanpa mengubah urutan riwayat. */
  private updateRecentProgress(seconds: number): void {
    const id = this.trackId;
    if (!id) return;
    const idx = this.recentTracks.findIndex((e) => e.track.id === id);
    if (idx < 0 || this.recentTracks[idx].progress === seconds) return;
    this.recentTracks = this.recentTracks.map((e, i) => (i === idx ? { ...e, progress: seconds } : e));
    this.persistRecent();
  }

  readonly isActive = $derived(this.info !== null && this.status !== 'idle');

  /** Alias spec W6: posisi putar detik (sumber kebenaran: `time`). */
  get currentTime(): number {
    return this.time;
  }

  /** Alias spec W6: track aktif (sumber kebenaran: `info`); null = tidak ada audio. */
  get currentTrack(): TrackSource | null {
    return this.info;
  }

  /** Alias spec W8: true hanya saat audio benar-benar berstatus playing. */
  get isPlaying(): boolean {
    return this.status === 'playing';
  }

  private ensureEl(): HTMLAudioElement {
    if (this.el) return this.el;
    const el = new Audio();
    el.preload = 'metadata';
    el.onerror = () => {
      const failed = el.currentSrc || el.src || '';
      if (failed) console.error('[ClassOS player] Gagal memuat audio:', failed);
    };
    this.el = el;
    return el;
  }

  private clearTimer(): void {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    if (this.secondTimer) clearInterval(this.secondTimer);
    this.secondTimer = null;
  }

  /** Detikan live: dipanggil interval 1000ms; berhenti otomatis saat pause/stop (clearTimer). */
  private secondTick = (): void => {
    if (this.status !== 'playing') return;
    const el = this.el;
    if (el && this.activeSrc()) {
      this.time = el.currentTime;
      if (el.duration && isFinite(el.duration)) this.duration = el.duration;
    } else {
      this.time = this.duration > 0 ? Math.min(this.duration, this.time + 1) : this.time + 1;
    }
    // Akhir trek ditangani RAF tick (loop/queue/pause) pada frame berikutnya.
  };

  private tick = (): void => {
    const el = this.el;
    if (this.status === 'playing') {
      if (el && this.activeSrc()) {
        this.time = el.currentTime;
        if (el.duration && isFinite(el.duration)) this.duration = el.duration;
      } else {
        // Mode simulasi: kenaikan detik dilakukan interval 1000ms (secondTick),
        // RAF di sini hanya menangani akhir trek (loop/queue/pause) di bawah.
      }
      if (this.time >= this.duration && this.duration > 0) {
        if (this.loop) {
          this.seek(0);
          if (this.activeSrc() && this.el) void this.el.play().catch(() => (this.status = 'paused'));
        } else if (this.queue.length > 1) {
          this.next();
          return;
        } else {
          this.pause();
          this.time = this.duration;
        }
      }
    }
    this.raf = requestAnimationFrame(this.tick);
  };

  private startLoop(): void {
    this.clearTimer();
    this.raf = requestAnimationFrame(this.tick);
    // Interval 1000ms berjalan otomatis selama playing; clearTimer() pada
    // pause/stop/load membersihkannya sehingga currentTime berhenti naik.
    this.secondTimer = setInterval(this.secondTick, 1000);
  }

  /** Muat trek baru dan opsional perbarui antrean putar. */
  load(rawTrack: TrackSource, autoplay = true, nextQueue?: TrackSource[]): void {
    const keepExpanded = this.expanded;
    this.stopAudioOnly();
    const norm = (t: TrackSource): TrackSource => {
      const a = t as TrackSource & Record<string, unknown>;
      const img = (t.thumbnail || t.coverUrl || t.image || t.artwork || t.imageUrl || (typeof a.cover === 'string' ? a.cover : undefined) || '') as string;
      return img ? { ...t, thumbnail: img, coverUrl: img, image: img, artwork: img, imageUrl: img } : t;
    };
    const track = norm(rawTrack);
    this.queue = nextQueue?.length ? nextQueue.map(norm) : [track];
    this.track = track;
    this.trackId = track.id;
    this.info = track;
    this.barDismissed = false;
    this.time = 0;
    this.duration = track.duration;
    this.expanded = keepExpanded || autoplay;

    this.podcastAudioMissing = false;
    const src = this.activeSrc();
    if (track.kind === 'news' && this.newsMode === 'podcast' && !track.podcastSrc && track.src) {
      this.podcastAudioMissing = true;
    }
    const el = this.ensureEl();
    el.volume = this.volume;
    el.muted = this.muted;
    if (src) {
      el.src = src;
      el.currentTime = 0;
      try {
        el.load();
      } catch {
        /* sumber belum siap */
      }
    } else {
      el.removeAttribute('src');
    }

    // Hanya pemutaran nyata (autoplay) yang masuk riwayat; preload diam (autoplay=false) dikecualikan.
    if (autoplay) this.recordRecent(track);
    this.status = autoplay && !this.podcastAudioMissing ? 'playing' : 'paused';
    if (autoplay && !this.podcastAudioMissing) {
      if (src) void el.play().catch(() => (this.status = 'paused'));
      else this.speak();
      this.startLoop();
    }
  }

  private stopAudioOnly(): void {
    this.clearTimer();
    this.stopSpeech();
    if (this.el) {
      this.el.pause();
      this.el.removeAttribute('src');
      try {
        this.el.load();
      } catch {
        /* abaikan */
      }
    }
  }

  play(): void {
    if (!this.track || this.podcastAudioMissing) return;
    if (this.time >= this.duration && this.duration > 0) this.time = 0;
    const src = this.activeSrc();
    if (src && this.el) {
      this.el.currentTime = this.time;
      void this.el.play().catch(() => (this.status = 'paused'));
    }
    this.status = 'playing';
    if (src) {
      this.stopSpeech();
    } else if (this.speaking) {
      this.resumeSpeech();
    } else {
      this.speak();
    }
    this.startLoop();
  }

  pause(): void {
    this.updateRecentProgress(this.time);
    if (this.status === 'playing') this.status = 'paused';
    this.el?.pause();
    this.clearTimer();
    if (!this.activeSrc() && this.speaking) {
      try {
        window.speechSynthesis?.pause();
      } catch {
        /* speechSynthesis tidak tersedia */
      }
    }
  }

  toggle(): void {
    if (this.status === 'playing') this.pause();
    else this.play();
  }

  /** Alias spec W6 untuk tombol Pause/Play mini-player sidebar. */
  togglePlay(): void {
    this.toggle();
  }

  /** Teks narasi TTS: judul + podcastText/description (fallback tanpa file audio). */
  private narrationText(): string {
    const t = this.track;
    if (!t) return '';
    const body = (this.newsMode === 'podcast'
      ? (t.podcastText ?? t.description ?? '')
      : (t.description ?? t.podcastText ?? '')
    )
      .replace(/(\.\.\.|…)\s*$/, '')
      .trim();
    return body ? `${t.title}. ${body}` : t.title;
  }

  private speak(): void {
    this.stopSpeech();
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    const text = this.narrationText();
    if (!text) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'id-ID';
    u.rate = this.playbackRate;
    try {
      const idVoice = window.speechSynthesis
        .getVoices()
        .find((v) => v.lang?.toLowerCase().startsWith('id'));
      if (idVoice) u.voice = idVoice;
    } catch {
      /* voices belum siap */
    }
    u.onend = () => {
      this.speaking = false;
    };
    u.onerror = () => {
      this.speaking = false;
    };
    window.speechSynthesis.speak(u);
    this.speaking = true;
  }

  private resumeSpeech(): void {
    if (!this.speaking || typeof window === 'undefined' || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.resume();
    } catch {
      this.speak();
    }
  }

  private stopSpeech(): void {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        /* abaikan */
      }
    }
    this.speaking = false;
  }

  seek(seconds: number): void {
    const t = Math.max(0, Math.min(this.duration || 0, seconds));
    this.time = t;
    this.updateRecentProgress(t);
    if (this.activeSrc() && this.el) {
      try {
        this.el.currentTime = t;
      } catch {
        /* metadata belum siap */
      }
    }
  }

  prev(): void {
    if (!this.track) return;
    if (this.time > 5 || this.queue.length <= 1) {
      this.seek(0);
      if (this.status !== 'playing') this.play();
      return;
    }
    const idx = this.queue.findIndex((t) => t.id === this.trackId);
    const prevIdx = idx <= 0 ? this.queue.length - 1 : idx - 1;
    this.load(this.queue[prevIdx], true, this.queue);
  }

  next(): void {
    if (!this.track) return;
    if (this.queue.length <= 1) {
      this.seek(0);
      if (this.status !== 'playing') this.play();
      return;
    }
    const idx = this.queue.findIndex((t) => t.id === this.trackId);
    const nextIdx = idx < 0 || idx >= this.queue.length - 1 ? 0 : idx + 1;
    this.load(this.queue[nextIdx], true, this.queue);
  }

  /** Hentikan total & tutup MiniPlayerBar / ExpandedMediaModal. */
  stop(): void {
    this.stopAudioOnly();
    this.status = 'idle';
    this.time = 0;
    this.duration = 0;
    this.track = null;
    this.trackId = null;
    this.info = null;
    this.queue = [];
    this.expanded = false;
    this.podcastAudioMissing = false;
  }

  /** Alias spec W6 untuk tombol X sidebar: berhenti total & bersihkan track aktif (dock hilang). */
  stopAndClear(): void {
    this.stop();
  }

  /** Jeda audio dan sembunyikan AudioPlayerBar sampai trek baru dimuat. */
  dismissBar(): void {
    this.pause();
    this.barDismissed = true;
  }

  openExpanded(): void {
    if (this.isActive) this.expanded = true;
  }

  closeExpanded(): void {
    this.expanded = false;
  }

  /** Sumber audio aktif sesuai mode tampilan: Podcast memakai podcastSrc khusus. */
  private activeSrc(): string | undefined {
    const t = this.track;
    if (!t) return undefined;
    if (t.kind === 'news' && this.newsMode === 'podcast') return t.podcastSrc;
    return t.src;
  }

  /** Muat ulang elemen audio sesuai mode aktif: pause → reset → src baru → play. */
  private reloadActiveAudio(autoplay: boolean): void {
    this.stopAudioOnly();
    this.time = 0;
    this.podcastAudioMissing = false;
    const t = this.track;
    const src = this.activeSrc();
    if (t && t.kind === 'news' && this.newsMode === 'podcast' && !t.podcastSrc && t.src) {
      // Ada audio ringkasan, tapi audio podcast belum ada — jangan putar yang salah.
      this.podcastAudioMissing = true;
      this.status = 'paused';
      return;
    }
    const el = this.ensureEl();
    el.volume = this.volume;
    el.muted = this.muted;
    if (src) {
      el.src = src;
      el.currentTime = 0;
      try {
        el.load();
      } catch {
        /* sumber belum siap */
      }
    } else {
      el.removeAttribute('src');
    }
    if (autoplay) {
      this.status = 'playing';
      if (src) void el.play().catch(() => (this.status = 'paused'));
      else this.speak();
      this.startLoop();
    } else {
      this.status = 'paused';
    }
  }

  setNewsMode(mode: NewsViewMode): void {
    if (this.newsMode === mode) return;
    const wasPlaying = this.status === 'playing';
    this.newsMode = mode;
    if (this.track) this.reloadActiveAudio(wasPlaying);
  }

  toggleLoop(): void {
    this.loop = !this.loop;
  }

  setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.volume > 0) this.muted = false;
    if (this.el) {
      this.el.volume = this.volume;
      this.el.muted = this.muted;
    }
  }

  setPlaybackRate(r: number): void {
    this.playbackRate = Math.max(0.5, Math.min(2, r));
    if (this.el) this.el.playbackRate = this.playbackRate;
  }

  toggleMute(): void {
    this.muted = !this.muted;
    if (this.el) this.el.muted = this.muted;
  }
}

export const player = new AudioPlayer();
