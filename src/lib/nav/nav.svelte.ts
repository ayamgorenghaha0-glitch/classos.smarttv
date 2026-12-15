import type { Dir, Zone } from '../types';

export interface FocusEntry {
  el: HTMLElement;
  zone: Zone;
  index: number;
  row?: number;
  col?: number;
  onSelect?: () => void;
}

const FOCUS_CLASS = 'is-focused';
/** Urutan vertikal zona di area kanan (header di atas). */
const VERTICAL: Zone[] = ['header', 'hero', 'saved', 'category', 'tabs', 'news', 'playlist', 'content', 'settings', 'player'];
const MAIN: Zone[] = ['hero', 'saved', 'category', 'tabs', 'news', 'playlist', 'content', 'settings'];

class NavStore {
  /** Posisi fokus saat ini (reaktif, untuk UI bila perlu). */
  current = $state<{ zone: Zone; index: number } | null>(null);
  /** Jika terisi, navigasi hanya boleh di zona ini (mis. modal). */
  locked = $state<Zone | null>(null);

  private registry = new Map<Zone, FocusEntry[]>();
  private currentEntry: FocusEntry | null = null;
  private lastMain: Zone = 'category';
  /** Indeks terakhir per zona -> dipulihkan saat kembali ke zona itu. */
  private last: Record<Zone, number> = {
    header: 0,
    sidebar: 0,
    hero: 1,
    category: 0,
    tabs: 0,
    player: 0,
    'expanded-media': 0,
    news: 0,
    playlist: 0,
    saved: 0,
    content: 0,
    settings: 0,
    modal: 0,
    detail: 0,
    learn: 0,
    sim: 0
  };

  // ---------- registrasi (dipakai action `focusable`) ----------
  register(entry: FocusEntry): () => void {
    const list = this.registry.get(entry.zone) ?? [];
    list.push(entry);
    list.sort((a, b) => a.index - b.index);
    this.registry.set(entry.zone, list);
    return () => this.unregister(entry);
  }

  resort(zone: Zone): void {
    this.registry.get(zone)?.sort((a, b) => a.index - b.index);
  }

  private unregister(entry: FocusEntry): void {
    const list = this.registry.get(entry.zone);
    if (list) {
      const i = list.indexOf(entry);
      if (i >= 0) list.splice(i, 1);
    }
    if (this.currentEntry === entry) {
      this.currentEntry = null;
      this.current = null;
    }
  }

  // ---------- fokus ----------
  private items(zone: Zone): FocusEntry[] {
    return this.registry.get(zone) ?? [];
  }

  /**
   * Auto-scroll gaya PlayStation pada kontainer `.main`:
   * - Elemen di baris teratas (`top < 260`) selalu me-reset scroll ke `0` agar header tampil utuh.
   * - Elemen di tengah/bawah diposisikan di area aman dengan jarak minimal `110px` dari tepi bawah.
   */
  private scrollToSafeArea(el: HTMLElement, zone: Zone): void {
    const scrollContainer = el.closest('main.main') as HTMLElement | null;
    if (!scrollContainer) return;

    const cRect = scrollContainer.getBoundingClientRect();
    const eRect = el.getBoundingClientRect();
    const scaleFactor = cRect.height / scrollContainer.clientHeight || 1;
    const elTopInContent = scrollContainer.scrollTop + (eRect.top - cRect.top) / scaleFactor;
    const elBottomInContent = elTopInContent + eRect.height / scaleFactor;

    if (elTopInContent < 260 || zone === 'hero') {
      scrollContainer.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const viewH = scrollContainer.clientHeight;
    const SAFE_TOP = 28;
    const SAFE_BOTTOM = 110;
    const visibleTop = scrollContainer.scrollTop + SAFE_TOP;
    const visibleBottom = scrollContainer.scrollTop + viewH - SAFE_BOTTOM;

    if (elBottomInContent > visibleBottom) {
      const targetScrollTop = Math.max(0, elBottomInContent - (viewH - SAFE_BOTTOM));
      scrollContainer.scrollTo({ top: targetScrollTop, behavior: 'smooth' });
    } else if (elTopInContent < visibleTop) {
      const targetScrollTop = Math.max(0, elTopInContent - SAFE_TOP);
      scrollContainer.scrollTo({ top: targetScrollTop, behavior: 'smooth' });
    }
  }

  /** Zona yang tidak perlu auto-scroll (di luar `.main` atau overlay tetap). */
  private static readonly NO_SCROLL = new Set<Zone>([
    'sidebar',
    'header',
    'player',
    'expanded-media',
    'modal',
    'detail',
    'learn',
    'sim'
  ]);

  private setEntry(entry: FocusEntry): void {
    this.currentEntry?.el.classList.remove(FOCUS_CLASS);
    entry.el.classList.add(FOCUS_CLASS);
    try {
      entry.el.focus({ preventScroll: true });
    } catch {
      /* elemen tidak bisa fokus: abaikan */
    }
    if (!NavStore.NO_SCROLL.has(entry.zone)) {
      if (entry.el.closest('main.main')) {
        this.scrollToSafeArea(entry.el, entry.zone);
      } else {
        // Di luar kontainer `.main`: JANGAN scrollIntoView — memicu scrollLeft parent & menggeser halaman.
      }
    }
    const pos = this.items(entry.zone).indexOf(entry);
    this.currentEntry = entry;
    this.current = { zone: entry.zone, index: pos };
    // Jangan hafal posisi sub-item (pill +Playlist): saat kembali ke zona,
    // fokus selalu mendarat di kartu — pill dijangkau via Bawah/P.
    if (!this.isSub(entry)) this.last[entry.zone] = pos;
    if (MAIN.includes(entry.zone)) this.lastMain = entry.zone;
  }

  focus(zone: Zone, index?: number): boolean {
    const list = this.items(zone);
    if (list.length === 0) return false;
    const want = index ?? this.last[zone];
    const i = Math.max(0, Math.min(list.length - 1, want));
    this.setEntry(list[i]);
    return true;
  }

  /** Fokus ke elemen berdasarkan koordinat `row` & `col` pada zona 2D. */
  focusCoord(zone: Zone, row: number, col: number): boolean {
    const list = this.items(zone);
    const found = list.find((c) => c.row === row && c.col === col);
    if (found) {
      this.setEntry(found);
      return true;
    }
    return this.focus(zone, 0);
  }

  /** Masuk ke zona utama; halaman Pengaturan selalu mulai dari item pertama. */
  private enter(zone: Zone): boolean {
    return this.focus(zone, zone === 'settings' ? 0 : undefined);
  }

  private focusMain(): void {
    if (this.enter(this.lastMain)) return;
    for (const z of MAIN) if (this.enter(z)) return;
    this.focus('sidebar');
  }

  /** Ingat indeks sidebar yang dituju saat fokus kembali dari konten (= menu aktif). */
  remember(zone: Zone, index: number): void {
    this.last[zone] = index;
  }

  /** Sub-item (mis. pill +Playlist) ditandai atribut `data-nav-stop`. */
  private isSub(entry: FocusEntry): boolean {
    return entry.el.hasAttribute('data-nav-stop');
  }

  /**
   * Navigasi spasial 2D: pilih kandidat terdekat yang secara visual sejajar
   * pada arah `dir`. Sub-item (`data-nav-stop`) dilewati — mereka dijangkau
   * lewat logika khusus (Down dari kartu / shortcut P).
   */
  private findSpatial(from: FocusEntry, list: FocusEntry[], dir: Dir): FocusEntry | null {
    const a = from.el.getBoundingClientRect();
    const ax = a.left + a.width / 2;
    const ay = a.top + a.height / 2;
    let best: FocusEntry | null = null;
    let bestScore = Infinity;
    for (const c of list) {
      if (c === from || !c.el.isConnected || this.isSub(c)) continue;
      const r = c.el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue; // tersembunyi / display:none
      const dx = r.left + r.width / 2 - ax;
      const dy = r.top + r.height / 2 - ay;
      const primary = dir === 'left' ? -dx : dir === 'right' ? dx : dir === 'up' ? -dy : dy;
      if (primary <= 4) continue;
      const cross = dir === 'left' || dir === 'right' ? Math.abs(dy) : Math.abs(dx);
      const score = primary + cross * 3;
      if (score < bestScore) {
        bestScore = score;
        best = c;
      }
    }
    return best;
  }

  /** Pill +Playlist yang berada DI DALAM kartu `entry` (pusatnya termuat rect kartu). */
  private subOf(entry: FocusEntry, list: FocusEntry[]): FocusEntry | null {
    const r = entry.el.getBoundingClientRect();
    let best: FocusEntry | null = null;
    let bestDist = Infinity;
    for (const c of list) {
      if (c === entry || !this.isSub(c) || !c.el.isConnected) continue;
      const cr = c.el.getBoundingClientRect();
      const cx = cr.left + cr.width / 2;
      const cy = cr.top + cr.height / 2;
      if (cx < r.left - 6 || cx > r.right + 6 || cy < r.top - 6 || cy > r.bottom + 6) continue;
      const d = Math.hypot(cx - (r.left + r.width / 2), cy - (r.top + r.height / 2));
      if (d < bestDist) {
        bestDist = d;
        best = c;
      }
    }
    // Fallback konvensi index: pill selalu index kartu + 0.5 — menangani pill yang
    // secara geometris bukan descendant kartu (mis. pill lagu di SpotlightRow).
    if (!best) {
      best =
        list.find((c) => this.isSub(c) && Math.abs(c.index - (entry.index + 0.5)) < 0.01) ??
        null;
    }
    return best;
  }

  /** Kartu induk yang memuat sub-item `entry` (untuk Atas dari pill -> kembali ke kartu). */
  private parentOf(entry: FocusEntry, list: FocusEntry[]): FocusEntry | null {
    const r = entry.el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    let best: FocusEntry | null = null;
    let bestDist = Infinity;
    for (const c of list) {
      if (c === entry || this.isSub(c) || !c.el.isConnected) continue;
      const cr = c.el.getBoundingClientRect();
      if (cr.width < 2 || cr.height < 2) continue;
      if (cx < cr.left - 4 || cx > cr.right + 4 || cy < cr.top - 4 || cy > cr.bottom + 4) continue;
      const d = Math.abs(cr.left - r.left) + Math.abs(cr.top - r.top);
      if (d < bestDist) {
        bestDist = d;
        best = c;
      }
    }
    // Fallback konvensi index: pill index i+0.5 -> induk di index i.
    if (!best) {
      best =
        list.find(
          (c) =>
            !this.isSub(c) &&
            c.el.isConnected &&
            Math.abs(entry.index - (c.index + 0.5)) < 0.01
        ) ?? null;
    }
    return best;
  }

  /** Shortcut 'P': sorot pill +Playlist milik kartu yang sedang fokus. */
  focusSub(): void {
    const entry = this.currentEntry;
    if (!entry || !entry.el.isConnected || this.isSub(entry)) return;
    const pill = this.subOf(entry, this.items(entry.zone));
    if (pill) this.setEntry(pill);
  }

  /** Dipanggil saat belum ada fokus valid. */
  ensureFocus(): void {
    this.focusMain();
  }

  private step(list: FocusEntry[], pos: number, delta: number): void {
    const next = list[pos + delta];
    if (next) this.setEntry(next);
  }

  private vertical(zone: Zone, delta: 1 | -1): void {
    let i = VERTICAL.indexOf(zone) + delta;
    while (i >= 0 && i < VERTICAL.length) {
      if (this.focus(VERTICAL[i])) return;
      i += delta;
    }
  }

  /** Navigasi grid 2D berbasis `row` dan `col` eksplisit. */
  private moveGrid2D(list: FocusEntry[], entry: FocusEntry, dir: Dir): boolean {
    const curRow = entry.row ?? 0;
    const curCol = entry.col ?? 0;
    if (dir === 'left' || dir === 'right') {
      const sameRow = list
        .filter((c) => (c.row ?? 0) === curRow)
        .sort((a, b) => (a.col ?? 0) - (b.col ?? 0));
      const idx = sameRow.indexOf(entry);
      const next = sameRow[idx + (dir === 'left' ? -1 : 1)];
      if (next) {
        this.setEntry(next);
        return true;
      }
      return false;
    }

    const rows = Array.from(new Set(list.map((c) => c.row ?? 0))).sort((a, b) => a - b);
    const rIdx = rows.indexOf(curRow);
    const nextRow = rows[rIdx + (dir === 'up' ? -1 : 1)];
    if (nextRow === undefined) return false;
    const candidates = list.filter((c) => (c.row ?? 0) === nextRow);
    if (candidates.length === 0) return false;
    let best = candidates[0];
    let bestDist = Math.abs((best.col ?? 0) - curCol);
    for (const c of candidates) {
      const dist = Math.abs((c.col ?? 0) - curCol);
      if (dist < bestDist) {
        bestDist = dist;
        best = c;
      }
    }
    this.setEntry(best);
    return true;
  }

  // ---------- input ----------
  move(dir: Dir): void {
    const entry = this.currentEntry;
    if (!entry || !entry.el.isConnected) {
      this.ensureFocus();
      return;
    }
    const list = this.items(entry.zone);
    const pos = list.indexOf(entry);

    if (this.locked) {
      // Focus trap: hanya boleh bergerak di dalam zona terkunci (modal).
      if (entry.zone === this.locked) {
        if (entry.row !== undefined || entry.col !== undefined) {
          this.moveGrid2D(list, entry, dir);
        } else {
          const next = this.findSpatial(entry, list, dir);
          if (next) this.setEntry(next);
          else if (dir === 'left' || dir === 'right') this.step(list, pos, dir === 'left' ? -1 : 1);
        }
      }
      return;
    }

    const sub = this.isSub(entry);

    switch (entry.zone) {
      case 'sidebar':
        if (dir === 'up') this.step(list, pos, -1);
        else if (dir === 'down') this.step(list, pos, 1);
        else if (dir === 'right') this.focusMain();
        return;

      case 'header':
        if (dir === 'left') this.step(list, pos, -1);
        else if (dir === 'right') this.step(list, pos, 1);
        else if (dir === 'down') this.vertical('header', 1);
        return;

      case 'settings': {
        const next = this.findSpatial(entry, list, dir);
        if (next) this.setEntry(next);
        else if (dir === 'left') this.focus('sidebar'); // kembali ke menu aktif
        else if (dir === 'up') this.vertical('settings', -1);
        else if (dir === 'down') this.vertical('settings', 1);
        return;
      }

      case 'player':
        if (dir === 'left') {
          if (pos > 0) this.step(list, pos, -1);
          else this.focus('sidebar');
        } else if (dir === 'right') {
          // Elemen paling kanan mini-player -> langsung ke konten utama (tanpa ke daftar menu).
          if (pos < list.length - 1) this.step(list, pos, 1);
          else this.focusMain();
        } else if (dir === 'up') this.focusMain();
        return;

      case 'detail': {
        // Detail (StikerNews / Lagu / cerita): hanya satu kolom aksi.
        if (dir === 'up' || dir === 'down') this.step(list, pos, dir === 'up' ? -1 : 1);
        else if (dir === 'left') this.closeDetail();
        return;
      }

      default:
        // Zona konten utama: navigasi spasial 2D ke elemen terdekat yang sejajar visual.
        // Down dari kartu -> pill +Playlist di dalamnya; Up dari pill -> kembali ke kartu.
        if (dir === 'up' && sub) {
          const parent = this.parentOf(entry, list);
          if (parent) {
            this.setEntry(parent);
            return;
          }
        } else if (dir === 'down' && !sub) {
          const pill = this.subOf(entry, list);
          if (pill) {
            this.setEntry(pill);
            return;
          }
        }
        const next = this.findSpatial(entry, list, dir);
        if (next) {
          this.setEntry(next);
          return;
        }
        // Tepi zona: Kiri -> Sidebar; Atas/Bawah -> zona vertikal tetangga.
        if (dir === 'left') this.focus('sidebar');
        else if (dir === 'up' || dir === 'down') this.vertical(entry.zone, dir === 'up' ? -1 : 1);
    }
  }

  select(): void {
    this.currentEntry?.onSelect?.();
  }

  /** Dipakai klik mouse (opsional). */
  activate(entry: FocusEntry): void {
    if (this.locked && entry.zone !== this.locked) return;
    this.setEntry(entry);
    entry.onSelect?.();
  }

  // ---------- detail (overlay konten) ----------
  private detailReturn: FocusEntry | null = null;

  get hasDetail(): boolean {
    return this.detailReturn !== null;
  }

  /**
   * Buka detail: arsipkan fokus halaman, kunci navigasi ke zona `detail`.
   * Indeks terakhir per zona disimpan agar kembali ke kartu yang sama.
   */
  openDetail(focusIndex = 0): void {
    if (this.detailReturn) return;
    this.detailReturn = this.currentEntry;
    // Zona halaman tetap terdaftar: `locked` sudah mencegah fokus bocor ke belakang detail,
    // dan semua item harus tetap bisa dinavigasi begitu detail ditutup.
    this.locked = 'detail';
    this.focus('detail', focusIndex);
  }

  /** Tutup detail: pulihkan kartu asal (atau fokus utama bila sudah hilang). */
  closeDetail(): void {
    if (!this.detailReturn) return;
    const back = this.detailReturn;
    this.detailReturn = null;
    this.locked = null;
    if (back.el.isConnected) this.setEntry(back);
    else this.focusMain();
  }

  // ---------- modal / layer ----------
  lock(zone: Zone): void {
    this.locked = zone;
  }
  unlock(): void {
    this.locked = null;
  }
  snapshot(): FocusEntry | null {
    return this.currentEntry;
  }
  restore(entry: FocusEntry | null): void {
    if (entry && entry.el.isConnected) this.setEntry(entry);
    else this.ensureFocus();
  }
}

export const nav = new NavStore();
