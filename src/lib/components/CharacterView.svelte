<script lang="ts">
  import Icon from './Icon.svelte';
  import SectionHead from './SectionHead.svelte';
  import { focusable } from '../nav/focusable';
  import { storyFeatured, storyItems, storyPicks, storySerials } from '../data/menuContent';
  interface Props {
    onaction: (message: string) => void;
  }
  let { onaction }: Props = $props();
</script>

<section class="view">
  <header class="vhead">
    <div class="vt">
      <h1><Icon name="leaf" size={42} /> Karakter & Habit</h1>
      <p>Cerita animasi pendek bermuatan moral — tonton bersama seluruh keluarga.</p>
    </div>
    <span class="chip-free"><Icon name="heart" size={22} /> Nilai Moral di Setiap Cerita</span>
  </header>

  <div class="herorow">
    <button
      class="featured"
      style:background={storyFeatured.gradient}
      use:focusable={{ zone: 'hero', index: 0, onSelect: () => onaction(`Memutar cerita: ${storyFeatured.title}`) }}
    >
      <span class="ficon"><Icon name={storyFeatured.icon} size={64} strokeWidth={1.4} /></span>
      <span class="fcopy">
        <span class="fbadge"><Icon name="star" size={18} /> Cerita Pilihan Keluarga</span>
        <strong>{storyFeatured.title}</strong>
        <span class="fmoral">Pesan moral: {storyFeatured.moral}</span>
      </span>
      <span class="fdur"><Icon name="clock" size={18} /> {storyFeatured.duration}</span>
      <span class="fplay"><Icon name="play" size={36} /></span>
    </button>
    <button
      class="btn btn-ghost sidebtn"
      use:focusable={{ zone: 'hero', index: 1, onSelect: () => onaction('Mode tonton bareng keluarga') }}
    >
      <Icon name="users" size={26} /> Tonton Bareng
    </button>
  </div>

  <div class="block">
    <SectionHead icon="book" title="Cerita Moral" sub="Video animasi pendek untuk ditonton bersama" tone="#f472b6" />
    <div class="grid">
      {#each storyItems as st, i (st.id)}
        <article
          class="scard"
          style:background={st.gradient}
          use:focusable={{ zone: 'category', index: i, onSelect: () => onaction(`Memutar cerita: ${st.title}`) }}
        >
          <button class="scard-open">
            <span class="sicon"><Icon name={st.icon} size={42} strokeWidth={1.5} /></span>
            <span class="stext">
              <strong>{st.title}</strong>
              <span class="sdur"><Icon name="clock" size={16} /> {st.duration}</span>
            </span>
          </button>
          <span class="sfoot">
            <span class="sfoot-meta"><Icon name="check" size={14} /> {st.moral}</span>
          </span>
        </article>
      {/each}
    </div>
  </div>

  <div class="block">
    <SectionHead icon="star" title="Koleksi Moral" sub="Cerita rekomendasi untuk nilai-nilai hidup" tone="#facc15" />
    <div class="row">
      {#each storyPicks as st, i (st.id)}
        <article
          class="mini"
          style:background={st.gradient}
          use:focusable={{ zone: 'news', index: i, onSelect: () => onaction(`Memutar cerita: ${st.title}`) }}
        >
          <button class="mini-open">
            <span class="micon"><Icon name={st.icon} size={36} strokeWidth={1.5} /></span>
            <span class="mtext">
              <strong>{st.title}</strong>
              <span>{st.moral} · {st.duration}</span>
            </span>
          </button>
          <span class="mside">
            <span class="mgo"><Icon name="chevRight" size={26} /></span>
          </span>
        </article>
      {/each}
    </div>
  </div>

  <div class="block">
    <SectionHead icon="playlist" title="Serial & Episode" sub="Kisah berkelanjutan favorit keluarga" tone="#5eead4" />
    <div class="row">
      {#each storySerials as st, i (st.id)}
        <article
          class="mini"
          style:background={st.gradient}
          use:focusable={{ zone: 'playlist', index: i, onSelect: () => onaction(`Memutar: ${st.title}`) }}
        >
          <button class="mini-open">
            <span class="micon"><Icon name={st.icon} size={36} strokeWidth={1.5} /></span>
            <span class="mtext">
              <strong>{st.title}</strong>
              <span>{st.moral} · {st.duration}</span>
            </span>
          </button>
          <span class="mside">
            <span class="mgo"><Icon name="chevRight" size={26} /></span>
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
    color: #fecdd3;
    background: rgba(159, 18, 57, 0.4);
    border: 2px solid rgba(251, 113, 133, 0.55);
  }

  .herorow {
    display: grid;
    grid-template-columns: 1fr 220px;
    gap: 20px;
    min-height: 176px;
  }
  .featured {
    position: relative;
    border-radius: 22px;
    overflow: hidden;
    border: 2px solid rgba(255, 255, 255, 0.2);
    padding: 22px 32px 26px;
    display: grid;
    grid-template-columns: auto 1fr auto;
    grid-column-gap: 26px;
    align-items: center;
    text-align: left;
  }
  .ficon {
    width: 92px;
    height: 92px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: rgba(8, 13, 36, 0.45);
    border: 3px solid rgba(74, 222, 128, 0.6);
    color: #d9f99d;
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
    font-size: 34px;
    font-weight: 800;
    line-height: 1.1;
  }
  .fmoral {
    font-size: 18px;
    font-weight: 700;
    color: #fbcfe8;
  }
  .fdur {
    position: absolute;
    right: 132px;
    bottom: 16px;
    height: 32px;
    padding: 0 14px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    grid-column-gap: 6px;
    font-size: 16px;
    font-weight: 700;
    background: rgba(8, 13, 36, 0.7);
  }
  .fplay {
    width: 84px;
    height: 84px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: rgba(8, 13, 36, 0.6);
    border: 3px solid rgba(255, 255, 255, 0.8);
  }
  .sidebtn {
    height: auto;
    font-size: 20px;
  }

  .block {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 20px;
  }
  .scard {
    position: relative;
    min-height: 240px;
    border-radius: 18px;
    overflow: hidden;
    border: 2px solid rgba(255, 255, 255, 0.16);
    padding: 18px 20px 10px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    align-items: stretch;
    gap: 10px;
    text-align: left;
  }
  .scard-open {
    flex: 1;
    min-height: 0;
    width: 100%;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    align-items: flex-start;
    gap: 12px;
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
    grid-column-gap: 6px;
    font-size: 13.5px;
    font-weight: 700;
    color: #fde68a;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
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
    width: 100%;
    min-width: 0;
  }
  .stext strong {
    font-size: 19px;
    line-height: 1.25;
    font-weight: 800;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .sdur {
    display: inline-flex;
    align-items: center;
    grid-column-gap: 5px;
    font-size: 15px;
    font-weight: 600;
    color: #e4e8ff;
  }
  .mini {
    min-height: 148px;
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

  .row {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 20px;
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
    font-weight: 600;
    color: #fde68a;
  }
  .mgo {
    color: #e4e8ff;
    display: grid;
  }
</style>
