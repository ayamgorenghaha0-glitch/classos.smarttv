<script lang="ts">
  import Icon from './Icon.svelte';
  import SectionHead from './SectionHead.svelte';
  import SavePlaylistButton from './SavePlaylistButton.svelte';
  import { focusable } from '../nav/focusable';
  import { simFeatured, simItems, simPopular, simBeginner } from '../data/menuContent';
  import type { SimItem } from '../data/menuContent';
  import { toSavedItem } from '../stores/playlist.svelte';

  interface Props {
    onaction: (message: string) => void;
    onselect: (sim: SimItem) => void;
  }
  let { onaction, onselect }: Props = $props();

  function start(sim: SimItem): void {
    onselect(sim);
  }

  /** Item Playlist Saya untuk sebuah simulasi (durasi dari label "±N mnt"). */
  function simSaved(sim: SimItem) {
    const mins = Number(sim.minutes.replace(/[^\d.]/g, '')) || 5;
    return toSavedItem({
      id: `sim-${sim.id}`,
      title: sim.title,
      category: 'Proyek & Eksplorasi',
      durationSec: Math.round(mins * 60),
      duration: sim.minutes,
      icon: sim.icon,
      gradient: sim.gradient,
      description: `Simulasi interaktif "${sim.title}". ${sim.desc} Panduan kontrol: ${sim.controls}`
    });
  }
</script>

<section class="view">
  <header class="vhead">
    <div class="vt">
      <h1><Icon name="rocket" size={42} /> Proyek & Eksplorasi</h1>
      <p>Simulasi visual interaktif langsung di TV — kendalikan hanya dengan D-Pad.</p>
    </div>
    <span class="chip-free"><Icon name="dpad" size={22} strokeWidth={1.6} /> Tanpa Alat Fisik</span>
  </header>

  <div class="herorow">
    <button
      class="featured"
      style:background={simFeatured.gradient}
      use:focusable={{ zone: 'hero', index: 0, onSelect: () => start(simFeatured) }}
    >
      <span class="ficon"><Icon name={simFeatured.icon} size={88} strokeWidth={1.3} /></span>
      <span class="fcopy">
        <span class="fbadge"><Icon name="star" size={18} /> Simulasi Unggulan</span>
        <strong>{simFeatured.title}</strong>
        <span class="fdesc">{simFeatured.desc}</span>
        <span class="fctrl"><Icon name="dpad" size={22} strokeWidth={1.6} /> {simFeatured.controls} · {simFeatured.minutes}</span>
      </span>
      <span class="fstart"><Icon name="play" size={22} /> Mulai Simulasi TV</span>
    </button>
  </div>

  <div class="block">
    <SectionHead icon="atom" title="Semua Simulasi" sub="Pilih dunia untuk dieksplorasi" tone="#5eead4" />
    <div class="grid">
      {#each simItems as sim, i (sim.id)}
        <article
          class="sim"
          style:background={sim.gradient}
          use:focusable={{ zone: 'category', index: i, onSelect: () => start(sim) }}
        >
          <button class="sim-open">
            <span class="sicon"><Icon name={sim.icon} size={40} strokeWidth={1.5} /></span>
            <span class="stext">
              <strong>{sim.title}</strong>
              <span class="sdesc">{sim.desc}</span>
              <span class="sctrl"><Icon name="dpad" size={18} strokeWidth={1.6} /> {sim.controls}</span>
            </span>
            <span class="sstart"><Icon name="play" size={18} /> Mulai Simulasi TV</span>
          </button>
          <span class="sfoot">
            <span class="sfoot-meta"><Icon name="clock" size={14} /> {sim.minutes}</span>
            <SavePlaylistButton
              item={simSaved(sim)}
              {onaction}
              zone="category"
              index={i + 0.5}
            />
          </span>
        </article>
      {/each}
    </div>
  </div>

  <div class="block">
    <SectionHead icon="star" title="Simulasi Populer" sub="Paling dicoba keluarga minggu ini" tone="#facc15" />
    <div class="row">
      {#each simPopular as sim, i (sim.id)}
        <article
          class="mini"
          style:background={sim.gradient}
          use:focusable={{ zone: 'news', index: i, onSelect: () => start(sim) }}
        >
          <button class="mini-open">
            <span class="micon"><Icon name={sim.icon} size={36} strokeWidth={1.5} /></span>
            <span class="mtext">
              <strong>{sim.title}</strong>
              <span>{sim.desc}</span>
            </span>
          </button>
          <span class="mside">
            <span class="mgo"><Icon name="chevRight" size={26} /></span>
            <SavePlaylistButton
              item={simSaved(sim)}
              {onaction}
              zone="news"
              index={i + 0.5}
            />
          </span>
        </article>
      {/each}
    </div>
  </div>

  <div class="block">
    <SectionHead icon="cap" title="Untuk Pemula" sub="Simulasi ringan untuk anak baru" tone="#a78bfa" />
    <div class="row">
      {#each simBeginner as sim, i (sim.id)}
        <article
          class="mini"
          style:background={sim.gradient}
          use:focusable={{ zone: 'playlist', index: i, onSelect: () => start(sim) }}
        >
          <button class="mini-open">
            <span class="micon"><Icon name={sim.icon} size={36} strokeWidth={1.5} /></span>
            <span class="mtext">
              <strong>{sim.title}</strong>
              <span>{sim.desc}</span>
            </span>
          </button>
          <span class="mside">
            <span class="mgo"><Icon name="chevRight" size={26} /></span>
            <SavePlaylistButton
              item={simSaved(sim)}
              {onaction}
              zone="playlist"
              index={i + 0.5}
            />
          </span>
        </article>
      {/each}
    </div>
  </div>
</section>

<style>
  .view {
    display: flex;
    flex-direction: column;
    gap: 28px;
    padding: 4px 6px 120px 2px;
  }
  .vhead {
    display: grid;
    grid-template-columns: 1fr auto;
    grid-column-gap: 24px;
    align-items: center;
  }
  .vt h1 {
    font-size: 42px;
    font-weight: 800;
    display: inline-grid;
    grid-auto-flow: column;
    grid-column-gap: 16px;
    align-items: center;
  }
  .vt p {
    margin-top: 4px;
    font-size: 19px;
    font-weight: 500;
    color: var(--muted);
  }
  .chip-free {
    height: 46px;
    padding: 0 22px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    grid-column-gap: 10px;
    font-size: 18px;
    font-weight: 700;
    color: #bae6fd;
    background: rgba(14, 116, 144, 0.45);
    border: 2px solid rgba(34, 211, 238, 0.55);
  }

  .herorow {
    display: grid;
    min-height: 184px;
  }
  .featured {
    position: relative;
    width: 100%;
    border-radius: 22px;
    overflow: hidden;
    border: 2px solid rgba(255, 255, 255, 0.2);
    padding: 22px 36px;
    display: grid;
    grid-template-columns: auto 1fr auto;
    grid-column-gap: 30px;
    align-items: center;
    text-align: left;
  }
  .ficon {
    width: 110px;
    height: 110px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: rgba(8, 13, 36, 0.45);
    border: 3px solid rgba(96, 165, 250, 0.7);
    box-shadow: 0 0 26px 4px rgba(96, 165, 250, 0.5);
    color: #bfdbfe;
  }
  .fcopy {
    display: grid;
    justify-items: start;
    grid-row-gap: 8px;
  }
  .fbadge {
    height: 32px;
    padding: 0 14px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    grid-column-gap: 8px;
    font-size: 15px;
    font-weight: 800;
    background: rgba(8, 13, 36, 0.6);
    border: 2px solid #facc15;
    color: #facc15;
  }
  .fcopy strong {
    font-size: 36px;
    font-weight: 800;
    line-height: 1.1;
  }
  .fdesc {
    font-size: 18px;
    font-weight: 500;
    color: #eef0ff;
    max-width: 720px;
  }
  .fctrl {
    display: inline-flex;
    align-items: center;
    grid-column-gap: 8px;
    font-size: 16px;
    font-weight: 600;
    color: #bae6fd;
  }
  .fstart {
    height: 60px;
    padding: 0 26px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    grid-column-gap: 12px;
    font-size: 19px;
    font-weight: 800;
    background: linear-gradient(90deg, #7c3aed, #a855f7);
    border: 3px solid rgba(255, 255, 255, 0.85);
  }

  .block {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 20px;
  }
  .sim {
    min-height: 252px;
    border-radius: 18px;
    padding: 18px 20px 10px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    align-items: stretch;
    gap: 10px;
    border: 2px solid rgba(255, 255, 255, 0.16);
    text-align: left;
  }
  .sim-open {
    flex: 1;
    min-height: 0;
    width: 100%;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    align-items: flex-start;
    gap: 14px;
    text-align: left;
  }
  .sfoot {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .sfoot-meta {
    display: inline-flex;
    align-items: center;
    grid-column-gap: 5px;
    font-size: 13.5px;
    font-weight: 700;
    color: #bae6fd;
    min-width: 0;
  }
  .sicon {
    width: 56px;
    height: 56px;
    border-radius: 14px;
    display: grid;
    place-items: center;
    background: rgba(8, 13, 36, 0.4);
    color: #fff;
    flex-shrink: 0;
  }
  .stext {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    min-width: 0;
    width: 100%;
  }
  .stext strong {
    font-size: 20px;
    line-height: 1.25;
    font-weight: 800;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .sdesc {
    font-size: 15px;
    font-weight: 500;
    color: #e4e8ff;
    line-height: 1.35;
  }
  .sctrl {
    margin-top: 4px;
    display: inline-flex;
    align-items: center;
    grid-column-gap: 6px;
    font-size: 14px;
    font-weight: 600;
    color: #bae6fd;
  }
  .sstart {
    height: 42px;
    padding: 0 18px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    grid-column-gap: 8px;
    font-size: 16px;
    font-weight: 800;
    background: rgba(8, 13, 36, 0.55);
    border: 2px solid rgba(255, 255, 255, 0.5);
    flex-shrink: 0;
  }

  .row {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 20px;
  }
  .mini {
    min-height: 152px;
    border-radius: 16px;
    padding: 14px 16px;
    display: grid;
    grid-template-columns: 1fr auto;
    grid-column-gap: 12px;
    align-items: center;
    border: 2px solid rgba(255, 255, 255, 0.16);
    text-align: left;
  }
  .mini-open {
    min-width: 0;
    display: grid;
    grid-template-columns: auto 1fr;
    grid-column-gap: 14px;
    align-items: center;
    text-align: left;
  }
  .mside {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 8px;
    flex-shrink: 0;
  }
  .micon {
    width: 50px;
    height: 50px;
    border-radius: 12px;
    display: grid;
    place-items: center;
    background: rgba(8, 13, 36, 0.4);
    color: #fff;
  }
  .mtext {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
    min-width: 0;
  }
  .mtext strong {
    font-size: 18px;
    font-weight: 700;
    line-height: 1.25;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    max-width: 100%;
  }
  .mtext span {
    font-size: 14.5px;
    font-weight: 500;
    color: #dfe3ff;
  }
  .mgo {
    color: #e4e8ff;
    display: grid;
  }
</style>
