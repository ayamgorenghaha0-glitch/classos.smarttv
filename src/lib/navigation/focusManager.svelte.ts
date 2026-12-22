import type { Dir, MenuId } from '../types';
import { PROFILES, FONT_STYLE_OPTIONS, FONT_SIZE_OPTIONS } from '../settings.svelte';

export type FocusZone =
  | 'sidebar'
  | 'topbar'
  | 'hero'
  | 'rows'
  | 'quiz'
  | 'player-bar'
  | 'overlay';

export type ContentZone = 'topbar' | 'hero' | 'rows' | 'quiz' | 'player-bar';

export interface ContentFocusSnapshot {
  zone: ContentZone;
  row: number;
  col: number;
  /** Pengaturan: kolom aktif & indeks item dalam grup segmented. */
  settingsSide?: 'left' | 'right';
  settingsItem?: number;
}

export interface NavigationConfig {
  topbarCount: number;
  heroRows: number[];
  rowCounts: number[];
  quizRows: number[];
  playerBarCount: number;
  overlayRows: number[];
  /** Jumlah item menu utama sidebar (slot mini-player berada setelah indeks ini). */
  sidebarMenuCount: number;
  /** True bila baris konten punya pill "+ Playlist" (rowSub). False untuk Pengaturan. */
  rowSubEnabled: boolean;
}

type SettingsCellKind = 'seg' | 'step' | 'toggle' | 'action';

interface SettingsCell {
  kind: SettingsCellKind;
  /** Jumlah item horizontal (hanya relevan untuk 'seg'). */
  count: number;
}

/**
 * Layout Pengaturan 2 kolom: tiap baris = SATU target fokus D-Pad.
 * 'seg' = grup tombol segmented (Profil/Gaya Font/Ukuran) — Kiri/Kanan
 * berpindah antar item dulu, baru menyeberang kolom di tepi grup.
 * 'step'/'toggle'/'action' = baris tunggal — panah menyeberang kolom,
 * Enter/OK untuk aktivasi (stepper di-cycle maju).
 */
const SETTINGS_COLS: Record<'left' | 'right', SettingsCell[]> = {
  left: [
    { kind: 'seg', count: PROFILES.length }, // Profil
    { kind: 'step', count: 1 }, // Batas Waktu Belajar
    { kind: 'toggle', count: 1 }, // Filter Konten Usia Anak
    { kind: 'step', count: 1 }, // Kualitas Visual & Sampul
    { kind: 'toggle', count: 1 }, // Putar Otomatis Antrean Berikutnya
    { kind: 'seg', count: FONT_STYLE_OPTIONS.length }, // Gaya Font
    { kind: 'seg', count: FONT_SIZE_OPTIONS.length } // Ukuran
  ],
  right: [
    { kind: 'step', count: 1 }, // Resolusi Audio
    { kind: 'step', count: 1 }, // Output Audio
    { kind: 'toggle', count: 1 }, // Efek Suara Navigasi Remote
    { kind: 'action', count: 1 }, // Uji Koneksi
    { kind: 'action', count: 1 } // Tentang ClassOS™ Family
  ]
};

class FocusManager {
  zone = $state<FocusZone>('rows');
  activeMenu = $state<MenuId>('home');

  sidebarIndex = $state(0);
  topbarCol = $state(0);

  heroRow = $state(0);
  heroCol = $state(0);

  rowIndex = $state(0);
  colIndex = $state(0);
  /** True saat fokus D-Pad berada di pill "+ Playlist" milik kartu aktif. */
  rowSub = $state(false);

  /** Pengaturan: kolom aktif ('left'|'right') dan item dalam grup segmented. */
  settingsSide = $state<'left' | 'right'>('left');
  settingsItem = $state(0);

  quizRow = $state(0);
  quizCol = $state(0);

  playerBarCol = $state(4); // Play/Pause

  overlayRow = $state(0);
  overlayCol = $state(0);

  lastContentFocus = $state<ContentFocusSnapshot>({
    zone: 'rows',
    row: 0,
    col: 0
  });

  /** Lokasi asal sebelum masuk ke 'player-bar', agar ArrowUp kembali tepat ke baris terakhir. */
  private prePlayerBarZone: 'rows' | 'quiz' = 'rows';

  /** Lokasi asal sebelum masuk ke 'overlay' (focus trap). */
  private preOverlayFocus: ContentFocusSnapshot | { zone: 'sidebar'; sidebarIndex: number } | null = null;

  private config: NavigationConfig = {
    topbarCount: 3,
    heroRows: [3],
    rowCounts: [],
    quizRows: [],
    playerBarCount: 8,
    overlayRows: [1],
    sidebarMenuCount: 6,
    rowSubEnabled: true
  };

  readonly sidebarExpanded = $derived(this.zone === 'sidebar');

  /** Padatkan hero Beranda agar dua baris pertama tetap terlihat bersama saat fokus berpindah. */
  readonly heroCompressed = $derived(
    this.activeMenu !== 'settings' &&
      ((this.zone === 'rows' && (this.rowIndex > 0 || this.activeMenu === 'home')) ||
        (this.zone === 'player-bar' && this.prePlayerBarZone === 'rows' && this.rowIndex > 0))
  );

  setConfig(partial: Partial<NavigationConfig>): void {
    this.config = { ...this.config, ...partial };
    this.clampAll();
  }

  private clampAll(): void {
    this.topbarCol = Math.max(0, Math.min(Math.max(0, this.config.topbarCount - 1), this.topbarCol));

    if (this.config.heroRows.length > 0) {
      this.heroRow = Math.max(0, Math.min(this.config.heroRows.length - 1, this.heroRow));
      const hCols = this.config.heroRows[this.heroRow] ?? 1;
      this.heroCol = Math.max(0, Math.min(Math.max(0, hCols - 1), this.heroCol));
    } else {
      this.heroRow = 0;
      this.heroCol = 0;
    }

    if (this.config.rowCounts.length > 0) {
      this.rowIndex = Math.max(0, Math.min(this.config.rowCounts.length - 1, this.rowIndex));
      const rCols = this.config.rowCounts[this.rowIndex] ?? 1;
      this.colIndex = Math.max(0, Math.min(Math.max(0, rCols - 1), this.colIndex));
    } else {
      this.rowIndex = 0;
      this.colIndex = 0;
    }

    if (this.config.quizRows.length > 0) {
      this.quizRow = Math.max(0, Math.min(this.config.quizRows.length - 1, this.quizRow));
      const qCols = this.config.quizRows[this.quizRow] ?? 1;
      this.quizCol = Math.max(0, Math.min(Math.max(0, qCols - 1), this.quizCol));
    } else {
      this.quizRow = 0;
      this.quizCol = 0;
    }

    this.playerBarCol = Math.max(
      0,
      Math.min(Math.max(0, this.config.playerBarCount - 1), this.playerBarCol)
    );
  }

  private captureSnapshot(): void {
    switch (this.zone) {
      case 'topbar':
        this.lastContentFocus = { zone: 'topbar', row: 0, col: this.topbarCol };
        break;
      case 'hero':
        this.lastContentFocus = { zone: 'hero', row: this.heroRow, col: this.heroCol };
        break;
      case 'rows':
        this.lastContentFocus = {
          zone: 'rows',
          row: this.rowIndex,
          col: this.colIndex,
          settingsSide: this.settingsSide,
          settingsItem: this.settingsItem
        };
        break;
      case 'quiz':
        this.lastContentFocus = { zone: 'quiz', row: this.quizRow, col: this.quizCol };
        break;
      case 'player-bar':
        this.lastContentFocus = { zone: 'player-bar', row: 0, col: this.playerBarCol };
        break;
    }
  }

  selectMenu(menu: MenuId, menuIndex: number, preferHero = false): void {
    this.activeMenu = menu;
    this.sidebarIndex = menuIndex;
    this.rowIndex = 0;
    this.colIndex = 0;
    this.rowSub = false;
    this.heroRow = 0;
    this.heroCol = 0;
    this.quizRow = 0;
    this.quizCol = 0;
    this.settingsSide = 'left';
    this.settingsItem = 0;
    this.prePlayerBarZone = 'rows';
    const nextZone: ContentZone =
      preferHero && this.config.heroRows.length > 0 ? 'hero' : 'rows';
    this.zone = nextZone;
    this.captureSnapshot();
  }

  enterSidebar(menuCount: number): void {
    if (this.zone !== 'sidebar' && this.zone !== 'overlay') {
      this.captureSnapshot();
    }
    this.zone = 'sidebar';
    this.sidebarIndex = Math.max(0, Math.min(menuCount - 1, this.sidebarIndex));
  }

  /** Keluar langsung dari mini-player (slot paling kanan) ke Hero/tombol utama halaman aktif. */
  exitMiniPlayerToContent(): void {
    if (this.config.heroRows.length > 0 && this.activeMenu !== 'settings') {
      this.zone = 'hero';
      this.heroRow = 0;
      this.heroCol = Math.min(this.heroCol, Math.max(0, (this.config.heroRows[0] ?? 1) - 1));
      this.clampAll();
      this.captureSnapshot();
      return;
    }
    this.exitSidebarToContent();
  }

  exitSidebarToContent(): void {
    const snap = this.lastContentFocus;
    if (snap.zone === 'topbar') {
      this.zone = 'topbar';
      this.topbarCol = snap.col;
    } else if (snap.zone === 'hero' && this.config.heroRows.length > 0) {
      this.zone = 'hero';
      this.heroRow = snap.row;
      this.heroCol = snap.col;
    } else if (snap.zone === 'quiz' && this.config.quizRows.length > 0) {
      this.zone = 'quiz';
      this.quizRow = snap.row;
      this.quizCol = snap.col;
    } else if (snap.zone === 'player-bar') {
      this.zone = 'player-bar';
      this.playerBarCol = snap.col;
    } else {
      this.zone = 'rows';
      this.rowIndex = snap.row;
      this.colIndex = snap.col;
      this.rowSub = false;
      this.settingsSide = snap.settingsSide ?? 'left';
      this.settingsItem = snap.settingsItem ?? 0;
    }
    this.clampAll();
  }

  focusTopbar(col: number): void {
    this.zone = 'topbar';
    this.topbarCol = col;
    this.clampAll();
    this.captureSnapshot();
  }

  focusHero(row: number, col: number): void {
    if (this.config.heroRows.length === 0) return;
    this.zone = 'hero';
    this.heroRow = row;
    this.heroCol = col;
    this.clampAll();
    this.captureSnapshot();
  }

  focusRowCard(row: number, col: number): void {
    this.zone = 'rows';
    this.rowIndex = row;
    this.colIndex = col;
    this.rowSub = false;
    this.prePlayerBarZone = 'rows';
    this.clampAll();
    this.captureSnapshot();
  }

  /** Fokus sel Pengaturan via hover mouse: kolom + baris + item segmented. */
  focusSettingsCell(side: 'left' | 'right', row: number, item = 0): void {
    if (this.activeMenu !== 'settings') return;
    this.zone = 'rows';
    this.settingsSide = side;
    this.rowIndex = row;
    this.settingsItem = item;
    this.rowSub = false;
    this.clampAll();
    this.captureSnapshot();
  }

  enterQuiz(quizRows: number[], row = 0, col = 0): void {
    this.config = { ...this.config, quizRows };
    this.zone = 'quiz';
    this.quizRow = row;
    this.quizCol = col;
    this.prePlayerBarZone = 'quiz';
    this.clampAll();
    this.captureSnapshot();
  }

  setQuizRows(quizRows: number[]): void {
    this.config = { ...this.config, quizRows };
    this.clampAll();
  }

  focusQuizCell(row: number, col: number): void {
    this.zone = 'quiz';
    this.quizRow = row;
    this.quizCol = col;
    this.prePlayerBarZone = 'quiz';
    this.clampAll();
    this.captureSnapshot();
  }

  exitQuizToRows(): void {
    this.config = { ...this.config, quizRows: [] };
    this.zone = 'rows';
    this.prePlayerBarZone = 'rows';
    this.clampAll();
    this.captureSnapshot();
  }

  focusPlayerBar(col: number): void {
    if (this.zone === 'quiz') this.prePlayerBarZone = 'quiz';
    else if (this.zone === 'rows') this.prePlayerBarZone = 'rows';
    this.rowSub = false;
    this.zone = 'player-bar';
    this.playerBarCol = col;
    this.clampAll();
    this.captureSnapshot();
  }

  openOverlay(overlayRows: number[], startRow = 0, startCol = 0): void {
    if (this.zone !== 'overlay') {
      this.captureSnapshot();
      this.preOverlayFocus =
        this.zone === 'sidebar'
          ? { zone: 'sidebar', sidebarIndex: this.sidebarIndex }
          : { ...this.lastContentFocus };
    }
    this.config = { ...this.config, overlayRows };
    this.rowSub = false;
    this.zone = 'overlay';
    this.overlayRow = Math.max(0, Math.min(Math.max(0, overlayRows.length - 1), startRow));
    const colLen = overlayRows[this.overlayRow] ?? 1;
    this.overlayCol = Math.max(0, Math.min(Math.max(0, colLen - 1), startCol));
  }

  setOverlayRows(overlayRows: number[], clamp = true): void {
    this.config = { ...this.config, overlayRows };
    if (clamp) {
      this.overlayRow = Math.max(0, Math.min(Math.max(0, overlayRows.length - 1), this.overlayRow));
      const colLen = overlayRows[this.overlayRow] ?? 1;
      this.overlayCol = Math.max(0, Math.min(Math.max(0, colLen - 1), this.overlayCol));
    }
  }

  focusOverlay(row: number, col: number): void {
    if (this.zone !== 'overlay') return;
    const rows = this.config.overlayRows;
    this.overlayRow = Math.max(0, Math.min(Math.max(0, rows.length - 1), row));
    const colLen = rows[this.overlayRow] ?? 1;
    this.overlayCol = Math.max(0, Math.min(Math.max(0, colLen - 1), col));
  }

  closeOverlay(): void {
    const prev = this.preOverlayFocus;
    this.preOverlayFocus = null;
    if (!prev) {
      this.zone = 'rows';
      this.clampAll();
      return;
    }
    if (prev.zone === 'sidebar') {
      this.zone = 'sidebar';
      this.sidebarIndex = prev.sidebarIndex;
      return;
    }
    this.lastContentFocus = prev;
    this.exitSidebarToContent();
  }

  move(dir: Dir, menuCount: number): void {
    switch (this.zone) {
      case 'overlay':
        this.move2D(this.config.overlayRows, 'overlay', dir, menuCount);
        break;
      case 'sidebar': {
        const npStart = this.config.sidebarMenuCount;
        const npSlot = this.sidebarIndex - npStart;
        if (dir === 'up') this.sidebarIndex = Math.max(0, this.sidebarIndex - 1);
        else if (dir === 'down') this.sidebarIndex = Math.min(menuCount - 1, this.sidebarIndex + 1);
        else if (dir === 'right') {
          // Di dalam mini-player: info(0) -> Play/Pause(1) -> Close(2) -> langsung ke konten utama (Hero),
          // tanpa harus naik ke daftar menu. Di luar mini-player: keluar ke fokus konten terakhir.
          if (npSlot >= 0 && npSlot < 2 && menuCount > npStart + 1) this.sidebarIndex += 1;
          else if (npSlot >= 2) this.exitMiniPlayerToContent();
          else if (npSlot < 0) this.exitSidebarToContent();
          // Slot tunggal (mis. profil Mode Tamu) di ujung bawah sidebar: keluar ke konten.
          else this.exitMiniPlayerToContent();
        } else if (dir === 'left') {
          if (npSlot > 0) this.sidebarIndex -= 1;
          else if (npSlot === 0) this.sidebarIndex = npStart - 1;
        }
        break;
      }
      case 'topbar':
        this.moveTopbar(dir, menuCount);
        break;
      case 'hero':
        this.moveHero(dir, menuCount);
        break;
      case 'rows':
        if (this.activeMenu === 'settings') this.moveSettings(dir, menuCount);
        else this.moveRows(dir, menuCount);
        break;
      case 'quiz':
        this.moveQuiz(dir, menuCount);
        break;
      case 'player-bar':
        this.movePlayerBar(dir, menuCount);
        break;
    }
  }

  private moveTopbar(dir: Dir, menuCount: number): void {
    if (dir === 'left') {
      if (this.topbarCol > 0) {
        this.topbarCol -= 1;
        this.captureSnapshot();
      } else {
        this.enterSidebar(menuCount);
      }
      return;
    }
    if (dir === 'right') {
      if (this.topbarCol < this.config.topbarCount - 1) {
        this.topbarCol += 1;
        this.captureSnapshot();
      }
      return;
    }
    if (dir === 'down') {
      if (this.config.quizRows.length > 0 && this.activeMenu === 'learn') {
        this.zone = 'quiz';
        this.quizRow = 0;
        this.quizCol = Math.min(this.quizCol, Math.max(0, (this.config.quizRows[0] ?? 1) - 1));
        this.captureSnapshot();
      } else if (this.config.heroRows.length > 0) {
        this.zone = 'hero';
        this.heroRow = 0;
        // Teruskan kolom TopBar agar fokus tidak melompat horizontal.
        this.heroCol = Math.min(this.topbarCol, Math.max(0, (this.config.heroRows[0] ?? 1) - 1));
        this.captureSnapshot();
      } else if (this.config.rowCounts.length > 0) {
        this.zone = 'rows';
        this.rowIndex = 0;
        this.colIndex = 0;
        this.captureSnapshot();
      }
    }
  }

  private moveHero(dir: Dir, menuCount: number): void {
    const hRows = this.config.heroRows;
    if (hRows.length === 0) return;

    const cols = hRows[this.heroRow] ?? 1;
    if (dir === 'left') {
      if (this.heroCol > 0) {
        this.heroCol -= 1;
        this.captureSnapshot();
      } else {
        this.enterSidebar(menuCount);
      }
      return;
    }
    if (dir === 'right') {
      if (this.heroCol < cols - 1) {
        this.heroCol += 1;
        this.captureSnapshot();
      }
      return;
    }
    if (dir === 'up') {
      if (this.heroRow > 0) {
        this.heroRow -= 1;
        const prevCols = hRows[this.heroRow] ?? 1;
        this.heroCol = Math.min(this.heroCol, Math.max(0, prevCols - 1));
        this.captureSnapshot();
      } else if (this.config.topbarCount > 0) {
        this.zone = 'topbar';
        this.topbarCol = Math.min(this.topbarCol, this.config.topbarCount - 1);
        this.captureSnapshot();
      }
      return;
    }
    if (dir === 'down') {
      if (this.heroRow < hRows.length - 1) {
        this.heroRow += 1;
        const nextCols = hRows[this.heroRow] ?? 1;
        this.heroCol = Math.min(this.heroCol, Math.max(0, nextCols - 1));
        this.captureSnapshot();
      } else if (this.config.rowCounts.length > 0) {
        this.zone = 'rows';
        this.rowIndex = 0;
        // Teruskan kolom Hero agar fokus turun presisi di bawah tombol yang sama.
        this.colIndex = Math.min(this.heroCol, Math.max(0, (this.config.rowCounts[0] ?? 1) - 1));
        this.prePlayerBarZone = 'rows';
        this.captureSnapshot();
      }
      // Bar bawah dihapus (W5): fokus tetap di Hero pada baris terakhir.
    }
  }

  /**
   * Navigasi Pengaturan 2 kolom deterministik (bukan jarak spasial):
   * - Atas/Bawah: baris sebelumnya/berikutnya DI KOLOM YANG SAMA.
   * - Kiri/Kanan: baris step/toggle/action langsung menyeberang kolom
   *   (Enter/OK untuk aktivasi — stepper di-cycle maju).
   *   Grup 'seg' (Profil/Gaya Font/Ukuran) dulu berjalan antar item,
   *   menyeberang kolom hanya di tepi grup.
   * - Kiri dari kolom kiri (tepi kiri layar) -> sidebar.
   * - Kanan dari kolom kanan -> tetap di tempat.
   */
  private moveSettings(dir: Dir, menuCount: number): void {
    const rows = SETTINGS_COLS[this.settingsSide];
    const r = Math.max(0, Math.min(rows.length - 1, this.rowIndex));
    const cell = rows[r];

    if (dir === 'up' || dir === 'down') {
      const next = r + (dir === 'up' ? -1 : 1);
      if (next >= 0 && next < rows.length) {
        this.rowIndex = next;
        this.settingsItem = 0;
      }
      return;
    }

    const step = dir === 'left' ? -1 : 1;

    if (cell.kind === 'seg') {
      const nextItem = this.settingsItem + step;
      if (nextItem >= 0 && nextItem < cell.count) {
        this.settingsItem = nextItem;
        return;
      }
      // Di tepi grup segmented: jatuh ke lompatan kolom di bawah.
    }

    if (step === -1) {
      if (this.settingsSide === 'left') {
        this.enterSidebar(menuCount);
      } else {
        this.crossSettingsColumn('left');
      }
      return;
    }

    if (this.settingsSide === 'right') return; // tepi kanan: tetap
    this.crossSettingsColumn('right');
  }

  /** Pindah kolom Pengaturan ke baris dengan posisi vertikal terdekat. */
  private crossSettingsColumn(target: 'left' | 'right'): void {
    const srcLen = SETTINGS_COLS[this.settingsSide].length;
    const dstLen = SETTINGS_COLS[target].length;
    const approx = Math.round((this.rowIndex * (dstLen - 1)) / Math.max(1, srcLen - 1));
    this.settingsSide = target;
    this.rowIndex = Math.max(0, Math.min(dstLen - 1, approx));
    this.settingsItem = 0;
  }

  private moveRows(dir: Dir, menuCount: number): void {
    const rCounts = this.config.rowCounts;
    const cols = rCounts[this.rowIndex] ?? 0;

    // Sub-fokus pill "+ Playlist": Bawah dari kartu masuk ke pill, Atas kembali
    // ke kartu, dan Bawah lagi melanjutkan ke baris carousel berikutnya.
    // Dinonaktifkan untuk layar tanpa pill (mis. Pengaturan) via rowSubEnabled.
    if (this.rowSub && this.config.rowSubEnabled) {
      if (dir === 'down') {
        if (this.rowIndex < rCounts.length - 1) {
          this.rowSub = false;
          this.rowIndex += 1;
          const nextCols = rCounts[this.rowIndex] ?? 1;
          this.colIndex = Math.min(this.colIndex, Math.max(0, nextCols - 1));
          this.captureSnapshot();
        }
        return;
      }
      // Atas / Kiri / Kanan: kembali ke kartu utama lebih dulu.
      this.rowSub = false;
      if (dir === 'left') {
        if (this.colIndex === 0) this.enterSidebar(menuCount);
        else this.colIndex -= 1;
      } else if (dir === 'right' && this.colIndex < cols - 1) {
        this.colIndex += 1;
      }
      this.captureSnapshot();
      return;
    }

    if (dir === 'left') {
      if (this.colIndex > 0) {
        this.colIndex -= 1;
        this.captureSnapshot();
      } else {
        this.enterSidebar(menuCount);
      }
      return;
    }

    if (dir === 'right') {
      if (this.colIndex < cols - 1) {
        this.colIndex += 1;
        this.captureSnapshot();
      }
      return;
    }

    if (dir === 'up') {
      if (this.rowIndex > 0) {
        this.rowIndex -= 1;
        const prevCols = rCounts[this.rowIndex] ?? 1;
        this.colIndex = Math.min(this.colIndex, Math.max(0, prevCols - 1));
        this.captureSnapshot();
      } else if (this.config.heroRows.length > 0) {
        this.zone = 'hero';
        this.heroRow = this.config.heroRows.length - 1;
        const hCols = this.config.heroRows[this.heroRow] ?? 1;
        // Teruskan kolom kartu → fokus naik presisi ke tombol hero di kolom sama.
        this.heroCol = Math.min(this.colIndex, Math.max(0, hCols - 1));
        this.captureSnapshot();
      } else if (this.config.topbarCount > 0) {
        this.zone = 'topbar';
        this.topbarCol = Math.min(this.topbarCol, this.config.topbarCount - 1);
        this.captureSnapshot();
      }
      return;
    }

    if (dir === 'down') {
      if (this.config.rowSubEnabled) {
        // Kartu aktif -> fokus pill "+ Playlist" milik kartu tersebut, termasuk
        // saat kartu berada di baris carousel terakhir.
        this.rowSub = true;
      } else if (this.rowIndex < rCounts.length - 1) {
        // Layar tanpa pill (Pengaturan): turun langsung ke baris berikutnya.
        this.rowIndex += 1;
        const nextCols = rCounts[this.rowIndex] ?? 1;
        this.colIndex = Math.min(this.colIndex, Math.max(0, nextCols - 1));
      }
      this.captureSnapshot();
    }
  }

  private moveQuiz(dir: Dir, menuCount: number): void {
    const qRows = this.config.quizRows;
    if (qRows.length === 0) return;

    const cols = qRows[this.quizRow] ?? 1;
    if (dir === 'left') {
      if (this.quizCol > 0) {
        this.quizCol -= 1;
        this.captureSnapshot();
      } else {
        this.enterSidebar(menuCount);
      }
      return;
    }
    if (dir === 'right') {
      if (this.quizCol < cols - 1) {
        this.quizCol += 1;
        this.captureSnapshot();
      }
      return;
    }
    if (dir === 'up') {
      if (this.quizRow > 0) {
        this.quizRow -= 1;
        const prevCols = qRows[this.quizRow] ?? 1;
        this.quizCol = Math.min(this.quizCol, Math.max(0, prevCols - 1));
        this.captureSnapshot();
      } else if (this.config.topbarCount > 0) {
        this.zone = 'topbar';
        this.topbarCol = Math.min(this.topbarCol, this.config.topbarCount - 1);
        this.captureSnapshot();
      }
      return;
    }
    if (dir === 'down') {
      if (this.quizRow < qRows.length - 1) {
        this.quizRow += 1;
        const nextCols = qRows[this.quizRow] ?? 1;
        this.quizCol = Math.min(this.quizCol, Math.max(0, nextCols - 1));
        this.captureSnapshot();
      }
      // Bar bawah dihapus (W5): fokus tetap di baris terakhir.
    }
  }

  private movePlayerBar(dir: Dir, menuCount: number): void {
    if (dir === 'left') {
      if (this.playerBarCol > 0) {
        this.playerBarCol -= 1;
        this.captureSnapshot();
      } else {
        this.enterSidebar(menuCount);
      }
      return;
    }
    if (dir === 'right') {
      if (this.playerBarCol < this.config.playerBarCount - 1) {
        this.playerBarCol += 1;
        this.captureSnapshot();
      }
      return;
    }
    if (dir === 'up') {
      if (this.prePlayerBarZone === 'quiz' && this.config.quizRows.length > 0) {
        this.zone = 'quiz';
        this.quizRow = Math.max(0, this.config.quizRows.length - 1);
        this.clampAll();
        this.captureSnapshot();
      } else if (this.config.rowCounts.length > 0) {
        this.zone = 'rows';
        this.rowIndex = Math.max(0, Math.min(this.config.rowCounts.length - 1, this.rowIndex));
        this.clampAll();
        this.captureSnapshot();
      } else if (this.config.heroRows.length > 0) {
        this.zone = 'hero';
        this.clampAll();
        this.captureSnapshot();
      }
    }
  }

  private move2D(rows: number[], target: 'overlay', _dir: Dir, _menuCount: number): void {
    if (rows.length === 0 || target !== 'overlay') return;
    const cols = rows[this.overlayRow] ?? 1;
    if (_dir === 'left') {
      if (this.overlayCol > 0) this.overlayCol -= 1;
    } else if (_dir === 'right') {
      if (this.overlayCol < cols - 1) this.overlayCol += 1;
    } else if (_dir === 'up') {
      if (this.overlayRow > 0) {
        this.overlayRow -= 1;
        const prevCols = rows[this.overlayRow] ?? 1;
        this.overlayCol = Math.min(this.overlayCol, Math.max(0, prevCols - 1));
      }
    } else if (_dir === 'down') {
      if (this.overlayRow < rows.length - 1) {
        this.overlayRow += 1;
        const nextCols = rows[this.overlayRow] ?? 1;
        this.overlayCol = Math.min(this.overlayCol, Math.max(0, nextCols - 1));
      }
    }
  }
}

export const focusManager = new FocusManager();
