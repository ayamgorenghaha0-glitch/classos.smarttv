import type { ActionReturn } from 'svelte/action';
import type { Zone } from '../types';
import { nav, type FocusEntry } from './nav.svelte';

export interface FocusableOptions {
  zone?: Zone;
  /** Alias untuk zone (dipakai oleh modal/scope khusus seperti 'expanded-media'). */
  scope?: Zone;
  /** Urutan dalam zona (kiri->kanan / atas->bawah), mulai dari 0. */
  index?: number;
  /** Koordinat baris & kolom eksplisit untuk navigasi 2D. */
  row?: number;
  col?: number;
  onSelect?: () => void;
}

function resolveZone(opts: FocusableOptions): Zone {
  return opts.scope ?? opts.zone ?? 'content';
}

function resolveIndex(opts: FocusableOptions): number {
  return opts.index ?? (opts.row ?? 0) * 100 + (opts.col ?? 0);
}

/**
 * Svelte action: daftarkan elemen ke sistem navigasi D-Pad.
 * Catatan: jangan pakai `class={...}` dinamis pada elemen ini (akan menimpa `.is-focused`);
 * gunakan `class:nama={kondisi}`.
 */
export function focusable(node: HTMLElement, options: FocusableOptions): ActionReturn<FocusableOptions> {
  node.classList.add('focusable');
  node.setAttribute('tabindex', '-1');

  const entry: FocusEntry = {
    el: node,
    zone: resolveZone(options),
    index: resolveIndex(options),
    row: options.row,
    col: options.col,
    onSelect: options.onSelect
  };
  let unregister = nav.register(entry);

  // Abaikan klik yang berasal dari sub-item bertanda [data-nav-stop] LAIN di dalam
  // node ini (mis. pill +Playlist di dalam kartu) — handler Svelte `onclick`
  // didelegasikan ke root sehingga stopPropagation-nya terlambat untuk listener
  // native ini. Klik pada node itu sendiri (bila node = sub-item) tetap diproses.
  const onClick = (e: MouseEvent) => {
    const t = e.target as Element | null;
    const stop = t?.closest?.('[data-nav-stop]') ?? null;
    if (stop && stop !== node && node.contains(stop)) return;
    nav.activate(entry);
  };
  node.addEventListener('click', onClick);

  return {
    update(next) {
      const nextZone = resolveZone(next);
      const nextIndex = resolveIndex(next);
      entry.row = next.row;
      entry.col = next.col;
      entry.onSelect = next.onSelect;
      if (nextZone !== entry.zone) {
        unregister();
        entry.zone = nextZone;
        entry.index = nextIndex;
        unregister = nav.register(entry);
      } else {
        entry.index = nextIndex;
        nav.resort(entry.zone);
      }
    },
    destroy() {
      node.removeEventListener('click', onClick);
      unregister();
      node.classList.remove('focusable', 'is-focused');
    }
  };
}
