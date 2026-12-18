<script lang="ts">
  import Icon from './Icon.svelte';
  import { INTERACTIVE_SIM_PRESETS } from '../data/mockContent';
  import { player } from '../stores/player.svelte';
  import type { IconName } from '../icons';
  import type { SimPreset } from '../types';

  interface Props {
    mode: 'projects' | 'character';
    compressed: boolean;
    heroActive: boolean;
    heroRow: number;
    heroCol: number;
    onLaunchSim: (preset: SimPreset) => void;
    onFocusControl: (row: number, col: number) => void;
    onNotify: (msg: string) => void;
  }
  let {
    mode,
    compressed,
    heroActive,
    heroRow,
    heroCol,
    onLaunchSim,
    onFocusControl,
    onNotify
  }: Props = $props();

  interface HabitCard {
    id: string;
    title: string;
    description: string;
    icon: IconName;
    accent: string;
    stars: number;
  }

  interface CharacterCard {
    id: string;
    title: string;
    description: string;
    story: string;
    icon: IconName;
    accent: string;
  }

  const HABIT_KEY = 'classos.habits.completed.v1';
  const HABIT_CARDS: HabitCard[] = [
    { id: 'hb5', title: 'Baca 10 Menit', description: 'Membaca buku setiap hari meski sebentar', icon: 'book', accent: '#60a5fa', stars: 3 },
    { id: 'hb2', title: 'Sholat Tepat Waktu', description: 'Tidak menunda ibadah wajib setiap waktu', icon: 'temple', accent: '#c084fc', stars: 3 },
    { id: 'hb6', title: 'Olahraga Pagi', description: 'Gerak minimal 15 menit setiap pagi hari', icon: 'sun', accent: '#fbbf24', stars: 2 },
    { id: 'hb1', title: 'Ucap Terima Kasih', description: 'Biasakan bersyukur kepada siapa saja', icon: 'heart', accent: '#fb7185', stars: 2 },
    { id: 'hb3', title: 'Rapikan Kamar', description: 'Mulai hari dengan tempat tidur yang rapi', icon: 'home', accent: '#34d399', stars: 2 },
    { id: 'hb7', title: 'Minum Air Putih', description: 'Cukupi 8 gelas air putih setiap hari', icon: 'cloud', accent: '#38bdf8', stars: 2 },
    { id: 'hb8', title: 'Tidur Cukup', description: 'Istirahat 7-8 jam untuk tubuh yang segar', icon: 'moon', accent: '#a78bfa', stars: 3 },
    { id: 'hb9', title: 'Kurangi Gadget', description: 'Batasi layar maksimal 1 jam di luar belajar', icon: 'monitor', accent: '#f97316', stars: 2 }
  ];

  const CHARACTER_CARDS: CharacterCard[] = [
    { id: 'jujur', title: 'Jujur', description: 'Berkata benar dan menjaga kepercayaan.', story: 'Nara menemukan pensil milik temannya di taman. Ia mengembalikannya dengan jujur, dan mereka kembali bermain bersama.', icon: 'check', accent: '#34d399' },
    { id: 'disiplin', title: 'Disiplin', description: 'Melakukan hal baik tepat waktu.', story: 'Dito menyiapkan tas sebelum tidur dan berangkat tepat waktu. Ia menyelesaikan tugasnya satu per satu.', icon: 'clock', accent: '#60a5fa' },
    { id: 'tanggung-jawab', title: 'Tanggung Jawab', description: 'Menuntaskan tugas dan menjaga amanah.', story: 'Lala merawat tanaman kelas yang menjadi tugasnya. Ia menyiramnya dengan teratur sampai daun baru tumbuh.', icon: 'crown', accent: '#fbbf24' },
    { id: 'empati', title: 'Empati', description: 'Memahami perasaan orang lain.', story: 'Saat Bima terlihat sedih, Sari duduk di sampingnya dan mendengarkan. Bima merasa lebih tenang karena ada teman yang peduli.', icon: 'heart', accent: '#fb7185' },
    { id: 'kreatif', title: 'Kreatif', description: 'Mencoba gagasan baru dengan berani.', story: 'Rafi memakai kardus bekas untuk membuat rumah-rumahan. Ia mengajak teman-temannya menambahkan ide mereka.', icon: 'bulb', accent: '#c084fc' },
    { id: 'gotong-royong', title: 'Gotong Royong', description: 'Bekerja bersama dan saling membantu.', story: 'Satu kelas merapikan taman bersama. Pekerjaan terasa ringan karena semua ikut membantu.', icon: 'users', accent: '#2dd4bf' },
    { id: 'berani', title: 'Berani', description: 'Mencoba hal baik meski terasa sulit.', story: 'Mira gugup saat ingin bertanya di kelas. Ia mengangkat tangan dan berani menyampaikan pertanyaannya.', icon: 'flame', accent: '#fb923c' },
    { id: 'rendah-hati', title: 'Rendah Hati', description: 'Menghargai orang lain dan mau belajar.', story: 'Walau menang lomba, Beni tetap berterima kasih kepada teman-temannya. Ia senang belajar bersama mereka.', icon: 'leaf', accent: '#4ade80' },
    { id: 'religius', title: 'Religius', description: 'Beribadah dan bersyukur setiap hari.', story: 'Sebelum memulai kegiatan, Alya berdoa dan bersyukur. Ia berusaha berbuat baik kepada semua orang.', icon: 'temple', accent: '#a78bfa' },
    { id: 'nasionalis', title: 'Nasionalis', description: 'Mencintai Indonesia dan menghargai sesama.', story: 'Di sekolah, Made dan Raka berbagi cerita tentang budaya daerah mereka. Mereka bangga menjadi bagian dari Indonesia.', icon: 'globe', accent: '#38bdf8' }
  ];

  function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }

  // ---------------- Karakter & Habit State (persisted daily) ----------------
  function loadHabits(): Record<string, boolean> {
    if (typeof localStorage === 'undefined') return { hb1: true };

    let raw: string | null;
    try {
      raw = localStorage.getItem(HABIT_KEY);
    } catch {
      onNotify('Progress habit tidak dapat dibaca dari perangkat.');
      return { hb1: true };
    }
    if (!raw) return { hb1: true };

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      onNotify('Data progress habit tidak valid; progress dimulai kembali.');
      return {};
    }

    if (!isRecord(parsed)) {
      onNotify('Data progress habit tidak valid; progress dimulai kembali.');
      return {};
    }

    const validHabits: Record<string, boolean> = {};
    for (const habit of HABIT_CARDS) {
      const saved = parsed[habit.id];
      if (typeof saved === 'boolean') validHabits[habit.id] = saved;
    }
    return validHabits;
  }

  let completedHabits = $state<Record<string, boolean>>(loadHabits());

  function saveHabits(): void {
    try {
      localStorage.setItem(HABIT_KEY, JSON.stringify(completedHabits));
    } catch {
      onNotify('Progress habit berubah, tetapi tidak dapat disimpan di perangkat.');
    }
  }

  const completedCount = $derived(HABIT_CARDS.filter((habit) => completedHabits[habit.id]).length);
  const habitProgress = $derived(Math.round((completedCount / HABIT_CARDS.length) * 100));

  function toggleHabit(habitId: string): void {
    const habit = HABIT_CARDS.find((item) => item.id === habitId);
    if (!habit) throw new RangeError(`Habit tidak ditemukan: ${habitId}`);
    const next = !completedHabits[habit.id];
    completedHabits = { ...completedHabits, [habit.id]: next };
    saveHabits();
    onNotify(next ? `Selesai: ${habit.title} (+${habit.stars} bintang)` : `Dibatalkan: ${habit.title}`);
  }

  let characterFocus = $state({ row: 0, col: 0 });

  // Geometri track "Semua Karakter" (selaras dengan CSS .character-card / .character-cards).
  const CHAR_CARD_W = 160;
  const CHAR_GAP = 12;
  const CHAR_PAD = 6;
  const CHAR_MARGIN = 28;
  let charViewportW = $state(0);
  let charOffsetX = $state(0);

  function computeCharOffset(col: number): number {
    const trackW = CHAR_PAD * 2 + CHAR_CARD_W * CHARACTER_CARDS.length + CHAR_GAP * (CHARACTER_CARDS.length - 1);
    const maxOffset = Math.max(0, trackW - charViewportW);
    const left = CHAR_PAD + col * (CHAR_CARD_W + CHAR_GAP);
    const right = left + CHAR_CARD_W;
    let next = charOffsetX;
    if (right - next > charViewportW - CHAR_MARGIN) next = right - charViewportW + CHAR_MARGIN;
    if (left - next < CHAR_MARGIN) next = left - CHAR_MARGIN;
    return Math.min(Math.max(next, 0), maxOffset);
  }

  function setCharacterFocus(row: number, col: number): void {
    characterFocus = { row, col };
    onFocusControl(row, col);
    if (row === 4 && charViewportW > 0) charOffsetX = computeCharOffset(col);
  }

  // Sinkronisasi dua arah: saat focusManager menggerakkan zona hero dari luar
  // (ArrowUp dari baris konten, ArrowDown dari TopBar, ArrowRight dari Sidebar),
  // characterFocus internal harus ikut berpindah agar highlight terlihat.
  // Nilai sudah di-clamp per-baris oleh focusManager; di sini di-clamp ulang
  // defensif (baris habit 0-3 = 2 kolom, baris karakter 4 = N kartu).
  $effect(() => {
    if (!heroActive || mode !== 'character') return;
    const row = Math.max(0, Math.min(4, heroRow));
    const maxCol = row === 4 ? CHARACTER_CARDS.length - 1 : 1;
    const col = Math.max(0, Math.min(maxCol, heroCol));
    if (characterFocus.row === row && characterFocus.col === col) return;
    characterFocus = { row, col };
    if (row === 4 && charViewportW > 0) charOffsetX = computeCharOffset(col);
  });

  function playCharacterStory(index: number): void {
    const character = CHARACTER_CARDS[index];
    if (!character) throw new RangeError(`Karakter tidak ditemukan: ${index}`);
    player.load({
      id: `character-story-${character.id}`,
      title: `Cerita ${character.title}`,
      duration: 75,
      kind: 'news',
      subtitle: 'Karakter & Habit',
      category: 'Cerita Karakter',
      icon: character.icon,
      gradient: `linear-gradient(135deg, ${character.accent}, #12193d)`,
      description: character.story
    });
    onNotify(`Memutar cerita ${character.title}`);
  }

  function activateCharacterCell(row: number, col: number): void {
    if (row >= 0 && row < 4 && col >= 0 && col < 2) {
      const habit = HABIT_CARDS[row * 2 + col];
      if (habit) toggleHabit(habit.id);
    } else if (row === 4 && col >= 0 && col < CHARACTER_CARDS.length) {
      playCharacterStory(col);
    }
  }

  function handleCharacterKeydown(event: KeyboardEvent): void {
    if (mode !== 'character' || !heroActive) return;

    if (event.key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      activateCharacterCell(characterFocus.row, characterFocus.col);
      return;
    }

    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    if (event.key === 'ArrowLeft' && characterFocus.col === 0) return;
    if (event.key === 'ArrowUp' && characterFocus.row === 0) return;
    // Baris terbawah grid Karakter: serahkan ke focusManager (bisa turun ke
    // baris konten di bawah bila katalog 'character' terisi via API).
    if (event.key === 'ArrowDown' && characterFocus.row === 4) return;

    event.preventDefault();
    event.stopPropagation();

    let { row, col } = characterFocus;
    if (event.key === 'ArrowLeft') col -= 1;
    if (event.key === 'ArrowRight') {
      col = row === 4 ? Math.min(col + 1, CHARACTER_CARDS.length - 1) : Math.min(col + 1, 1);
    }
    if (event.key === 'ArrowUp') {
      if (row === 4) {
        row = 3;
        col = Math.min(col, 1);
      } else {
        row -= 1;
      }
    }
    if (event.key === 'ArrowDown') {
      if (row < 3) row += 1;
      else if (row === 3) row = 4;
    }

    setCharacterFocus(row, col);
  }

  // ---------------- Proyek & Eksplorasi Live Preview State ----------------
  let selectedSimIdx = $state(0);
  let simStepIdx = $state(0);

  const activePreset = $derived(INTERACTIVE_SIM_PRESETS[selectedSimIdx] ?? INTERACTIVE_SIM_PRESETS[0]);
  const currentStep = $derived(activePreset.steps[simStepIdx] ?? activePreset.steps[0]);
  const simProgress = $derived(Math.round(((simStepIdx + 1) / activePreset.steps.length) * 100));

  function pickPreset(idx: number): void {
    selectedSimIdx = idx;
    simStepIdx = 0;
  }

  function stepSim(delta: number): void {
    const n = activePreset.steps.length;
    simStepIdx = (simStepIdx + delta + n) % n;
  }

  export function activateCurrent(): void {
    if (!heroActive) return;
    if (mode === 'character') {
      activateCharacterCell(characterFocus.row, characterFocus.col);
      return;
    }

    // mode === 'projects'
    if (heroRow === 0) {
      pickPreset(heroCol);
      onNotify(`Pratinjau: ${INTERACTIVE_SIM_PRESETS[heroCol].title}`);
    } else if (heroRow === 1) {
      if (heroCol === 0) stepSim(-1);
      else if (heroCol === 1) stepSim(1);
      else onLaunchSim(activePreset);
    }
  }
</script>

<svelte:window onkeydowncapture={handleCharacterKeydown} />

<section
  class="stage"
  class:compressed
  class:character-mode={mode === 'character'}
  aria-label={mode === 'character' ? 'Papan Kebiasaan Keluarga' : 'Panggung Simulasi Interaktif'}
>
  <div
    class="stage-bg"
    style:background={mode === 'character'
      ? 'linear-gradient(135deg, #0b1936 0%, #102a29 52%, #12193d 100%)'
      : activePreset.theme.gradient}
  ></div>
  <div class="stage-scrim"></div>

  {#if mode === 'character'}
    <div class="stage-inner character-inner">
      <div class="character-dashboard">
        <div class="character-banner">
          <article class="featured-value">
            <div class="featured-copy">
              <span class="featured-kicker">Fokus Karakter Hari Ini</span>
              <span class="character-badge">KARAKTER</span>
              <h1>Empati</h1>
              <p>Merasakan dan memahami perasaan orang lain</p>
            </div>
            <span class="featured-emblem" aria-hidden="true">
              <Icon name="heart" size={48} strokeWidth={1.7} />
            </span>
          </article>

          <section class="reflection-card" aria-label="Refleksi dan progres hari ini">
            <div class="reflection-heading">
              <span>REFLEKSI &amp; PROGRES HARI INI</span>
              <strong>{completedCount}/8 Habit Selesai</strong>
            </div>
            <div
              class="habit-progress"
              role="progressbar"
              aria-label="Progres habit hari ini"
              aria-valuemin={0}
              aria-valuemax={8}
              aria-valuenow={completedCount}
            >
              <div class="habit-progress-fill" style:width={`${habitProgress}%`}></div>
            </div>
            <p class="reflection-question">Karakter apa yang ingin paling kamu kuatkan minggu ini?</p>
          </section>
        </div>

        {#if !compressed}
          <div class="habit-grid" aria-label="Checklist Habit Hari Ini">
            {#each HABIT_CARDS as habit, i (habit.id)}
              {@const row = Math.floor(i / 2)}
              {@const col = i % 2}
              {@const done = !!completedHabits[habit.id]}
              {@const focused = heroActive && characterFocus.row === row && characterFocus.col === col}
              <button
                type="button"
                class="habit-card"
                class:done
                class:focused
                aria-pressed={done}
                onclick={() => toggleHabit(habit.id)}
                onmouseenter={() => setCharacterFocus(row, col)}
              >
                <span class="h-icon" style:color={habit.accent}>
                  <Icon name={habit.icon} size={26} />
                </span>
                <span class="h-copy">
                  <strong class="h-title">{habit.title}</strong>
                  <span class="h-desc">{habit.description}</span>
                </span>
                <span class="h-check" class:on={done} aria-hidden="true">
                  <Icon name={done ? 'check' : 'star'} size={16} strokeWidth={2.5} />
                </span>
              </button>
            {/each}
          </div>

          <section class="character-lane" aria-label="Semua Karakter">
            <div class="lane-heading">
              <h2>Semua Karakter</h2>
              <span>Pilih untuk mendengar cerita</span>
            </div>
            <div class="character-viewport" bind:clientWidth={charViewportW}>
            <div class="character-cards" style:transform={`translate3d(-${charOffsetX}px, 0, 0)`}>
              {#each CHARACTER_CARDS as character, i (character.id)}
                {@const focused = heroActive && characterFocus.row === 4 && characterFocus.col === i}
                <button
                  type="button"
                  class="character-card"
                  class:focused
                  aria-label={`Putar cerita ${character.title}: ${character.description}`}
                  onclick={() => {
                    setCharacterFocus(4, i);
                    playCharacterStory(i);
                  }}
                  onmouseenter={() => setCharacterFocus(4, i)}
                >
                  <span class="character-icon" style:color={character.accent}>
                  <Icon name={character.icon} size={24} />
                  </span>
                  <strong>{character.title}</strong>
                  <span class="character-description">{character.description}</span>
                </button>
              {/each}
            </div>
            </div>
          </section>
        {/if}
      </div>
    </div>
  {:else}
    <div class="stage-inner">
      <div class="stage-head">
        <div class="head-copy">
          <span class="kicker">
            <Icon name="rocket" size={15} />
            EKSPLORASI INTERAKTIF TV
          </span>
          <h1>{activePreset.title}</h1>
        </div>

        <div class="sim-tabs">
          {#each INTERACTIVE_SIM_PRESETS as preset, i (preset.id)}
            {@const selected = i === selectedSimIdx}
            {@const focused = heroActive && heroRow === 0 && heroCol === i}
            <button
              type="button"
              class="tab-pill"
              class:selected
              class:focused
              onclick={() => pickPreset(i)}
              onmouseenter={() => onFocusControl(0, i)}
            >
              <Icon name={preset.theme.icon} size={16} />
              <span>{preset.title.split(' ')[0]} {preset.title.split(' ')[1] ?? ''}</span>
            </button>
          {/each}
        </div>
      </div>

      {#if !compressed}
        <div class="sim-live">
          <div class="orb-box">
            <div class="orb-ring"></div>
            <div class="orb-core" style:color={activePreset.theme.accent}>
              <Icon name={currentStep.icon} size={56} strokeWidth={1.4} />
            </div>
          </div>

          <div class="sim-info">
            <div class="step-meta">
              <span class="step-badge">LANGKAH {simStepIdx + 1} / {activePreset.steps.length}</span>
              <span class="step-ctrl">{activePreset.controls}</span>
            </div>
            <strong class="step-title">{currentStep.label}</strong>
            <p class="step-hint">{currentStep.hint}</p>

            <div class="step-chips">
              {#each activePreset.steps as st, sIdx (st.label)}
                <span class="schip" class:active={sIdx === simStepIdx} class:passed={sIdx < simStepIdx}>
                  {st.label}
                </span>
              {/each}
            </div>

            <div class="sim-bar">
              <div class="sim-fill" style:width={`${simProgress}%`}></div>
            </div>
          </div>
        </div>

        <div class="stage-actions">
          <button
            type="button"
            class="sbtn secondary"
            class:focused={heroActive && heroRow === 1 && heroCol === 0}
            onclick={() => stepSim(-1)}
            onmouseenter={() => onFocusControl(1, 0)}
          >
            <Icon name="chevLeft" size={18} />
            <span>Langkah Sebelumnya</span>
          </button>

          <button
            type="button"
            class="sbtn primary"
            class:focused={heroActive && heroRow === 1 && heroCol === 1}
            onclick={() => stepSim(1)}
            onmouseenter={() => onFocusControl(1, 1)}
          >
            <Icon name="play" size={18} />
            <span>Jalankan Langkah</span>
          </button>

          <button
            type="button"
            class="sbtn secondary"
            class:focused={heroActive && heroRow === 1 && heroCol === 2}
            onclick={() => onLaunchSim(activePreset)}
            onmouseenter={() => onFocusControl(1, 2)}
          >
            <Icon name="rocket" size={18} />
            <span>Buka Simulasi Penuh</span>
          </button>
        </div>
      {/if}
    </div>
  {/if}
</section>

<style>
  .stage {
    position: relative;
    height: 440px;
    border-radius: 20px;
    overflow: hidden;
    background: var(--bg-top);
    border: 1px solid rgba(255, 255, 255, 0.1);
    transition: height 240ms cubic-bezier(0.22, 1, 0.36, 1);
    flex-shrink: 0;
  }

  .stage.compressed {
    height: 136px;
  }

  .stage.character-mode {
    height: auto;
  }

  .stage.character-mode.compressed {
    height: auto;
  }

  .stage-bg {
    position: absolute;
    inset: 0;
    opacity: 0.72;
    transition: background 240ms ease-out;
  }

  .stage-scrim {
    position: absolute;
    inset: 0;
    background:
      linear-gradient(90deg, rgba(6, 9, 26, 0.92) 0%, rgba(6, 9, 26, 0.65) 55%, rgba(6, 9, 26, 0.48) 100%),
      linear-gradient(0deg, var(--bg-base) 0%, rgba(6, 9, 26, 0.45) 35%, transparent 100%);
  }

  .stage-inner {
    position: relative;
    z-index: 2;
    height: 100%;
    padding: 22px 32px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 14px;
  }

  .stage.compressed .stage-inner {
    padding: 18px 32px;
    justify-content: center;
  }

  .stage.character-mode .character-inner {
    height: auto;
    padding: 18px 22px;
  }

  .character-dashboard {
    display: flex;
    flex-direction: column;
    flex: none;
    gap: 20px;
  }

  .character-banner {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 12px;
    min-width: 0;
  }

  .featured-value,
  .reflection-card {
    min-width: 0;
    border-radius: 16px;
    border: 1px solid rgba(255, 255, 255, 0.14);
    background: rgba(18, 25, 61, 0.88);
  }

  .featured-value {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 14px 20px;
    background: linear-gradient(110deg, rgba(124, 58, 237, 0.32), rgba(18, 25, 61, 0.9));
    border-color: rgba(192, 132, 252, 0.36);
  }

  .featured-copy {
    min-width: 0;
  }

  .character-badge {
    display: inline-flex;
    margin-top: 4px;
    padding: 4px 10px;
    border-radius: 999px;
    color: #e9d5ff;
    background: rgba(124, 58, 237, 0.36);
    font-size: 12px;
    font-weight: 900;
    letter-spacing: 0.8px;
  }

  .featured-kicker {
    display: block;
    color: #c4b5fd;
    font-size: 12px;
    font-weight: 800;
    line-height: 1.1;
  }

  .featured-value h1 {
    margin-top: 5px;
    color: var(--text);
    font-size: 32px;
    font-weight: 900;
    line-height: 1.05;
  }

  .featured-value p {
    margin-top: 5px;
    color: rgba(243, 245, 255, 0.84);
    font-size: 16px;
    line-height: 1.35;
  }

  .featured-emblem {
    width: 64px;
    height: 64px;
    flex: 0 0 64px;
    display: grid;
    place-items: center;
    border-radius: 18px;
    color: #fda4af;
    background: rgba(251, 113, 133, 0.14);
    border: 1px solid rgba(251, 113, 133, 0.32);
  }

  .reflection-card {
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 8px;
    padding: 12px 18px;
    background: linear-gradient(115deg, rgba(20, 83, 45, 0.24), rgba(18, 25, 61, 0.9));
  }

  .reflection-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    color: var(--muted);
    font-size: 13px;
    font-weight: 800;
    letter-spacing: 0.55px;
  }

  .reflection-heading strong {
    flex: 0 0 auto;
    color: var(--green);
    font-size: 16px;
    letter-spacing: 0;
  }

  .habit-progress {
    height: 7px;
    overflow: hidden;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.12);
  }

  .habit-progress-fill {
    height: 100%;
    border-radius: inherit;
    background: linear-gradient(90deg, #22c55e, #86efac);
    transition: width 300ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .reflection-question {
    color: rgba(243, 245, 255, 0.88);
    font-size: 15px;
    line-height: 1.3;
  }

  .stage.character-mode.compressed .character-inner {
    padding: 8px 22px;
  }

  .stage.character-mode.compressed .character-dashboard {
    gap: 0;
  }

  .stage.character-mode.compressed .reflection-question {
    display: none;
  }

  .stage.character-mode.compressed .featured-value,
  .stage.character-mode.compressed .reflection-card {
    padding: 8px 14px;
  }

  .stage.character-mode.compressed .featured-value h1 {
    font-size: 19px;
  }

  .stage.character-mode.compressed .featured-emblem {
    width: 42px;
    height: 42px;
    flex-basis: 42px;
  }

  .stage-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
  }

  .head-copy {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .kicker {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    font-weight: 800;
    letter-spacing: 0.7px;
    color: var(--gold);
  }

  .head-copy h1 {
    font-size: 34px;
    font-weight: 800;
    line-height: 1.1;
    color: var(--text);
  }

  /* Habit Board */
  .habit-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
    flex: none;
  }

  .habit-card {
    min-width: 0;
    padding: 12px 16px;
    border-radius: 13px;
    background: rgba(18, 25, 61, 0.86);
    border: 1px solid rgba(255, 255, 255, 0.12);
    display: grid;
    grid-template-columns: 38px minmax(0, 1fr) 28px;
    align-items: center;
    gap: 10px;
    transition: transform 160ms ease-out, border-color 160ms ease-out, background-color 160ms ease-out, box-shadow 160ms ease-out;
    will-change: transform;
  }

  .habit-card.done {
    background: rgba(20, 83, 45, 0.42);
    border-color: rgba(74, 222, 128, 0.5);
  }

  .habit-card.focused {
    transform: translate3d(0, 0, 0) scale(1.015);
    border-color: var(--focus);
    box-shadow: 0 0 0 3px var(--focus), 0 12px 26px rgba(6, 9, 26, 0.75);
    z-index: 4;
  }

  .h-copy {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }

  .h-icon {
    width: 36px;
    height: 36px;
    border-radius: 10px;
    display: grid;
    place-items: center;
    background: rgba(6, 9, 26, 0.55);
  }

  .h-check {
    width: 26px;
    height: 26px;
    border-radius: 999px;
    display: grid;
    place-items: center;
    background: rgba(255, 255, 255, 0.08);
    color: var(--muted);
  }

  .h-check.on {
    background: var(--green-2);
    color: #ffffff;
  }

  .h-title {
    font-size: 18px;
    font-weight: 800;
    line-height: 1.25;
    color: var(--text);
  }

  .h-desc {
    font-size: 13px;
    line-height: 1.35;
    color: var(--muted);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .character-lane {
    display: flex;
    flex-direction: column;
    gap: 7px;
    margin-top: 8px;
    min-width: 0;
  }

  .lane-heading {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
  }

  .lane-heading h2 {
    color: var(--text);
    font-size: 20px;
    font-weight: 800;
  }

  .lane-heading > span {
    color: var(--muted);
    font-size: 13px;
  }

  .character-viewport {
    min-width: 0;
    overflow: hidden;
    scrollbar-width: none;
    -ms-overflow-style: none;
  }

  .character-viewport::-webkit-scrollbar {
    display: none;
  }

  .character-cards {
    display: flex;
    gap: 12px;
    width: max-content;
    padding: 6px 6px 8px;
    transform: translate3d(0, 0, 0);
    transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
    will-change: transform;
  }

  .character-card {
    flex: 0 0 160px;
    min-height: 106px;
    padding: 9px 10px;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    overflow: hidden;
    border-radius: 12px;
    border: 1px solid rgba(255, 255, 255, 0.12);
    background: rgba(18, 25, 61, 0.88);
    color: var(--text);
    text-align: left;
    transition: transform 160ms ease-out, border-color 160ms ease-out, box-shadow 160ms ease-out;
  }

  .character-card.focused {
    transform: scale(1.04);
    border-color: var(--focus);
    box-shadow: 0 0 0 2px var(--focus);
    z-index: 4;
  }

  .character-icon {
    height: 25px;
    display: flex;
    align-items: center;
  }

  .character-card strong {
    width: 100%;
    overflow: hidden;
    color: var(--text);
    font-size: 14px;
    font-weight: 800;
    line-height: 1.2;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .character-description {
    display: -webkit-box;
    overflow: hidden;
    color: var(--muted);
    font-size: 11px;
    line-height: 1.3;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
  }

  /* Projects Live Sim */
  .sim-tabs {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .tab-pill {
    height: 38px;
    padding: 0 14px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    gap: 7px;
    font-size: 14px;
    font-weight: 700;
    color: var(--muted);
    background: rgba(18, 25, 61, 0.85);
    border: 2px solid rgba(255, 255, 255, 0.14);
    transition: transform 140ms ease-out, border-color 140ms ease-out, color 140ms ease-out;
  }

  .tab-pill.selected {
    color: var(--text);
    background: rgba(124, 58, 237, 0.38);
    border-color: var(--violet-2);
  }

  .tab-pill.focused {
    transform: translate3d(0, 0, 0) scale(1.06);
    color: #ffffff;
    border-color: var(--focus);
    box-shadow: 0 0 0 2px var(--focus);
  }

  .sim-live {
    flex: 1;
    min-height: 0;
    border-radius: 16px;
    padding: 22px 28px;
    background: rgba(6, 9, 26, 0.62);
    border: 1px solid rgba(255, 255, 255, 0.12);
    display: grid;
    grid-template-columns: 180px 1fr;
    gap: 28px;
    align-items: center;
  }

  .orb-box {
    position: relative;
    width: 164px;
    height: 164px;
    display: grid;
    place-items: center;
  }

  .orb-ring {
    position: absolute;
    inset: 0;
    border-radius: 50%;
    border: 2px dashed rgba(255, 255, 255, 0.25);
  }

  .orb-core {
    width: 124px;
    height: 124px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: radial-gradient(circle at 32% 30%, rgba(255, 255, 255, 0.2), rgba(18, 25, 61, 0.9));
    border: 2px solid rgba(255, 255, 255, 0.35);
    box-shadow: 0 0 28px rgba(96, 165, 250, 0.35);
  }

  .sim-info {
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-width: 0;
  }

  .step-meta {
    display: flex;
    align-items: center;
    gap: 14px;
  }

  .step-badge {
    padding: 4px 12px;
    border-radius: 6px;
    font-size: 12px;
    font-weight: 800;
    color: #090e26;
    background: var(--gold);
  }

  .step-ctrl {
    font-size: 14px;
    font-weight: 600;
    color: var(--muted);
  }

  .step-title {
    font-size: 30px;
    font-weight: 800;
    color: var(--text);
  }

  .step-hint {
    font-size: 17px;
    line-height: 1.4;
    color: rgba(243, 245, 255, 0.85);
  }

  .step-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 2px;
  }

  .schip {
    padding: 4px 12px;
    border-radius: 999px;
    font-size: 13px;
    font-weight: 700;
    color: var(--muted);
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.12);
  }

  .schip.active {
    color: #090e26;
    background: var(--gold);
    border-color: var(--gold);
  }

  .schip.passed {
    color: var(--green);
    border-color: rgba(74, 222, 128, 0.45);
  }

  .sim-bar {
    height: 6px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.14);
    overflow: hidden;
    margin-top: 4px;
  }

  .sim-fill {
    height: 100%;
    border-radius: 999px;
    background: linear-gradient(90deg, var(--blue-accent), var(--violet-2));
    transition: width 200ms ease-out;
  }

  /* Shared Bottom Action Row */
  .stage-actions {
    display: flex;
    align-items: center;
    gap: 14px;
  }

  .sbtn {
    height: 48px;
    padding: 0 22px;
    border-radius: 10px;
    display: inline-flex;
    align-items: center;
    gap: 9px;
    font-size: 16px;
    font-weight: 700;
    transition: transform 150ms ease-out, box-shadow 150ms ease-out;
  }

  .sbtn.primary {
    background: linear-gradient(90deg, var(--violet), var(--violet-2));
    color: #ffffff;
    border: 2px solid rgba(255, 255, 255, 0.18);
  }

  .sbtn.secondary {
    background: rgba(18, 25, 61, 0.88);
    color: var(--text);
    border: 2px solid rgba(255, 255, 255, 0.2);
  }

  .sbtn.focused {
    transform: translate3d(0, 0, 0) scale(1.06);
    border-color: var(--focus);
    box-shadow: 0 0 0 3px var(--focus), 0 8px 22px rgba(124, 58, 237, 0.45);
  }
</style>
