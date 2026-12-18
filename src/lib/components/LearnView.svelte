<script lang="ts">
  import Icon from './Icon.svelte';
  import SectionHead from './SectionHead.svelte';
  import { focusable } from '../nav/focusable';
  import { learnRecs, learnTopics, learnContinue, learnChallenges } from '../data/menuContent';
  import type { LearnMaterial } from '../data/learnSession';
  import type { IconName } from '../icons';

  interface Props {
    onaction: (message: string) => void;
    onopen: (detail: {
      title: string;
      meta?: string;
      body?: string;
      icon?: IconName;
      gradient?: string;
      imageUrl?: string;
      primaryLabel?: string;
      action?: string;
      /** Materi belajar → tombol utama membuka sesi interaktif 3 tahap. */
      learn?: LearnMaterial;
    }) => void;
  }
  let { onaction, onopen }: Props = $props();

  /** Drill-down: topik terpilih -> daftar materi. */
  let activeTopic = $state<string | null>(null);
  const topic = $derived(learnTopics.find((t) => t.id === activeTopic) ?? null);

  function openTopic(id: string): void {
    activeTopic = id;
    const t = learnTopics.find((x) => x.id === id);
    if (t) onaction(`Topik: ${t.title} — ${t.count}`);
  }

  function closeTopic(): void {
    activeTopic = null;
    onaction('Kembali ke semua topik');
  }

  /** Materi contoh per topik (dummy terstruktur, mudah diganti data backend). */
  function materialsFor(topicId: string): {
    id: string;
    title: string;
    meta: string;
    icon: IconName;
    gradient: string;
  }[] {
    const bank: Record<string, { title: string; meta: string; icon: IconName; gradient: string }[]> = {
      lt1: [
        { title: 'Mengapa Es Meleleh?', meta: 'Video · 4 mnt', icon: 'flask', gradient: 'linear-gradient(120deg, #2563eb, #0ea5e9)' },
        { title: 'Percobaan Warna Ajaib', meta: 'Eksperimen · 6 mnt', icon: 'bulb', gradient: 'linear-gradient(120deg, #7c3aed, #c084fc)' },
        { title: 'Zat & Wujudnya', meta: 'Materi · 5 mnt', icon: 'atom', gradient: 'linear-gradient(120deg, #0f766e, #2dd4bf)' }
      ],
      lt2: [
        { title: 'Puzzle Urutan Angka', meta: 'Game · 5 mnt', icon: 'atom', gradient: 'linear-gradient(120deg, #1d4ed8, #60a5fa)' },
        { title: 'Hitung Cepat 20 Soal', meta: 'Latihan · 4 mnt', icon: 'bulb', gradient: 'linear-gradient(120deg, #a16207, #facc15)' },
        { title: 'Pola & Bentuk', meta: 'Video · 3 mnt', icon: 'flask', gradient: 'linear-gradient(120deg, #6d28d9, #a855f7)' }
      ],
      lt3: [
        { title: 'Kata Sapa 3 Bahasa', meta: 'Video · 6 mnt', icon: 'cap', gradient: 'linear-gradient(120deg, #15803d, #4ade80)' },
        { title: 'Tebak Kata Bergambar', meta: 'Game · 5 mnt', icon: 'book', gradient: 'linear-gradient(120deg, #b45309, #fbbf24)' },
        { title: 'Membaca Bersama', meta: 'Cerita · 7 mnt', icon: 'users', gradient: 'linear-gradient(120deg, #be185d, #f472b6)' }
      ],
      lt4: [
        { title: 'Siklus Air', meta: 'Video · 5 mnt', icon: 'wave', gradient: 'linear-gradient(120deg, #0369a1, #38bdf8)' },
        { title: 'Kebun Kecil di Rumah', meta: 'Proyek · 8 mnt', icon: 'leaf', gradient: 'linear-gradient(120deg, #166534, #86efac)' },
        { title: 'Peta Nusantara', meta: 'Eksplorasi · 9 mnt', icon: 'globe', gradient: 'linear-gradient(120deg, #0f766e, #5eead4)' }
      ],
      lt5: [
        { title: 'Menggambar dengan Bentuk', meta: 'Video · 5 mnt', icon: 'bulb', gradient: 'linear-gradient(120deg, #be185d, #f472b6)' },
        { title: 'Ritme & Irama', meta: 'Audio · 6 mnt', icon: 'music', gradient: 'linear-gradient(120deg, #7c3aed, #a855f7)' },
        { title: 'Kolase Warna', meta: 'Proyek · 7 mnt', icon: 'star', gradient: 'linear-gradient(120deg, #b45309, #facc15)' }
      ]
    };
    return (bank[topicId] ?? bank.lt1).map((m, i) => ({ id: `${topicId}-${i}`, ...m }));
  }

  const MATERIAL_BODY =
    'Materi belajar interaktif: video pendek, latihan, dan ringkasan — semuanya bisa diikuti hanya dengan D-Pad.';

  /** Buka popup detail materi; tombol "Mulai Belajar" memicu sesi interaktif di App. */
  function openLearn(parts: LearnMaterial): void {
    onopen({
      title: parts.title,
      meta: parts.category,
      body: parts.desc ?? MATERIAL_BODY,
      icon: parts.icon,
      gradient: parts.gradient,
      primaryLabel: 'Mulai Belajar',
      action: `Membuka materi: ${parts.title}`,
      learn: parts
    });
  }

  function openMaterial(title: string, meta: string, icon: IconName, gradient: string): void {
    openLearn({ title, desc: MATERIAL_BODY, category: meta, icon, gradient });
  }
</script>

<section class="view">
  <header class="vhead">
    <div class="vt">
      <h1><Icon name="cap" size={42} /> Belajar</h1>
      <p>Materi edukasi tematik untuk semua — jelajahi topik favorit keluarga.</p>
    </div>
    <span class="chip-free"><Icon name="check" size={22} /> Gratis untuk Semua Usia</span>
  </header>

  <div class="block">
    <SectionHead icon="star" title="Rekomendasi AI untuk Profil Aktif" sub="Disesuaikan dengan minat & riwayat belajar" tone="#facc15" />
    <div class="recs">
      {#each learnRecs as r, i (r.id)}
        <article
          class="rec"
          style:background={r.gradient}
          use:focusable={{
            zone: 'hero',
            index: i,
            onSelect: () =>
              openLearn({
                title: r.title,
                desc: r.desc,
                category: `Rekomendasi AI · ${r.meta}`,
                icon: r.icon,
                gradient: r.gradient
              })
          }}
        >
          <button class="rec-open">
            <span class="ric"><Icon name={r.icon} size={44} strokeWidth={1.5} /></span>
            <span class="rtext">
              <strong>{r.title}</strong>
              <span class="rdesc">{r.desc}</span>
              <span class="rmeta">{r.meta}</span>
            </span>
            <span class="rprog">
              <span class="rbar"><span class="rfill" style:width={`${r.progress}%`}></span></span>
              <span class="rpct">{r.progress}%</span>
            </span>
          </button>
          <span class="rfoot">
            <span class="rfoot-meta">{r.meta}</span>
          </span>
        </article>
      {/each}
    </div>
  </div>

  <div class="block">
    <SectionHead
      icon="globe"
      title={topic ? `Jelajahi Topik · ${topic.title}` : 'Jelajahi Topik'}
      sub={topic ? topic.desc : 'Materi tematik — tanpa sekat jenjang kelas'}
      tone="#5eead4"
    />

    {#if topic}
      <!-- Drill-down: materi di dalam topik terpilih -->
      <div class="topicbar">
        <button
          class="back"
          use:focusable={{ zone: 'category', index: 0, onSelect: closeTopic }}
        >
          <Icon name="back" size={20} /> Semua Topik
        </button>
        <span class="tcount2">{topic.count} tersedia</span>
      </div>
      <div class="mats">
        {#each materialsFor(topic.id) as m, i (m.id)}
          <article
            class="mat"
            style:background={m.gradient}
            use:focusable={{
              zone: 'category',
              index: i + 1,
              onSelect: () => openMaterial(m.title, `${topic.title} · ${m.meta}`, m.icon, m.gradient)
            }}
          >
            <button class="mat-open">
              <span class="mic"><Icon name={m.icon} size={34} strokeWidth={1.6} /></span>
              <span class="mtext">
                <strong>{m.title}</strong>
                <span>{m.meta}</span>
              </span>
            </button>
            <span class="mside">
              <span class="mgo"><Icon name="chevRight" size={24} /></span>
            </span>
          </article>
        {/each}
      </div>
    {:else}
      <div class="topics">
        {#each learnTopics as t, i (t.id)}
          <button
            class="topic"
            data-tone={t.tone}
            use:focusable={{ zone: 'category', index: i, onSelect: () => openTopic(t.id) }}
          >
            <span class="tic"><Icon name={t.icon} size={46} strokeWidth={1.5} /></span>
            <span class="ttext">
              <strong>{t.title}</strong>
              <span class="tdesc">{t.desc}</span>
              <span class="tcount">{t.count} <span class="cta">· Buka →</span></span>
            </span>
          </button>
        {/each}
      </div>
    {/if}
  </div>

  <div class="two">
    <div class="block">
      <SectionHead icon="clock" title="Lanjutkan Belajar" sub="Dimulai terakhir kali" tone="#a78bfa" />
      <div class="clist">
        {#each learnContinue as c, i (c.id)}
          <article
            class="ccard"
            style:background={c.gradient}
            use:focusable={{
              zone: 'news',
              index: i,
              onSelect: () =>
                openLearn({
                  title: c.title,
                  desc: `${c.desc} · ${c.label}`,
                  category: `Lanjutkan Belajar · ${c.label}`,
                  icon: c.icon,
                  gradient: c.gradient
                })
            }}
          >
            <button class="ccard-open">
              <span class="cicon"><Icon name={c.icon} size={36} strokeWidth={1.5} /></span>
              <span class="ctext">
                <strong>{c.title}</strong>
                <span class="cdesc">{c.desc} · {c.label}</span>
                <span class="cbar"><span class="cfill" style:width={`${c.progress}%`}></span></span>
              </span>
            </button>
            <span class="cside">
              <span class="cpct">{c.progress}%</span>
            </span>
          </article>
        {/each}
      </div>
    </div>

    <div class="block">
      <SectionHead icon="bulb" title="Tantangan Harian" sub="Asah otak bersama keluarga" tone="#fbbf24" />
      <div class="clist">
        {#each learnChallenges as c, i (c.id)}
          <article
            class="ccard chal"
            style:background={c.gradient}
            use:focusable={{
              zone: 'playlist',
              index: i,
              onSelect: () =>
                openLearn({
                  title: c.title,
                  desc: c.desc,
                  category: `Tantangan Harian`,
                  icon: c.icon,
                  gradient: c.gradient
                })
            }}
          >
            <button class="ccard-open">
              <span class="cicon"><Icon name={c.icon} size={36} strokeWidth={1.5} /></span>
              <span class="ctext">
                <strong>{c.title}</strong>
                <span class="cdesc">{c.desc}</span>
              </span>
            </button>
            <span class="cside">
              <span class="cgo"><Icon name="chevRight" size={26} /></span>
            </span>
          </article>
        {/each}
      </div>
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
    font-size: 2.625rem;
    font-weight: 800;
    display: inline-grid;
    grid-auto-flow: column;
    grid-column-gap: 16px;
    align-items: center;
  }
  .vt p {
    margin-top: 4px;
    font-size: 1.1875rem;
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
    font-size: 1.125rem;
    font-weight: 700;
    color: #bbf7d0;
    background: rgba(21, 128, 61, 0.4);
    border: 2px solid rgba(74, 222, 128, 0.55);
  }

  .block {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .recs {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 20px;
  }
  .rec {
    min-height: 214px;
    border-radius: 18px;
    padding: 18px 20px 10px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 10px;
    border: 2px solid rgba(255, 255, 255, 0.16);
    text-align: left;
  }
  .rec-open {
    flex: 1;
    min-height: 0;
    width: 100%;
    display: grid;
    grid-template-columns: auto 1fr;
    grid-template-rows: 1fr auto;
    grid-column-gap: 16px;
    grid-row-gap: 14px;
    align-items: start;
    text-align: left;
  }
  .rfoot {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .rfoot-meta {
    font-size: 0.8438rem;
    font-weight: 700;
    color: #facc15;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ric {
    width: 58px;
    height: 58px;
    border-radius: 14px;
    display: grid;
    place-items: center;
    background: rgba(8, 13, 36, 0.4);
  }
  .rtext {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 5px;
    min-width: 0;
  }
  .rtext strong {
    font-size: 1.25rem;
    line-height: 1.25;
    font-weight: 800;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .rdesc {
    font-size: 1rem;
    font-weight: 500;
    color: #e4e8ff;
    line-height: 1.35;
  }
  .rmeta {
    margin-top: 2px;
    font-size: 0.9375rem;
    font-weight: 700;
    color: #facc15;
  }
  .rprog {
    grid-column: 1 / 3;
    display: grid;
    grid-template-columns: 1fr auto;
    grid-column-gap: 12px;
    align-items: center;
  }
  .rbar {
    height: 10px;
    border-radius: 999px;
    background: rgba(8, 13, 36, 0.5);
    overflow: hidden;
  }
  .rfill {
    display: block;
    height: 100%;
    border-radius: 999px;
    background: linear-gradient(90deg, #facc15, #fb923c);
  }
  .rpct {
    font-size: 0.9375rem;
    font-weight: 800;
    color: #facc15;
  }

  .topics {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 20px;
  }
  .topicbar {
    display: grid;
    grid-template-columns: auto 1fr;
    grid-column-gap: 16px;
    align-items: center;
  }
  .back {
    height: 52px;
    padding: 0 18px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    grid-column-gap: 8px;
    font-size: 1.125rem;
    font-weight: 700;
    background: rgba(255, 255, 255, 0.08);
    border: 2px solid rgba(255, 255, 255, 0.35);
  }
  .tcount2 {
    font-size: 1.125rem;
    font-weight: 700;
    color: var(--muted);
  }
  .mats {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 20px;
  }
  .mat {
    min-height: 138px;
    border-radius: 16px;
    padding: 14px 16px;
    display: grid;
    grid-template-columns: 1fr auto;
    grid-column-gap: 10px;
    align-items: center;
    border: 2px solid rgba(255, 255, 255, 0.16);
    text-align: left;
  }
  .mat-open {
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
  .mic {
    width: 52px;
    height: 52px;
    border-radius: 14px;
    display: grid;
    place-items: center;
    background: rgba(8, 13, 36, 0.4);
  }
  .mtext {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
    min-width: 0;
  }
  .mtext strong {
    font-size: 1.1875rem;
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
    font-size: 0.9375rem;
    font-weight: 500;
    color: #e4e8ff;
  }
  .mgo {
    color: #e4e8ff;
    display: grid;
  }
  .topic {
    min-height: 196px;
    border-radius: 18px;
    padding: 18px 20px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 14px;
    border: 2px solid rgba(255, 255, 255, 0.14);
    text-align: left;
  }
  .topic[data-tone='purple'] { background: linear-gradient(140deg, #4c1d95, #7c3aed); }
  .topic[data-tone='blue'] { background: linear-gradient(140deg, #1e3a8a, #3b82f6); }
  .topic[data-tone='green'] { background: linear-gradient(140deg, #14532d, #22c55e); }
  .topic[data-tone='teal'] { background: linear-gradient(140deg, #134e4a, #2dd4bf); }
  .topic[data-tone='pink'] { background: linear-gradient(140deg, #831843, #ec4899); }
  .tic {
    display: grid;
    flex-shrink: 0;
  }
  .ttext {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    width: 100%;
  }
  .ttext strong {
    font-size: 1.3125rem;
    font-weight: 800;
    line-height: 1.2;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .tdesc {
    font-size: 0.9688rem;
    font-weight: 500;
    color: #e4e8ff;
    line-height: 1.35;
  }
  .tcount {
    margin-top: 4px;
    font-size: 0.9688rem;
    font-weight: 700;
    color: #facc15;
    flex-shrink: 0;
  }
  .cta {
    color: #bbf7d0;
  }

  .two {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 24px;
    align-items: start;
  }
  .clist {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .ccard {
    min-height: 120px;
    border-radius: 16px;
    padding: 14px 16px;
    display: grid;
    grid-template-columns: 1fr auto;
    grid-column-gap: 12px;
    align-items: center;
    border: 2px solid rgba(255, 255, 255, 0.14);
    text-align: left;
  }
  .ccard-open {
    min-width: 0;
    display: grid;
    grid-template-columns: auto 1fr;
    grid-column-gap: 16px;
    align-items: center;
    text-align: left;
  }
  .cside {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 8px;
    flex-shrink: 0;
  }
  .cicon {
    width: 48px;
    height: 48px;
    border-radius: 12px;
    display: grid;
    place-items: center;
    background: rgba(8, 13, 36, 0.35);
    flex-shrink: 0;
  }
  .ctext {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    min-width: 0;
  }
  .ctext strong {
    font-size: 1.1875rem;
    font-weight: 700;
    line-height: 1.2;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 100%;
  }
  .cdesc {
    font-size: 0.9375rem;
    font-weight: 500;
    line-height: 1.35;
    color: #dfe3ff;
  }
  .cbar {
    width: 100%;
    height: 8px;
    border-radius: 999px;
    background: rgba(8, 13, 36, 0.5);
    overflow: hidden;
  }
  .cfill {
    display: block;
    height: 100%;
    border-radius: 999px;
    background: linear-gradient(90deg, #a78bfa, #f472b6);
  }
  .cpct {
    font-size: 1.0625rem;
    font-weight: 800;
    color: #e4e8ff;
    flex-shrink: 0;
  }
  .ccard.chal .ctext {
    gap: 5px;
  }
  .cgo {
    color: #e4e8ff;
    display: grid;
    flex-shrink: 0;
  }
</style>
