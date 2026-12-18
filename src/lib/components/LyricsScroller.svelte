<script lang="ts">
  import { onMount } from 'svelte';

  interface Cue {
    at: number;
    text: string;
  }

  interface Props {
    /** Lirik dengan timestamp (detik) untuk sinkronisasi. */
    cues: Cue[];
    /** Posisi putar saat ini (detik). */
    time: number;
    /** Status putar; saat dijeda, lirik tidak berjalan. */
    playing: boolean;
    /** Tinggi wadah lirik (px) — dipakai untuk menghitung baris yang terlihat. */
    height?: number;
    /** Isi tinggi wadah induk (100%) alih-alih `height` px tetap. */
    fill?: boolean;
  }
  let { cues, time, playing, height = 168, fill = false }: Props = $props();

  const LINE_H = 40; // 26px teks × 1.54 — harus sama dengan CSS .line

  let viewport = $state<HTMLDivElement | null>(null);
  /** Tinggi aktual wadah (untuk mode fill); 0 = belum terukur. */
  let viewportH = $state(0);
  const boxH = $derived(viewportH > 0 ? viewportH : height);

  /** Indeks baris aktif: cue terakhir dengan at <= time. */
  let activeIndex = $derived.by(() => {
    let idx = -1;
    for (let i = 0; i < cues.length; i += 1) {
      if (cues[i].at <= time) idx = i;
      else break;
    }
    return idx;
  });

  /** Baris pertama yang terlihat: jaga baris aktif di tengah wadah. */
  let firstVisible = $derived.by(() => {
    const visible = Math.max(1, Math.floor(boxH / LINE_H));
    const start = activeIndex - Math.floor(visible / 2);
    return Math.max(0, Math.min(start, Math.max(0, cues.length - visible)));
  });

  let visible = $derived(cues.slice(firstVisible, firstVisible + Math.max(1, Math.ceil(boxH / LINE_H))));

  // Sinkronisasi: hanya menggeser kontainer (transform), tanpa layout ulang / scroll.
  $effect(() => {
    void playing;
    void firstVisible;
  });

  function cueAt(t: number): string {
    let text = '';
    for (const c of cues) {
      if (c.at <= t) text = c.text;
      else break;
    }
    return text;
  }

  onMount(() => {
    // Waktu tetap berasal dari pemutar (satu sumber kebenaran);
    // ResizeObserver hanya mengukur tinggi wadah untuk mode fill.
    if (!viewport || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const h = entries[0]?.contentRect.height ?? 0;
      if (h > 0) viewportH = h;
    });
    ro.observe(viewport);
    return () => ro.disconnect();
  });
</script>

<div class="lyrics" bind:this={viewport} style:height={fill ? '100%' : `${height}px`}>
  {#if cues.length === 0}
    <span class="empty">Lirik belum tersedia untuk lagu ini.</span>
  {:else}
    <div class="track" style:transform={`translateY(-${firstVisible * LINE_H}px)`}>
      {#each visible as cue, i (firstVisible + i)}
        <div class="line" class:active={firstVisible + i === activeIndex}>{cue.text}</div>
      {/each}
    </div>
  {/if}
  <span class="sr" aria-live="off">{cueAt(time)}</span>
</div>

<style>
  .lyrics {
    position: relative;
    overflow: hidden; /* tidak pernah meluap keluar wadah */
    border-radius: 16px;
    padding: 0 8px;
    background: rgba(8, 13, 36, 0.42);
    border: 2px solid rgba(255, 255, 255, 0.12);
  }
  .track {
    will-change: transform;
    transition: transform 320ms ease-out;
  }
  .line {
    height: 40px; /* LINE_H */
    display: flex;
    align-items: center;
    font-size: 1.625rem;
    line-height: 1.54;
    font-weight: 600;
    color: rgba(255, 255, 255, 0.5);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    transition: color 200ms ease-out;
  }
  .line.active {
    font-weight: 800;
    color: #ffffff;
  }
  .empty {
    display: grid;
    height: 100%;
    place-items: center;
    font-size: 1.25rem;
    font-weight: 600;
    color: var(--muted);
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
  }
</style>