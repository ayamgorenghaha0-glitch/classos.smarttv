<script lang="ts">
  import { onDestroy, untrack } from 'svelte';
  import Icon from './Icon.svelte';
  import { planFor } from '../data/learnSession';
  import type { MediaItem } from '../types';

  interface Props {
    item: MediaItem;
    active: boolean;
    quizRow: number;
    quizCol: number;
    onUpdateGrid: (rows: number[], row?: number, col?: number) => void;
    onFocusCell: (row: number, col: number) => void;
    onClose: () => void;
    onNotify: (msg: string) => void;
  }
  let { item, active, quizRow, quizCol, onUpdateGrid, onFocusCell, onClose, onNotify }: Props =
    $props();

  type LessonStep = 1 | 2 | 3 | 4;

  // Prioritas 1: data API asli (pertanyaan/quiz/project/slide_urls → item.belajar).
  // Prioritas 2: fallback kontekstual dari judul+isi item (planFor), tanpa bank soal statis.
  const plan = $derived.by(() => {
    const b = item.belajar;
    const fallback = planFor({
      title: item.title,
      desc: item.synopsis || item.description || '',
      category: item.category,
      icon: item.theme.icon,
      gradient: item.theme.gradient
    });
    if (!b) return fallback;
    const slideBodies = b.slides.map((s) => s.body).filter(Boolean);
    return {
      narration:
        slideBodies.length > 0 ? slideBodies.join(' ') : fallback.narration,
      points:
        slideBodies.length > 0
          ? slideBodies
          : b.question.length > 0
            ? b.question
            : fallback.points,
      questions: b.quiz.length > 0 ? b.quiz : fallback.questions
    };
  });

  let currentStep = $state<LessonStep>(1);
  let qIdx = $state(0);
  let revealed = $state<number | null>(null);
  let score = $state(0);
  let audioElapsedSeconds = $state(0);
  let audioPlaying = $state(false);
  let speechTimer: ReturnType<typeof setInterval> | undefined;
  let answerTimer: ReturnType<typeof setTimeout> | undefined;

  const question = $derived(plan.questions[qIdx]);
  const totalQ = $derived(plan.questions.length);
  const audioDuration = $derived(Math.max(20, Math.ceil(plan.narration.length / 15)));
  const audioProgress = $derived(Math.round((audioElapsedSeconds / audioDuration) * 100));
  const narrationOffset = $derived(
    Math.floor((audioElapsedSeconds / audioDuration) * plan.narration.length)
  );
  const stars = $derived(
    score >= totalQ ? 3 : score >= Math.ceil(totalQ / 2) ? 2 : 1
  );
  const badge = $derived(
    stars === 3 ? 'Bintang Cemerlang' : stars === 2 ? 'Bintang Hebat' : 'Bintang Semangat'
  );

  function stopSpeech(): void {
    clearInterval(speechTimer);
    speechTimer = undefined;
    audioPlaying = false;
    window.speechSynthesis?.cancel();
  }

  function playAudio(): void {
    stopSpeech();
    if (audioElapsedSeconds >= audioDuration) audioElapsedSeconds = 0;
    audioPlaying = true;

    if (typeof window !== 'undefined' && window.speechSynthesis) {
      const utterance = new SpeechSynthesisUtterance(plan.narration.slice(narrationOffset));
      utterance.lang = 'id-ID';
      utterance.rate = 0.95;
      const voice = window.speechSynthesis
        .getVoices()
        .find((candidate) => candidate.lang?.toLowerCase().startsWith('id'));
      if (voice) utterance.voice = voice;
      window.speechSynthesis.speak(utterance);
    }

    speechTimer = setInterval(() => {
      const next = audioElapsedSeconds + 1;
      if (next >= audioDuration) {
        audioElapsedSeconds = audioDuration;
        stopSpeech();
      } else {
        audioElapsedSeconds = next;
      }
    }, 1000);
  }

  $effect(() => {
    const step = currentStep;
    const focusRows: Record<LessonStep, { rows: number[]; row: number; col: number }> = {
      1: { rows: [3, 1], row: 0, col: 0 },
      2: { rows: [1, 2], row: 1, col: 1 },
      3: { rows: [2, 2], row: 0, col: 0 },
      4: { rows: [2], row: 0, col: 1 }
    };
    const focus = focusRows[step];
    untrack(() => onUpdateGrid(focus.rows, focus.row, focus.col));
  });

  onDestroy(() => {
    stopSpeech();
    clearTimeout(answerTimer);
  });

  function toggleAudio(): void {
    if (audioPlaying) stopSpeech();
    else playAudio();
  }

  function seekAudio(seconds: number): void {
    const wasPlaying = audioPlaying;
    if (wasPlaying) stopSpeech();
    audioElapsedSeconds = Math.max(0, Math.min(audioDuration, audioElapsedSeconds + seconds));
    if (wasPlaying) playAudio();
  }

  function goToStep(step: LessonStep): void {
    stopSpeech();
    currentStep = step;
  }

  function pickOption(optIndex: number): void {
    if (currentStep !== 3 || revealed !== null || !question) return;
    clearTimeout(answerTimer);
    revealed = optIndex;
    if (optIndex === question.answer) score += 1;
    onNotify(
      optIndex === question.answer
        ? 'Benar! Kerja bagus'
        : 'Belum tepat — perhatikan jawaban yang benar'
    );
    answerTimer = setTimeout(() => {
      revealed = null;
      if (qIdx < totalQ - 1) {
        qIdx += 1;
        onFocusCell(0, 0);
      } else {
        goToStep(4);
        onNotify(`Sesi belajar selesai: ${item.title} — ${score}/${totalQ} benar`);
      }
    }, 850);
  }

  function restartLesson(): void {
    clearTimeout(answerTimer);
    qIdx = 0;
    revealed = null;
    score = 0;
    audioElapsedSeconds = 0;
    goToStep(1);
    onFocusCell(0, 0);
  }

  function formatTime(seconds: number): string {
    const minutes = Math.floor(seconds / 60).toString().padStart(2, '0');
    const remainder = (seconds % 60).toString().padStart(2, '0');
    return `${minutes}:${remainder}`;
  }

  export function activateCurrent(): void {
    if (!active) return;

    if (currentStep === 1) {
      if (quizRow === 0 && quizCol === 0) toggleAudio();
      else if (quizRow === 0 && quizCol === 1) seekAudio(-10);
      else if (quizRow === 0 && quizCol === 2) seekAudio(10);
      else if (quizRow === 1) goToStep(2);
    } else if (currentStep === 2 && quizRow === 1) {
      goToStep(quizCol === 0 ? 1 : 3);
    } else if (currentStep === 3 && revealed === null) {
      pickOption(quizRow * 2 + quizCol);
    } else if (currentStep === 4 && quizRow === 0) {
      if (quizCol === 0) restartLesson();
      else {
        stopSpeech();
        onClose();
      }
    }
  }
</script>

<section class="quiz-stage" aria-label={`Sesi Belajar ${item.title}`}>
  <header class="q-head">
    <div class="q-title">
      <div class="q-icon" style:background={item.theme.gradient}>
        <Icon name={item.theme.icon} size={26} />
      </div>
      <div>
        <span class="kicker">BELAJAR INTERAKTIF · NAVIGASI GRID 2D</span>
        <h1>{item.title}</h1>
      </div>
    </div>

    <div class="stage-tabs">
      {#each ['Dengar', 'Penjelasan', 'Kuis', 'Selesai'] as label, i (label)}
        <span class="stab" class:on={currentStep === i + 1} class:passed={currentStep > i + 1}>
          {i + 1}. {label}
        </span>
      {/each}
    </div>
  </header>

  {#if currentStep === 1}
    <div class="step-panel step-audio">
      <section class="lesson-card audio-card" aria-label="Langkah 1: Dengarkan materi">
        <div class="lesson-card-head">
          <span class="lesson-kicker">LANGKAH 1 · DENGAR</span>
          <h2>{item.title}</h2>
        </div>
        <div class="audio-player">
          <div
            class="audio-progress"
            role="progressbar"
            aria-label="Progres audio materi"
            aria-valuemin="0"
            aria-valuemax="100"
            aria-valuenow={audioProgress}
          >
            <span style:width={`${audioProgress}%`}></span>
          </div>
          <div class="audio-controls">
            <button
              type="button"
              class="qbtn primary"
              class:focused={active && quizRow === 0 && quizCol === 0}
              data-focus-row="0"
              data-focus-col="0"
              onclick={toggleAudio}
              onmouseenter={() => onFocusCell(0, 0)}
            >
              <Icon name={audioPlaying ? 'pause' : 'play'} size={18} />
              <span>{audioPlaying ? 'Jeda Materi' : 'Dengarkan Materi'}</span>
            </button>
            <button
              type="button"
              class="qbtn secondary"
              class:focused={active && quizRow === 0 && quizCol === 1}
              data-focus-row="0"
              data-focus-col="1"
              aria-label="Mundur 10 detik"
              onclick={() => seekAudio(-10)}
              onmouseenter={() => onFocusCell(0, 1)}
            >
              <Icon name="skipBack" size={18} />
              <span>-10 dtk</span>
            </button>
            <button
              type="button"
              class="qbtn secondary"
              class:focused={active && quizRow === 0 && quizCol === 2}
              data-focus-row="0"
              data-focus-col="2"
              aria-label="Maju 10 detik"
              onclick={() => seekAudio(10)}
              onmouseenter={() => onFocusCell(0, 2)}
            >
              <Icon name="skipForward" size={18} />
              <span>+10 dtk</span>
            </button>
            <span class="audio-time">
              {formatTime(audioElapsedSeconds)} / {formatTime(audioDuration)}
            </span>
          </div>
        </div>
      </section>
      <div class="step-actions">
        <button
          type="button"
          class="qbtn primary"
          class:focused={active && quizRow === 1 && quizCol === 0}
          data-focus-row="1"
          data-focus-col="0"
          onclick={() => goToStep(2)}
          onmouseenter={() => onFocusCell(1, 0)}
        >
          <Icon name="chevRight" size={20} />
          <span>Lanjut ke Penjelasan →</span>
        </button>
      </div>
    </div>

  {:else if currentStep === 2}
    <div class="step-panel step-summary">
      <section class="lesson-card summary-card" aria-label="Ringkasan Materi">
        <span class="lesson-kicker">PENJELASAN</span>
        <h2>Ringkasan Materi</h2>
        <ul class="lesson-points">
          {#each plan.points as point (point)}
            <li><Icon name="check" size={20} /> {point}</li>
          {/each}
        </ul>
      </section>
      <div class="step-actions">
        <button
          type="button"
          class="qbtn secondary"
          class:focused={active && quizRow === 1 && quizCol === 0}
          data-focus-row="1"
          data-focus-col="0"
          onclick={() => goToStep(1)}
          onmouseenter={() => onFocusCell(1, 0)}
        >
          <Icon name="chevLeft" size={20} />
          <span>← Kembali</span>
        </button>
        <button
          type="button"
          class="qbtn primary"
          class:focused={active && quizRow === 1 && quizCol === 1}
          data-focus-row="1"
          data-focus-col="1"
          onclick={() => goToStep(3)}
          onmouseenter={() => onFocusCell(1, 1)}
        >
          <Icon name="chevRight" size={20} />
          <span>Lanjut ke Kuis →</span>
        </button>
      </div>
    </div>

  {:else if currentStep === 3 && question}
    <div class="step-panel step-quiz">
      <section class="lesson-card quiz-card" aria-label="Langkah 3: Kuis">
        <div class="quiz-body">
          <div class="q-meta">
            <span class="q-badge">SOAL {qIdx + 1}/{totalQ}</span>
            <span class="q-hint">Pilih jawaban dengan D-Pad</span>
          </div>
          <h2 class="q-prompt">{question.q}</h2>
          {#if revealed !== null}
            <div class="fb" class:ok={revealed === question.answer} role="status">
              {revealed === question.answer
                ? 'Benar! Kerja bagus.'
                : 'Belum tepat — jawaban yang benar ditandai.'}
            </div>
          {/if}
          <div class="grid-2x2">
            {#each question.options as option, i (option)}
              {@const focusRow = Math.floor(i / 2)}
              {@const focusCol = i % 2}
              {@const isFocused = active && quizRow === focusRow && quizCol === focusCol}
              {@const isCorrect = revealed !== null && i === question.answer}
              {@const isWrong = revealed === i && i !== question.answer}
              {@const isDim = revealed !== null && i !== question.answer && i !== revealed}
              <button
                type="button"
                class="opt-card"
                class:focused={isFocused}
                class:correct={isCorrect}
                class:wrong={isWrong}
                class:dim={isDim}
                data-focus-row={focusRow}
                data-focus-col={focusCol}
                aria-pressed={revealed === i}
                onclick={() => pickOption(i)}
                onmouseenter={() => onFocusCell(focusRow, focusCol)}
              >
                <span class="opt-letter">{String.fromCharCode(65 + i)}</span>
                <span class="opt-text">{option}</span>
                {#if isCorrect}
                  <span class="opt-mark"><Icon name="check" size={20} /></span>
                {:else if isWrong}
                  <span class="opt-mark"><Icon name="close" size={20} /></span>
                {/if}
              </button>
            {/each}
          </div>
        </div>
      </section>
    </div>

  {:else}
    <div class="step-panel step-done">
      <section class="lesson-card done-card" aria-label="Ringkasan penyelesaian">
        <div class="done-stars" aria-label={`${stars} bintang`}>
          {#each [0, 1, 2] as star (star)}
            <span class:earned={star < stars}><Icon name="star" size={48} /></span>
          {/each}
        </div>
        <h2>Hebat! Materi selesai</h2>
        <p class="done-score">Skor: {score}/{totalQ} benar</p>
        <span class="done-badge"><Icon name="star" size={22} /> {badge}</span>
      </section>
      <div class="step-actions">
        <button
          type="button"
          class="qbtn secondary"
          class:focused={active && quizRow === 0 && quizCol === 0}
          data-focus-row="0"
          data-focus-col="0"
          onclick={restartLesson}
          onmouseenter={() => onFocusCell(0, 0)}
        >
          <Icon name="refresh" size={20} />
          <span>Ulangi Materi</span>
        </button>
        <button
          type="button"
          class="qbtn primary"
          class:focused={active && quizRow === 0 && quizCol === 1}
          data-focus-row="0"
          data-focus-col="1"
          onclick={() => {
            stopSpeech();
            onClose();
          }}
          onmouseenter={() => onFocusCell(0, 1)}
        >
          <Icon name="check" size={20} />
          <span>Selesai &amp; Lanjut Modul →</span>
        </button>
      </div>
    </div>
  {/if}
</section>

<style>
  .quiz-stage {
    height: 100%;
    border-radius: 20px;
    padding: 28px 36px;
    background: linear-gradient(145deg, var(--panel-2) 0%, var(--panel) 55%, var(--bg-top) 100%);
    border: 1px solid rgba(168, 85, 247, 0.42);
    display: flex;
    flex-direction: column;
    gap: 20px;
    min-height: 0;
  }

  .q-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
  }

  .q-title {
    display: flex;
    align-items: center;
    gap: 16px;
  }

  .q-icon {
    width: 52px;
    height: 52px;
    border-radius: 14px;
    display: grid;
    place-items: center;
    color: #ffffff;
    border: 1px solid rgba(255, 255, 255, 0.2);
  }

  .kicker {
    display: block;
    font-size: 0.75rem;
    font-weight: 800;
    letter-spacing: 0.7px;
    color: var(--gold);
  }

  .q-title h1 {
    font-size: 1.75rem;
    font-weight: 800;
    color: var(--text);
  }

  .stage-tabs {
    display: flex;
    gap: 10px;
  }

  .stab {
    height: 34px;
    padding: 0 14px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    font-size: 0.8125rem;
    font-weight: 700;
    color: var(--muted);
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.14);
  }

  .stab.on {
    color: #090e26;
    background: var(--gold);
    border-color: var(--gold);
  }

  .stab.passed {
    color: #bbf7d0;
    border-color: rgba(74, 222, 128, 0.45);
  }

  .step-panel {
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-rows: minmax(0, 1fr) auto;
    gap: 20px;
  }

  .lesson-card {
    flex-shrink: 0;
    border-radius: 18px;
    padding: 20px 24px;
    background: rgba(6, 9, 26, 0.5);
    border: 2px solid rgba(255, 255, 255, 0.15);
  }

  .step-audio .audio-card {
    width: min(100%, 1120px);
    justify-self: center;
    align-self: center;
    grid-template-columns: minmax(0, 1fr);
    gap: 28px;
    padding: 32px 38px;
  }

  .step-summary .summary-card {
    width: min(100%, 1100px);
    justify-self: center;
    align-self: center;
    padding: 32px 38px;
  }

  .step-quiz .quiz-card {
    width: min(100%, 1320px);
    height: 100%;
    justify-self: center;
    min-height: 0;
    padding: 26px 32px;
  }

  .step-quiz .quiz-body {
    justify-content: center;
  }

  .step-done .done-card {
    width: min(100%, 960px);
    justify-self: center;
    align-self: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 14px;
    padding: 36px;
    text-align: center;
  }

  .done-stars {
    display: flex;
    gap: 12px;
    color: rgba(255, 255, 255, 0.18);
  }

  .done-stars .earned {
    color: var(--gold);
  }

  .done-card h2 {
    font-size: 2rem;
    font-weight: 800;
  }

  .done-score {
    color: var(--gold);
    font-size: 1.5rem;
    font-weight: 800;
  }

  .done-badge {
    min-height: 42px;
    padding: 0 18px;
    border: 2px solid rgba(250, 204, 21, 0.55);
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: #fde68a;
    background: rgba(8, 13, 36, 0.48);
    font-size: 1rem;
    font-weight: 800;
  }

  .step-actions {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 16px;
    padding: 0 4px 4px;
  }

  .lesson-kicker {
    display: block;
    color: var(--gold);
    font-size: 0.875rem;
    font-weight: 800;
    letter-spacing: 0.5px;
  }

  .lesson-card-head h2,
  .summary-card h2 {
    margin-top: 5px;
    font-size: 1.5rem;
    font-weight: 800;
  }

  .audio-card {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 24px;
  }

  .audio-player {
    width: min(100%, 850px);
    display: grid;
    gap: 12px;
  }

  .audio-progress {
    height: 10px;
    border-radius: 999px;
    overflow: hidden;
    background: rgba(255, 255, 255, 0.16);
  }

  .audio-progress span {
    display: block;
    height: 100%;
    border-radius: inherit;
    background: linear-gradient(90deg, var(--violet-2), var(--gold));
    transition: width 250ms ease-out;
  }

  .audio-controls {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .audio-time {
    margin-left: auto;
    color: var(--muted);
    font-size: 0.9375rem;
    font-weight: 700;
    white-space: nowrap;
  }

  .lesson-points {
    display: grid;
    gap: 8px;
    margin: 12px 0 0;
    padding: 0;
    list-style: none;
  }

  .lesson-points li {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    color: var(--text);
    font-size: 1.125rem;
    font-weight: 600;
    line-height: 1.35;
  }

  .lesson-points :global(svg) {
    flex-shrink: 0;
    margin-top: 3px;
    color: var(--green);
  }

  .quiz-body {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .q-meta {
    display: flex;
    align-items: center;
    gap: 14px;
  }

  .q-badge {
    padding: 4px 12px;
    border-radius: 6px;
    font-size: 0.75rem;
    font-weight: 800;
    color: #090e26;
    background: var(--gold);
  }

  .q-hint {
    color: var(--muted);
    font-size: 0.875rem;
    font-weight: 600;
  }

  .q-prompt {
    font-size: 1.75rem;
    font-weight: 800;
    line-height: 1.25;
    color: var(--text);
  }

  .grid-2x2 {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px 18px;
  }

  .opt-card {
    min-height: 78px;
    padding: 12px 18px;
    border-radius: 14px;
    display: flex;
    align-items: center;
    gap: 16px;
    background: rgba(6, 9, 26, 0.56);
    border: 2px solid rgba(255, 255, 255, 0.2);
    transition:
      transform 140ms ease-out,
      box-shadow 140ms ease-out,
      border-color 140ms ease-out;
  }

  .opt-card.correct {
    background: rgba(22, 163, 74, 0.42);
    border-color: var(--green);
  }

  .opt-card.wrong {
    background: rgba(159, 18, 57, 0.42);
    border-color: #fb7185;
  }

  .opt-card.dim {
    opacity: 0.45;
  }

  .opt-letter {
    width: 42px;
    height: 42px;
    border-radius: 10px;
    display: grid;
    place-items: center;
    font-size: 1.1875rem;
    font-weight: 800;
    color: #090e26;
    background: var(--gold);
    flex-shrink: 0;
  }

  .opt-text {
    flex: 1;
    font-size: 1.25rem;
    font-weight: 700;
    color: var(--text);
    line-height: 1.25;
  }

  .opt-mark {
    color: var(--text);
    flex-shrink: 0;
  }

  .fb {
    align-self: flex-start;
    padding: 8px 16px;
    border-radius: 999px;
    color: #fecdd3;
    background: rgba(159, 18, 57, 0.45);
    border: 2px solid rgba(251, 113, 133, 0.6);
    font-size: 1.0625rem;
    font-weight: 800;
  }

  .fb.ok {
    color: #bbf7d0;
    background: rgba(21, 128, 61, 0.5);
    border-color: rgba(74, 222, 128, 0.7);
  }

  .qbtn {
    min-height: 48px;
    padding: 0 20px;
    border-radius: 10px;
    display: inline-flex;
    align-items: center;
    gap: 9px;
    color: var(--text);
    font-size: 1rem;
    font-weight: 700;
    white-space: nowrap;
    transition:
      transform 140ms ease-out,
      box-shadow 140ms ease-out;
  }

  .qbtn.primary {
    background: linear-gradient(90deg, var(--violet), var(--violet-2));
    color: #ffffff;
    border: 2px solid rgba(255, 255, 255, 0.2);
  }

  .qbtn.secondary {
    background: rgba(24, 33, 78, 0.9);
    border: 2px solid rgba(255, 255, 255, 0.2);
  }

  .focused {
    transform: translate3d(0, 0, 0) scale(1.04);
    border-color: var(--focus) !important;
    box-shadow: 0 0 0 3px var(--focus), 0 0 20px rgba(168, 85, 247, 0.55);
    z-index: 4;
  }

  @media (max-width: 1200px) {
    .q-head {
      align-items: flex-start;
      flex-direction: column;
    }

    .stage-tabs {
      flex-wrap: wrap;
    }

    .audio-card {
      grid-template-columns: 1fr;
    }

    .audio-player {
      width: 100%;
    }
  }
</style>
