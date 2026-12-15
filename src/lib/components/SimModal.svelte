<script lang="ts">
  import Icon from './Icon.svelte';
  import { focusable } from '../nav/focusable';
  import { nav } from '../nav/nav.svelte';
  import type { SimItem } from '../data/menuContent';
  import type { IconName } from '../icons';

  interface Props {
    sim: SimItem;
    onclose: () => void;
    onaction: (message: string) => void;
  }
  let { sim, onclose, onaction }: Props = $props();

  type Phase = 'play' | 'done';

  /** Butir simulasi: label + ikon. Semua kontrol D-Pad (tanpa drag & drop). */
  interface Step {
    label: string;
    icon: IconName;
    hint: string;
  }

  /** Peta langkah per jenis simulasi (dipilih berdasarkan ikon/ judul). */
  const SCRIPTS: Record<string, Step[]> = {
    planet: [
      { label: 'Matahari', icon: 'sun', hint: 'Pusat tata surya — sumber cahaya & panas.' },
      { label: 'Merkurius', icon: 'planet', hint: 'Planet terdekat, paling cepat mengelilingi matahari.' },
      { label: 'Venus', icon: 'planet', hint: 'Paling panas karena atmosfer tebalnya.' },
      { label: 'Bumi', icon: 'globe', hint: 'Rumah kita — punya air & kehidupan.' },
      { label: 'Mars', icon: 'planet', hint: 'Planet merah dengan gunung tertinggi.' },
      { label: 'Jupiter', icon: 'planet', hint: 'Raksasa gas terbesar di tata surya.' },
      { label: 'Saturnus', icon: 'planet', hint: 'Cincin es & batu mengelilinginya.' },
      { label: 'Neptunus', icon: 'wave', hint: 'Planet terjauh, angin sangat kencang.' }
    ],
    wave: [
      { label: 'Permukaan', icon: 'wave', hint: 'Zona terang — cahaya matahari masih masuk.' },
      { label: 'Zona Senja', icon: 'moon', hint: 'Cahaya mulai redup, warna biru gelap.' },
      { label: 'Zona Malam', icon: 'moon', hint: 'Gelap total, banyak makhluk bercahaya.' },
      { label: 'Dasar Laut', icon: 'flask', hint: 'Tekanan tinggi, suhu sangat dingin.' }
    ],
    leaf: [
      { label: 'Daun', icon: 'leaf', hint: 'Membuat makanan dari cahaya matahari.' },
      { label: 'Belalang', icon: 'bug', hint: 'Makan daun — konsumen pertama.' },
      { label: 'Katak', icon: 'bug', hint: 'Makan belalang — konsumen kedua.' },
      { label: 'Ular', icon: 'bug', hint: 'Makan katak — konsumen ketiga.' },
      { label: 'Elang', icon: 'star', hint: 'Puncak rantai makanan hutan.' }
    ],
    flame: [
      { label: 'Magma Naik', icon: 'flame', hint: 'Tekanan membawa magma ke permukaan.' },
      { label: 'Letusan', icon: 'flame', hint: 'Lava, abu, dan gas keluar dari kawah.' },
      { label: 'Aliran Lava', icon: 'wave', hint: 'Lava mengalir menuruni lereng.' },
      { label: 'Tanah Subur', icon: 'leaf', hint: 'Abu vulkanik membuat tanah gembur.' }
    ],
    cyclone: [
      { label: 'Uap Air', icon: 'wave', hint: 'Air laut menguap karena panas.' },
      { label: 'Awan Membentuk', icon: 'cloud', hint: 'Uap naik dan berkumpul jadi awan.' },
      { label: 'Hujan Turun', icon: 'cyclone', hint: 'Butiran air jatuh ke bumi.' },
      { label: 'Pelangi', icon: 'sun', hint: 'Cahaya menembus butiran air.' }
    ],
    brain: [
      { label: 'Lihat', icon: 'bulb', hint: 'Mata mengirim gambar ke otak.' },
      { label: 'Ingat', icon: 'brain', hint: 'Otak menyimpan pola yang pernah dilihat.' },
      { label: 'Ulangi', icon: 'atom', hint: 'Latihan membuat ingatan lebih kuat.' },
      { label: 'Panggil Ulang', icon: 'star', hint: 'Ingatan siap dipakai saat dibutuhkan.' }
    ],
    robot: [
      { label: 'Blok: Maju', icon: 'chevRight', hint: 'Robot bergerak satu langkah ke depan.' },
      { label: 'Blok: Belok', icon: 'chevDown', hint: 'Robot berputar 90 derajat.' },
      { label: 'Blok: Ulangi', icon: 'atom', hint: 'Perintah diulang beberapa kali.' },
      { label: 'Jalankan', icon: 'play', hint: 'Robot menjalankan seluruh program.' }
    ],
    temple: [
      { label: 'Pulau Sumatera', icon: 'temple', hint: 'Budaya Melayu & rumah gadang.' },
      { label: 'Pulau Jawa', icon: 'temple', hint: 'Candi, batik, dan wayang.' },
      { label: 'Pulau Bali', icon: 'temple', hint: 'Tarian & upacara adat.' },
      { label: 'Pulau Papua', icon: 'temple', hint: 'Tarian musyawarah & ukir kayu.' }
    ],
    atom: [
      { label: 'Tanah Liat', icon: 'atom', hint: 'Butir halus, mudah dibentuk.' },
      { label: 'Pasir', icon: 'atom', hint: 'Butir kasar, air cepat meresap.' },
      { label: 'Batu', icon: 'atom', hint: 'Padat & keras, tersusun mineral.' },
      { label: 'Humus', icon: 'leaf', hint: 'Lapisan hitam gembur, kaya unsur hama.' }
    ],
    star: [
      { label: 'Rasi Biduk', icon: 'star', hint: 'Tujuh bintang membentuk kuali.' },
      { label: 'Rasi Orion', icon: 'star', hint: 'Tiga bintang berbaris rapi.' },
      { label: 'Rasi Salib Selatan', icon: 'star', hint: 'Penunjuk arah di belahan bumi selatan.' },
      { label: 'Planet Terlihat', icon: 'planet', hint: 'Cahaya stabil, tidak berkedip.' }
    ],
    users: [
      { label: 'Rumah', icon: 'home', hint: 'Tempat kita belajar hal pertama.' },
      { label: 'Sekolah', icon: 'cap', hint: 'Belajar bersama teman sebaya.' },
      { label: 'Taman', icon: 'leaf', hint: 'Bermain & bergotong royong.' },
      { label: 'Pasar', icon: 'utensils', hint: 'Berbelanja dengan sopan santun.' }
    ],
    clock: [
      { label: 'Bangun Pagi', icon: 'sun', hint: 'Mulai hari dengan semangat.' },
      { label: 'Belajar', icon: 'cap', hint: 'Waktu fokus tanpa gangguan.' },
      { label: 'Bermain', icon: 'heart', hint: 'Istirahat sejenak, tetap terjadwal.' },
      { label: 'Tidur', icon: 'moon', hint: 'Tidur cukup agar besok segar.' }
    ]
  };

  function stepsFor(): Step[] {
    const key = (Object.keys(SCRIPTS) as string[]).find((k) => sim.icon === k);
    if (key) return SCRIPTS[key];
    return [
      { label: 'Langkah 1', icon: sim.icon, hint: 'Amati bagian pertama dari simulasi.' },
      { label: 'Langkah 2', icon: sim.icon, hint: 'Bandingkan dengan apa yang kamu ketahui.' },
      { label: 'Langkah 3', icon: sim.icon, hint: 'Coba ubah satu hal dan lihat hasilnya.' }
    ];
  }

  let steps = $state<Step[]>(stepsFor());
  let cursor = $state(0);
  let phase = $state<Phase>('play');
  let runId = $state(0); // naik setiap kali simulasi dijalankan ulang

  const current = $derived(steps[cursor]);
  const progress = $derived(Math.round(((cursor + (phase === 'done' ? 1 : 0)) / steps.length) * 100));

  function move(delta: number): void {
    if (phase === 'done') return;
    const n = steps.length;
    cursor = (cursor + delta + n) % n;
  }

  function activate(): void {
    if (phase === 'done') {
      reset();
      return;
    }
    if (cursor >= steps.length - 1) {
      phase = 'done';
      runId += 1;
      onaction(`Simulasi selesai: ${sim.title}`);
    } else {
      cursor += 1;
    }
  }

  function reset(): void {
    cursor = 0;
    phase = 'play';
    runId += 1;
    onaction(`Simulasi direset: ${sim.title}`);
  }

  import type { KeyAction } from '../types';

  /** D-Pad di dalam modal simulasi: delegasikan ke sistem nav (zona 'sim'). */
  export function handleKey(action: KeyAction): void {
    if (action === 'home') return;
    if (action === 'back') return onclose();
    if (action === 'enter') return nav.select();
    nav.move(action);
  }
</script>

<div class="overlay">
  <div class="sim" role="dialog" aria-modal="true" aria-label={`Simulasi ${sim.title}`}>
    <header class="shead">
      <span class="stitle"><Icon name={sim.icon} size={34} strokeWidth={1.6} /> {sim.title}</span>
      <span class="smeta"><Icon name="dpad" size={18} strokeWidth={1.6} /> {sim.controls}</span>
    </header>

    <div class="stage" style:background={sim.gradient}>
      {#key runId}
        <span class="orb"><Icon name={current.icon} size={132} strokeWidth={1.2} /></span>
      {/key}
      <div class="caption">
        <span class="badge">LANGKAH {Math.min(cursor + 1, steps.length)}/{steps.length}</span>
        <strong>{phase === 'done' ? 'Selesai! 🎉' : current.label}</strong>
        <span class="hint">{phase === 'done' ? 'Tekan OK untuk mengulang, atau Kembali untuk keluar.' : current.hint}</span>
      </div>
      <div class="bar"><span class="fill" style:width={`${progress}%`}></span></div>
    </div>

    <div class="steps">
      {#each steps as s, i (s.label)}
        <span class="chip" class:on={i === cursor && phase === 'play'} class:done={i < cursor || phase === 'done'}>
          <Icon name={s.icon} size={20} /> {s.label}
        </span>
      {/each}
    </div>

    <div class="controls">
      <button class="cbtn" use:focusable={{ zone: 'sim', index: 0, onSelect: () => move(-1) }}>
        <Icon name="chevLeft" size={20} /> Sebelumnya
      </button>
      <button class="cbtn primary" use:focusable={{ zone: 'sim', index: 1, onSelect: activate }}>
        <Icon name={phase === 'done' ? 'play' : 'check'} size={20} />
        {phase === 'done' ? 'Ulangi' : 'Jalankan'}
      </button>
      <button class="cbtn" use:focusable={{ zone: 'sim', index: 2, onSelect: reset }}>
        <Icon name="back" size={20} /> Reset
      </button>
      <button class="cbtn" use:focusable={{ zone: 'sim', index: 3, onSelect: onclose }}>
        <Icon name="back" size={20} /> Keluar
      </button>
    </div>
  </div>
</div>

<style>
  .overlay {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    height: 100%;
    z-index: 46;
    display: grid;
    place-items: center;
    padding: 44px 60px;
    background: rgba(4, 7, 22, 0.88);
  }
  .sim {
    width: 100%;
    max-width: 1560px;
    height: 100%;
    max-height: 800px;
    border-radius: 28px;
    padding: 32px 40px;
    display: grid;
    grid-template-rows: auto 1fr auto auto;
    grid-row-gap: 22px;
    background: linear-gradient(150deg, #1b2260 0%, #121c4d 60%, #0d1436 100%);
    border: 2px solid rgba(168, 85, 247, 0.55);
  }
  .shead {
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: center;
  }
  .stitle {
    font-size: 32px;
    font-weight: 800;
    display: inline-flex;
    align-items: center;
    grid-column-gap: 14px;
  }
  .smeta {
    font-size: 17px;
    font-weight: 600;
    color: var(--muted);
    display: inline-flex;
    align-items: center;
    grid-column-gap: 8px;
  }
  .stage {
    position: relative;
    border-radius: 24px;
    overflow: hidden;
    padding: 28px 34px;
    display: grid;
    grid-template-columns: 1fr auto;
    grid-template-rows: 1fr auto;
    align-items: center;
    border: 2px solid rgba(255, 255, 255, 0.18);
  }
  .orb {
    width: 220px;
    height: 220px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    color: #fff;
    background: radial-gradient(circle at 35% 30%, rgba(255, 255, 255, 0.28), rgba(8, 13, 36, 0.55));
    border: 3px solid rgba(255, 255, 255, 0.55);
    box-shadow: 0 0 40px 8px rgba(96, 165, 250, 0.45);
    animation: pop 260ms ease-out;
  }
  @keyframes pop {
    from {
      transform: scale(0.92);
      opacity: 0.4;
    }
    to {
      transform: scale(1);
      opacity: 1;
    }
  }
  .caption {
    grid-column: 1;
    grid-row: 2;
    display: grid;
    justify-items: start;
    grid-row-gap: 10px;
    margin-top: 18px;
  }
  .badge {
    height: 34px;
    padding: 0 16px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    font-size: 16px;
    font-weight: 800;
    letter-spacing: 0.5px;
    background: rgba(8, 13, 36, 0.6);
    border: 2px solid var(--gold);
    color: var(--gold);
  }
  .caption strong {
    font-size: 40px;
    font-weight: 800;
    line-height: 1.1;
  }
  .hint {
    font-size: 21px;
    font-weight: 500;
    color: #eef0ff;
    max-width: 900px;
  }
  .bar {
    grid-column: 1 / 3;
    grid-row: 3;
    margin-top: 22px;
    height: 14px;
    border-radius: 999px;
    background: rgba(8, 13, 36, 0.55);
    overflow: hidden;
  }
  .fill {
    display: block;
    height: 100%;
    border-radius: 999px;
    background: linear-gradient(90deg, #facc15, #fb923c);
    transition: width 220ms ease-out;
  }
  .steps {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: max-content;
    grid-column-gap: 12px;
    overflow: hidden;
  }
  .chip {
    height: 44px;
    padding: 0 16px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    grid-column-gap: 8px;
    font-size: 17px;
    font-weight: 700;
    color: #dfe3ff;
    background: rgba(255, 255, 255, 0.07);
    border: 2px solid rgba(255, 255, 255, 0.16);
  }
  .chip.on {
    color: #1e1b4b;
    background: var(--gold);
    border-color: #fff;
  }
  .chip.done {
    border-color: rgba(163, 230, 53, 0.7);
    color: #ecfccb;
  }
  .controls {
    display: grid;
    grid-auto-flow: column;
    grid-column-gap: 16px;
    justify-content: start;
  }
  .cbtn {
    height: 56px;
    padding: 0 22px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    grid-column-gap: 10px;
    font-size: 19px;
    font-weight: 700;
    background: rgba(255, 255, 255, 0.08);
    border: 2px solid rgba(255, 255, 255, 0.4);
  }
  .cbtn.primary {
    background: linear-gradient(90deg, #7c3aed, #a855f7);
    border-color: rgba(255, 255, 255, 0.85);
  }
</style>