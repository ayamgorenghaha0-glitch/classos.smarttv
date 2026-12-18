<script lang="ts">
  import { tick } from 'svelte';
  import Icon from './Icon.svelte';
  import { focusable } from '../nav/focusable';
  import { nav } from '../nav/nav.svelte';
  import { planFor, type LearnMaterial } from '../data/learnSession';

  interface Props {
    material: LearnMaterial;
    onclose: () => void;
    onaction: (message: string) => void;
  }
  let { material, onclose, onaction }: Props = $props();

  type Stage = 'video' | 'quiz' | 'done';

  const plan = $derived(planFor(material));

  let stage = $state<Stage>('video');
  let qi = $state(0); // index pertanyaan aktif
  let sel = $state<number | null>(null); // opsi terpilih (belum/belum dinilai)
  let revealed = $state<number | null>(null); // opsi yang sudah dinilai
  let score = $state(0);
  let answers = $state<boolean[]>([]);

  const question = $derived(plan.questions[qi]);
  const totalQ = $derived(plan.questions.length);
  const progress = $derived(Math.round(((qi + (stage === 'done' ? 1 : 0)) / totalQ) * 100));
  const stars = $derived(score >= totalQ ? 3 : score >= Math.ceil(totalQ / 2) ? 2 : 1);

  // ---------- Subtitle berjalan (typewriter) + narasi TTS ----------
  let spoken = $state('');
  let charCount = $state(0);
  let timer: ReturnType<typeof setInterval> | undefined;

  function stopSpeech(): void {
    try {
      window.speechSynthesis?.cancel();
    } catch {
      /* speechSynthesis tidak tersedia */
    }
  }

  function speak(text: string): void {
    stopSpeech();
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'id-ID';
    u.rate = 0.95;
    try {
      const idVoice = window.speechSynthesis
        .getVoices()
        .find((v) => v.lang?.toLowerCase().startsWith('id'));
      if (idVoice) u.voice = idVoice;
    } catch {
      /* voices belum siap */
    }
    window.speechSynthesis.speak(u);
  }

  /** Putar narasi + buka subtitle berjalan (reveal per karakter). */
  function startNarration(text: string): void {
    spoken = text;
    charCount = 0;
    if (timer) clearInterval(timer);
    timer = setInterval(() => {
      charCount += 3;
      if (charCount >= spoken.length) {
        if (timer) clearInterval(timer);
        timer = undefined;
      }
    }, 30);
    speak(text);
  }

  const subtitle = $derived(spoken.slice(0, charCount));

  // Setiap tahap punya tombol berbeda — daftarkan ulang fokus ke item pertama.
  $effect(() => {
    const s = stage;
    void s;
    void tick().then(() => nav.focus('learn', 0));
  });

  $effect(() => {
    startNarration(plan.narration);
    return () => {
      if (timer) clearInterval(timer);
      stopSpeech();
    };
  });

  // ---------- Alur tahap ----------
  function toQuiz(): void {
    stage = 'quiz';
    qi = 0;
    sel = null;
    revealed = null;
    answers = [];
    score = 0;
    stopSpeech();
    onaction(`Latihan: ${material.title}`);
  }

  function pickOption(i: number): void {
    if (revealed !== null) return; // sudah dinilai — tunggu Lanjut
    sel = i;
    revealed = i;
    const ok = i === question.answer;
    answers = [...answers, ok];
    if (ok) score += 1;
    onaction(ok ? 'Benar! Hebat sekali' : 'Belum tepat — coba lagi di soal berikutnya');
  }

  function nextQuestion(): void {
    if (qi < totalQ - 1) {
      qi += 1;
      sel = null;
      revealed = null;
    } else {
      stage = 'done';
      stopSpeech();
      onaction(`Sesi belajar selesai: ${material.title} — ${score}/${totalQ} benar`);
    }
  }

  function finish(): void {
    stopSpeech();
    onclose();
  }

  function optionState(i: number): string {
    if (revealed === null) return sel === i ? 'picked' : '';
    if (i === question.answer) return 'correct';
    if (i === revealed) return 'wrong';
    return 'dim';
  }
</script>

<div class="overlay">
  <div class="modal" role="dialog" aria-modal="true" aria-label={`Sesi belajar ${material.title}`}>
    <header class="mhead">
      <span class="mtitle">
        <Icon name={material.icon ?? 'cap'} size={32} strokeWidth={1.6} />
        {material.title}
      </span>
      <span class="msteps">
        {#each ['Video', 'Latihan', 'Selesai'] as s, i (s)}
          <span
            class="chip"
            class:on={(['video', 'quiz', 'done'] as Stage[])[i] === stage}
            class:done={(['video', 'quiz', 'done'] as Stage[]).indexOf(stage) > i}
          >
            {i + 1}. {s}
          </span>
        {/each}
      </span>
    </header>

    {#if stage === 'video'}
      <!-- Tahap 1: Penjelasan visual + narasi TTS + subtitle berjalan -->
      <div class="stage-video">
        <div class="visual" style:background={material.gradient ?? 'linear-gradient(135deg,#4c1d95,#7c3aed)'}>
          <span class="orb"><Icon name={material.icon ?? 'cap'} size={120} strokeWidth={1.2} /></span>
          <span class="eq"><i></i><i></i><i></i><i></i><i></i></span>
          <span class="vcap">{material.category ?? 'Materi Belajar'}</span>
        </div>
        <div class="vbody">
          <span class="vbadge"><Icon name="play" size={18} /> Penjelasan</span>
          <strong class="vtitle">{material.title}</strong>
          <div class="subtitle-box">
            <Icon name="audio" size={22} />
            <p class="subtitle">{subtitle}<span class="caret">▍</span></p>
          </div>
          <div class="vmeta">
            <span><Icon name="clock" size={16} /> ±2 mnt</span>
            <span><Icon name="users" size={16} /> Ramah anak</span>
            <span><Icon name="audio" size={16} /> Narasi suara aktif</span>
          </div>
        </div>
      </div>
      <div class="controls">
        <button class="cbtn primary" use:focusable={{ zone: 'learn', row: 0, col: 0, onSelect: toQuiz }}>
          <Icon name="play" size={20} /> Lanjut ke Latihan
        </button>
        <button class="cbtn" use:focusable={{ zone: 'learn', row: 1, col: 0, onSelect: finish }}>
          <Icon name="back" size={20} /> Kembali
        </button>
      </div>

    {:else if stage === 'quiz' && question}
      <!-- Tahap 2: Kuis pilihan ganda D-Pad -->
      <div class="stage-quiz">
        <div class="qhead">
          <span class="qbadge">SOAL {qi + 1}/{totalQ}</span>
          <div class="qbar"><span class="qfill" style:width={`${((qi + (revealed !== null ? 1 : 0)) / totalQ) * 100}%`}></span></div>
        </div>
        <strong class="qtext">{question.q}</strong>
        <div class="opts">
          {#each question.options as opt, i (opt)}
            <button
              class="opt"
              class:picked={optionState(i) === 'picked'}
              class:correct={optionState(i) === 'correct'}
              class:wrong={optionState(i) === 'wrong'}
              class:dim={optionState(i) === 'dim'}
              use:focusable={{ zone: 'learn', row: i, col: 0, onSelect: () => pickOption(i) }}
            >
              <span class="oletter">{String.fromCharCode(65 + i)}</span>
              <span class="otext">{opt}</span>
              {#if optionState(i) === 'correct'}<Icon name="check" size={22} />{/if}
              {#if optionState(i) === 'wrong'}<Icon name="back" size={20} />{/if}
            </button>
          {/each}
        </div>
        {#if revealed !== null}
          <div class="fb" class:ok={sel === question.answer}>
            {sel === question.answer ? 'Benar! Kerja bagus.' : 'Belum tepat — pelajari lagi jawabannya.'}
          </div>
        {/if}
      </div>
      <div class="controls">
        {#if revealed !== null}
          <button
            class="cbtn primary"
            use:focusable={{ zone: 'learn', row: question.options.length, col: 0, onSelect: nextQuestion }}
          >
            <Icon name={qi < totalQ - 1 ? 'chevRight' : 'check'} size={20} />
            {qi < totalQ - 1 ? 'Soal Berikutnya' : 'Lihat Hasil'}
          </button>
        {:else}
          <span class="hint-nav"><Icon name="dpad" size={20} strokeWidth={1.6} /> Panah ↑ ↓ pilih · OK jawab</span>
        {/if}
        <button class="cbtn" use:focusable={{ zone: 'learn', row: question.options.length + 1, col: 0, onSelect: finish }}>
          <Icon name="back" size={20} /> Keluar
        </button>
      </div>

    {:else}
      <!-- Tahap 3: Ringkasan & selesai -->
      <div class="stage-done">
        <div class="dleft">
          <span class="dstars">
            {#each [0, 1, 2] as i (i)}
              <span class="star" class:on={i < stars}><Icon name="star" size={54} /></span>
            {/each}
          </span>
          <strong class="dtitle">Hebat! Sesi belajar selesai</strong>
          <span class="dscore">Skor: {score}/{totalQ} benar</span>
        </div>
        <div class="dright">
          <span class="dhead"><Icon name="book" size={22} /> Yang kamu pelajari</span>
          <ul class="points">
            {#each plan.points as p (p)}
              <li><Icon name="check" size={18} /> {p}</li>
            {/each}
          </ul>
        </div>
      </div>
      <div class="controls">
        <button class="cbtn primary" use:focusable={{ zone: 'learn', row: 0, col: 0, onSelect: finish }}>
          <Icon name="check" size={20} /> Selesai &amp; Kembali
        </button>
      </div>
    {/if}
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
    background: rgba(4, 7, 22, 0.9);
  }
  .modal {
    width: 100%;
    max-width: 1560px;
    height: 100%;
    max-height: 860px;
    border-radius: 28px;
    padding: 28px 40px 32px;
    display: grid;
    grid-template-rows: auto 1fr auto;
    grid-row-gap: 24px;
    background: linear-gradient(150deg, #1b2260 0%, #121c4d 60%, #0d1436 100%);
    border: 2px solid rgba(168, 85, 247, 0.55);
  }
  .mhead {
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: center;
  }
  .mtitle {
    font-size: 1.875rem;
    font-weight: 800;
    display: inline-flex;
    align-items: center;
    grid-column-gap: 12px;
    min-width: 0;
  }
  .msteps {
    display: inline-flex;
    grid-column-gap: 10px;
  }
  .chip {
    height: 38px;
    padding: 0 16px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    font-size: 1rem;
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

  /* ---------- Tahap video ---------- */
  .stage-video {
    display: grid;
    grid-template-columns: 520px 1fr;
    grid-column-gap: 32px;
    min-height: 0;
  }
  .visual {
    position: relative;
    border-radius: 24px;
    overflow: hidden;
    border: 2px solid rgba(255, 255, 255, 0.18);
    display: grid;
    place-items: center;
    color: #fff;
  }
  .orb {
    width: 190px;
    height: 190px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: radial-gradient(circle at 35% 30%, rgba(255, 255, 255, 0.28), rgba(8, 13, 36, 0.55));
    border: 3px solid rgba(255, 255, 255, 0.55);
    box-shadow: 0 0 40px 8px rgba(96, 165, 250, 0.45);
    animation: pulse 1.6s ease-in-out infinite;
  }
  @keyframes pulse {
    0%, 100% { transform: scale(1); }
    50% { transform: scale(1.05); }
  }
  .eq {
    position: absolute;
    bottom: 26px;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    align-items: flex-end;
    gap: 8px;
    height: 44px;
  }
  .eq i {
    width: 9px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.9);
    animation: eq 0.9s ease-in-out infinite;
  }
  .eq i:nth-child(2) { animation-delay: 0.15s; }
  .eq i:nth-child(3) { animation-delay: 0.3s; }
  .eq i:nth-child(4) { animation-delay: 0.45s; }
  .eq i:nth-child(5) { animation-delay: 0.6s; }
  @keyframes eq {
    0%, 100% { height: 10px; }
    50% { height: 40px; }
  }
  .vcap {
    position: absolute;
    left: 20px;
    bottom: 20px;
    height: 36px;
    padding: 0 16px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    font-size: 1rem;
    font-weight: 800;
    background: rgba(8, 13, 36, 0.65);
    border: 2px solid rgba(255, 255, 255, 0.4);
  }
  .vbody {
    display: grid;
    grid-template-rows: auto auto 1fr auto;
    grid-row-gap: 14px;
    align-content: start;
    min-width: 0;
  }
  .vbadge {
    height: 36px;
    padding: 0 16px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    grid-column-gap: 8px;
    justify-self: start;
    font-size: 1rem;
    font-weight: 800;
    color: var(--gold);
    background: rgba(8, 13, 36, 0.55);
    border: 2px solid var(--gold);
  }
  .vtitle {
    font-size: 2.375rem;
    font-weight: 800;
    line-height: 1.15;
  }
  .subtitle-box {
    display: grid;
    grid-template-columns: auto 1fr;
    grid-column-gap: 14px;
    align-items: start;
    border-radius: 18px;
    padding: 20px 24px;
    background: rgba(8, 13, 36, 0.55);
    border: 2px solid rgba(255, 255, 255, 0.18);
    color: #cbd5f0;
  }
  .subtitle-box :global(svg) {
    color: var(--violet-2);
    margin-top: 4px;
  }
  .subtitle {
    font-size: 1.5rem;
    font-weight: 600;
    line-height: 1.5;
    min-height: 108px;
  }
  .caret {
    color: var(--gold);
    animation: blink 0.8s steps(1) infinite;
  }
  @keyframes blink {
    50% { opacity: 0; }
  }
  .vmeta {
    display: flex;
    gap: 18px;
    font-size: 1rem;
    font-weight: 700;
    color: var(--muted);
  }
  .vmeta span {
    display: inline-flex;
    align-items: center;
    grid-column-gap: 6px;
  }

  /* ---------- Tahap kuis ---------- */
  .stage-quiz {
    display: grid;
    grid-template-rows: auto auto 1fr auto;
    grid-row-gap: 20px;
    align-content: start;
  }
  .qhead {
    display: grid;
    grid-column-gap: 16px;
    align-items: center;
  }
  .qbadge {
    justify-self: start;
    height: 38px;
    padding: 0 18px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    font-size: 1.0625rem;
    font-weight: 800;
    letter-spacing: 0.5px;
    color: var(--gold);
    background: rgba(8, 13, 36, 0.6);
    border: 2px solid var(--gold);
  }
  .qbar {
    height: 12px;
    border-radius: 999px;
    background: rgba(8, 13, 36, 0.55);
    overflow: hidden;
  }
  .qfill {
    display: block;
    height: 100%;
    border-radius: 999px;
    background: linear-gradient(90deg, #facc15, #fb923c);
    transition: width 240ms ease-out;
  }
  .qtext {
    font-size: 2.125rem;
    font-weight: 800;
    line-height: 1.25;
  }
  .opts {
    display: grid;
    grid-template-columns: 1fr 1fr;
    grid-column-gap: 18px;
    grid-row-gap: 14px;
    align-content: start;
  }
  .opt {
    min-height: 86px;
    border-radius: 18px;
    padding: 14px 20px;
    display: grid;
    grid-template-columns: auto 1fr auto;
    grid-column-gap: 16px;
    align-items: center;
    text-align: left;
    background: rgba(255, 255, 255, 0.08);
    border: 2px solid rgba(255, 255, 255, 0.28);
  }
  .oletter {
    width: 46px;
    height: 46px;
    border-radius: 12px;
    display: grid;
    place-items: center;
    font-size: 1.25rem;
    font-weight: 800;
    color: #1e1b4b;
    background: var(--gold);
    flex-shrink: 0;
  }
  .otext {
    font-size: 1.4375rem;
    font-weight: 700;
    line-height: 1.25;
  }
  .opt.correct {
    background: rgba(21, 128, 61, 0.55);
    border-color: #4ade80;
  }
  .opt.correct .oletter {
    background: #4ade80;
    color: #052e16;
  }
  .opt.wrong {
    background: rgba(159, 18, 57, 0.5);
    border-color: #fb7185;
  }
  .opt.wrong .oletter {
    background: #fb7185;
    color: #4c0519;
  }
  .opt.dim {
    opacity: 0.45;
  }
  .fb {
    justify-self: start;
    height: 46px;
    padding: 0 22px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    font-size: 1.1875rem;
    font-weight: 800;
    color: #fecdd3;
    background: rgba(159, 18, 57, 0.45);
    border: 2px solid rgba(251, 113, 133, 0.6);
  }
  .fb.ok {
    color: #bbf7d0;
    background: rgba(21, 128, 61, 0.5);
    border-color: rgba(74, 222, 128, 0.7);
  }
  .hint-nav {
    display: inline-flex;
    align-items: center;
    grid-column-gap: 8px;
    font-size: 1.0625rem;
    font-weight: 700;
    color: var(--muted);
    align-self: center;
  }

  /* ---------- Tahap selesai ---------- */
  .stage-done {
    display: grid;
    grid-template-columns: 420px 1fr;
    grid-column-gap: 40px;
    align-items: center;
  }
  .dleft {
    display: grid;
    justify-items: center;
    grid-row-gap: 16px;
    text-align: center;
  }
  .dstars {
    display: inline-flex;
    grid-column-gap: 10px;
    color: rgba(255, 255, 255, 0.18);
  }
  .dstars .star.on {
    color: var(--gold);
    filter: drop-shadow(0 0 10px rgba(250, 204, 21, 0.6));
  }
  .dtitle {
    font-size: 2.25rem;
    font-weight: 800;
    line-height: 1.2;
  }
  .dscore {
    font-size: 1.375rem;
    font-weight: 700;
    color: var(--gold);
  }
  .dright {
    display: grid;
    grid-template-rows: auto 1fr;
    grid-row-gap: 14px;
  }
  .dhead {
    display: inline-flex;
    align-items: center;
    grid-column-gap: 10px;
    font-size: 1.375rem;
    font-weight: 800;
    color: var(--gold);
  }
  .points {
    display: grid;
    grid-row-gap: 12px;
    align-content: start;
    list-style: none;
    padding: 0;
    margin: 0;
  }
  .points li {
    display: flex;
    align-items: flex-start;
    grid-column-gap: 12px;
    font-size: 1.3125rem;
    font-weight: 600;
    line-height: 1.4;
    color: #eef0ff;
  }
  .points li :global(svg) {
    color: #4ade80;
    flex-shrink: 0;
    margin-top: 5px;
  }

  /* ---------- Kontrol ---------- */
  .controls {
    display: flex;
    align-items: center;
    grid-column-gap: 16px;
    justify-content: flex-start;
  }
  .cbtn {
    height: 58px;
    padding: 0 26px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    grid-column-gap: 10px;
    font-size: 1.25rem;
    font-weight: 800;
    background: rgba(255, 255, 255, 0.08);
    border: 2px solid rgba(255, 255, 255, 0.4);
  }
  .cbtn.primary {
    background: linear-gradient(90deg, #7c3aed, #a855f7);
    border-color: rgba(255, 255, 255, 0.85);
  }
</style>
