<script lang="ts">
  import MediaCard from './MediaCard.svelte';
  import type { ContentRowData, MediaItem } from '../types';

  interface Props {
    row: ContentRowData;
    rowIdx: number;
    isRowActive: boolean;
    focusedCol: number;
    /** Fokus D-Pad sedang di pill "+ Playlist" milik kartu aktif. */
    subFocused?: boolean;
    /** Beranda saja: batasi ke N kartu (6). Tanpa prop ini = full vertical grid (semua item). */
    maxItems?: number;
    isSaved: (id: string) => boolean;
    onSelectCard: (item: MediaItem, rowItems: MediaItem[]) => void;
    onTogglePlaylist: (item: MediaItem) => void;
    onFocusCard: (rowIdx: number, colIdx: number) => void;
  }
  let {
    row,
    rowIdx,
    isRowActive,
    focusedCol,
    subFocused = false,
    maxItems,
    isSaved,
    onSelectCard,
    onTogglePlaylist,
    onFocusCard
  }: Props = $props();

  // Beranda (maxItems=6): maks 6 kartu 1 baris. Halaman penuh: seluruh item, grid vertikal multi-baris.
  const visibleItems = $derived(maxItems !== undefined ? row.items.slice(0, maxItems) : row.items);
  const fullGrid = $derived(maxItems === undefined);

  let sectionEl = $state<HTMLElement | null>(null);
  // D-Pad vertikal di full-grid: scroll kartu fokus ke viewport tanpa menggeser scrollLeft.
  $effect(() => {
    if (!fullGrid || !isRowActive) return;
    void focusedCol;
    const target = sectionEl?.querySelector<HTMLElement>('.card.focused');
    if (!target) return;
    const lefts: { el: Element; left: number }[] = [];
    for (let p: Element | null = target.parentElement; p; p = p.parentElement) {
      if (p.scrollLeft !== 0) lefts.push({ el: p, left: p.scrollLeft });
    }
    target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    for (const { el, left } of lefts) el.scrollLeft = left;
  });
</script>

<section bind:this={sectionEl} class="swimlane" class:active={isRowActive} aria-label={row.title}>
  {#if row.title}
    <div class="lane-head">
      <h2>{row.title}</h2>
      {#if row.subtitle}
        <span class="sub">{row.subtitle}</span>
      {/if}
      <span class="count-badge">{row.items.length} konten</span>
    </div>
  {/if}

  <div class="lane-grid" class:full-grid={fullGrid}>
    {#each visibleItems as item, colIdx (item.id)}
      <MediaCard
        {item}
        focused={isRowActive && focusedCol === colIdx}
        subFocused={subFocused && focusedCol === colIdx}
        isLeftEdge={colIdx === 0}
        saved={isSaved(item.id)}
        onSelect={() => onSelectCard(item, visibleItems)}
        onTogglePlaylist={onTogglePlaylist}
        onFocusMouse={() => onFocusCard(rowIdx, colIdx)}
      />
    {/each}
  </div>
</section>

<style>
  .swimlane {
    display: flex;
    flex-direction: column;
    gap: 12px;
    flex-shrink: 0;
  }

  .lane-head {
    display: flex;
    align-items: baseline;
    gap: 14px;
  }

  .lane-head h2 {
    font-size: 1.3125rem;
    font-weight: 800;
    color: rgba(243, 245, 255, 0.85);
    letter-spacing: -0.2px;
    transition: color 150ms ease-out;
  }

  .swimlane.active .lane-head h2 {
    color: var(--text);
  }

  .sub {
    font-size: 0.875rem;
    font-weight: 600;
    color: var(--muted);
  }

  .count-badge {
    margin-left: auto;
    padding: 3px 12px;
    border-radius: 999px;
    font-size: 0.8125rem;
    font-weight: 700;
    color: var(--muted);
    background: rgba(255, 255, 255, 0.08);
    border: 1px solid rgba(255, 255, 255, 0.14);
    white-space: nowrap;
  }

  .lane-grid {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 16px;
    padding: 10px 0 12px;
    margin: -10px 0 -12px;
    overflow: visible;
    max-width: 100%;
  }

  .lane-grid.full-grid {
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 18px;
  }
</style>
