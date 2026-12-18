<script lang="ts">
  import Icon from './Icon.svelte';
  import LyricsScroller from './LyricsScroller.svelte';
  import { focusable } from '../nav/focusable';
  import { player, fmtTime } from '../stores/player.svelte';

  interface Props {
    onclose: () => void;
    onaction: (message: string) => void;
  }
  let { onclose, onaction }: Props = $props();

  const info = $derived(player.info);
  const playing = $derived(player.status === 'playing');
  const isNews = $derived(info?.kind === 'news');
  const hasLyrics = $derived((info?.lyrics?.length ?? 0) > 0);
  const metaLine = $derived.by(() => {
    if (!info) return '';
    return [info.category, player.duration > 0 ? fmtTime(player.duration) : '']
      .filter(Boolean)
      .join(' · ');
  });
  const progress = $derived(
    player.duration > 0 ? Math.min(100, (player.time / player.duration) * 100) : 0
  );

  const explanationText = $derived.by(() => {
    if (!info) return '';
    if (player.newsMode === 'podcast') {
      return (
        info.podcastText ??
        `Halo keluarga ClassOS! Hari ini kita membahas ${info.title}. ${
          info.description ??
          'Yuk dengarkan obrolan santai penuh fakta menarik yang mudah dipahami anak-anak dan orang tua.'
        }`
      );
    }
    return (
      info.description ??
      'Penjelasan singkat penuh ilmu dengan bahasa ramah anak — cocok ditonton dan didengarkan bersama keluarga.'
    );
  });

  const words = $derived(explanationText.trim().split(/\s+/).filter(Boolean));
  const activeWordIdx = $derived.by(() => {
    if (!words.length) return -1;
    const ratio = player.duration > 0 ? Math.min(0.999, Math.max(0, player.time / player.duration)) : 0;
    return Math.floor(ratio * words.length);
  });

  function handleStop(): void {
    player.stop();
    onaction('Pemutaran dihentikan');
    onclose();
  }
</script>

{#if info}
  <div class="overlay">
    <div class="modal" role="dialog" aria-modal="true" aria-label={info.title}>
      <!-- Kolom Kiri (45%): Cover album / ilustrasi infografis besar -->
      <div
        class="cover-col"
        style:background={info.gradient ?? 'linear-gradient(145deg, #253082, #4c217a)'}
      >
        {#if info.imageUrl}
          <img src={info.imageUrl} alt={info.title} />
        {:else}
          <div class="art-ring outer"></div>
          <div class="art-ring inner"></div>
          <span class="art-icon">
            <Icon name={info.icon ?? (isNews ? 'audio' : 'music')} size={148} strokeWidth={1.3} />
          </span>
          <span class="art-tag">
            <Icon name={isNews ? 'robot' : 'music'} size={20} />
            {isNews ? 'Infografis Audio AI' : 'Sampul Lagu Edukasi'}
          </span>
        {/if}
      </div>

      <!-- Kolom Kanan (55%): Info, konten dinamis, toggle, seekbar, kontrol -->
      <div class="detail-col">
        <div class="top-row">
          <div class="badges">
            <span class="badge-main">{isNews ? 'StikerNews' : 'Lagu Edukasi'}</span>
            {#if info.category}
              <span class="badge-sub">{info.category}</span>
            {/if}
          </div>

          <button
            class="close-btn"
            use:focusable={{ scope: 'expanded-media', row: 0, col: 4, onSelect: onclose }}
          >
            ✕ Tutup
          </button>
        </div>

        <div class="titles">
          <h2>{info.title}</h2>
          {#if info.subtitle}
            <p class="sub">{info.subtitle}</p>
          {/if}
          {#if metaLine}
            <p class="meta-acc">{metaLine}</p>
          {/if}
        </div>

        <div class="dynamic-area">
          {#if hasLyrics}
            <div class="lyrics-fill">
              <LyricsScroller fill cues={info.lyrics ?? []} time={player.time} playing={playing} height={280} />
            </div>
          {:else if isNews}
            <div class="karaoke-box" aria-live="polite">
              <p class="karaoke-text">
                {#each words as w, idx (idx)}
                  <span class:active={idx === activeWordIdx} class:passed={idx < activeWordIdx}>{w}</span>{' '}
                {/each}
              </p>
            </div>

            <div class="mode-toggle-row">
              <button
                class="mode-btn"
                class:selected={player.newsMode === 'insight'}
                use:focusable={{
                  scope: 'expanded-media',
                  row: 1,
                  col: 0,
                  onSelect: () => player.setNewsMode('insight')
                }}
              >
                ✨ Insight
              </button>
              <button
                class="mode-btn"
                class:selected={player.newsMode === 'podcast'}
                use:focusable={{
                  scope: 'expanded-media',
                  row: 1,
                  col: 1,
                  onSelect: () => player.setNewsMode('podcast')
                }}
              >
                🎙️ Podcast
              </button>
            </div>
          {:else}
            <div class="song-visualizer" class:is-playing={playing}>
              <div class="speaker-circle">
                <Icon name="volume" size={44} />
              </div>

              <div class="bars" aria-hidden="true">
                {#each [0.55, 0.9, 0.7, 1, 0.65, 0.85, 0.5, 0.95, 0.75, 0.6] as h, i (i)}
                  <span style={`--h:${h}; --d:${i * 90}ms`}></span>
                {/each}
              </div>

              <p class="song-status">
                {playing ? 'Lagu sedang diputar' : 'Lagu dijeda'}
              </p>
            </div>
          {/if}
        </div>

        <div class="footer-controls">
          <div class="seekbar">
            <span>{fmtTime(player.time)}</span>
            <div class="track"><i style:width={`${progress}%`}></i></div>
            <span>{fmtTime(player.duration)}</span>
          </div>

          <div class="btn-row">
            <button
              class="ctrl-btn"
              use:focusable={{
                scope: 'expanded-media',
                row: 2,
                col: 0,
                onSelect: () => player.seek(player.time - 10)
              }}
            >
              <Icon name="chevLeft" size={20} /> −10 dtk
            </button>

            <button
              class="ctrl-btn"
              use:focusable={{
                scope: 'expanded-media',
                row: 2,
                col: 1,
                onSelect: () => player.prev()
              }}
            >
              <Icon name="skipBack" size={20} /> Prev
            </button>

            <button
              class="ctrl-btn primary"
              use:focusable={{
                scope: 'expanded-media',
                row: 2,
                col: 2,
                onSelect: () => player.toggle()
              }}
            >
              <Icon name={playing ? 'pause' : 'play'} size={22} />
              {playing ? 'Jeda' : 'Putar'}
            </button>

            <button
              class="ctrl-btn"
              use:focusable={{
                scope: 'expanded-media',
                row: 2,
                col: 3,
                onSelect: () => player.next()
              }}
            >
              <Icon name="skipForward" size={20} /> Next
            </button>

            <button
              class="ctrl-btn"
              use:focusable={{
                scope: 'expanded-media',
                row: 2,
                col: 4,
                onSelect: () => player.seek(player.time + 10)
              }}
            >
              +10 dtk <Icon name="chevRight" size={20} />
            </button>
          </div>

          <div class="btn-row secondary">
            <button
              class="ctrl-btn"
              class:active={player.loop}
              use:focusable={{
                scope: 'expanded-media',
                row: 3,
                col: 0,
                onSelect: () => player.toggleLoop()
              }}
            >
              <Icon name="repeat" size={20} /> Ulangi
            </button>

            <button
              class="ctrl-btn stop"
              use:focusable={{
                scope: 'expanded-media',
                row: 3,
                col: 1,
                onSelect: handleStop
              }}
            >
              <Icon name="stop" size={18} /> Stop
            </button>

            <button
              class="ctrl-btn"
              use:focusable={{
                scope: 'expanded-media',
                row: 3,
                col: 2,
                onSelect: onclose
              }}
            >
              <Icon name="back" size={18} /> Kembali
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
{/if}

<style>
  .overlay {
    position: absolute;
    inset: 0;
    z-index: 48;
    display: grid;
    place-items: center;
    padding: 44px 64px;
    background: rgba(4, 7, 22, 0.88);
  }

  .modal {
    width: 100%;
    max-width: 1520px;
    height: 760px;
    border-radius: 28px;
    padding: 36px;
    display: grid;
    grid-template-columns: 45% 1fr;
    grid-column-gap: 40px;
    background: linear-gradient(145deg, #161d52 0%, #101742 55%, #0c1234 100%);
    border: 2px solid rgba(168, 85, 247, 0.55);
    box-shadow: 0 28px 72px rgba(0, 0, 0, 0.6);
  }

  .cover-col {
    position: relative;
    height: 100%;
    border-radius: 20px;
    overflow: hidden;
    display: grid;
    place-items: center;
    border: 2px solid rgba(255, 255, 255, 0.18);
  }
  .cover-col img {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
  .art-ring {
    position: absolute;
    border-radius: 50%;
    border: 2px solid rgba(255, 255, 255, 0.14);
  }
  .art-ring.outer {
    width: 390px;
    height: 390px;
    background: radial-gradient(circle, rgba(255, 255, 255, 0.08), transparent 70%);
  }
  .art-ring.inner {
    width: 260px;
    height: 260px;
    border-color: rgba(255, 255, 255, 0.22);
  }
  .art-icon {
    position: relative;
    z-index: 1;
    color: rgba(255, 255, 255, 0.94);
    filter: drop-shadow(0 12px 28px rgba(0, 0, 0, 0.45));
  }
  .art-tag {
    position: absolute;
    left: 22px;
    bottom: 22px;
    height: 38px;
    padding: 0 16px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    grid-column-gap: 8px;
    font-size: 16px;
    font-weight: 700;
    color: #ffffff;
    background: rgba(8, 13, 36, 0.68);
    border: 1px solid rgba(255, 255, 255, 0.25);
  }

  .detail-col {
    min-width: 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 20px;
  }

  .top-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 16px;
  }
  .badges {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
  }
  .badge-main {
    padding: 6px 16px;
    border-radius: 999px;
    font-size: 15px;
    font-weight: 800;
    color: #ffffff;
    background: linear-gradient(90deg, var(--violet), var(--violet-2));
  }
  .badge-sub {
    padding: 6px 16px;
    border-radius: 999px;
    font-size: 15px;
    font-weight: 700;
    color: #fde68a;
    background: rgba(250, 204, 21, 0.16);
    border: 1px solid rgba(250, 204, 21, 0.45);
  }
  .close-btn {
    height: 44px;
    padding: 0 20px;
    border-radius: 999px;
    font-size: 17px;
    font-weight: 700;
    color: #e2e8f0;
    background: rgba(255, 255, 255, 0.08);
    border: 2px solid rgba(255, 255, 255, 0.28);
  }

  .titles h2 {
    font-size: 40px;
    line-height: 1.15;
    font-weight: 800;
    color: #ffffff;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .sub {
    margin-top: 8px;
    font-size: 20px;
    font-weight: 600;
    color: var(--muted);
  }
  .meta-acc {
    margin-top: 8px;
    font-size: 19px;
    font-weight: 800;
    letter-spacing: 0.4px;
    color: var(--gold);
  }

  .dynamic-area {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 16px;
    padding: 24px 28px;
    border-radius: 20px;
    background: rgba(9, 14, 38, 0.55);
    border: 1px solid rgba(255, 255, 255, 0.12);
  }

  .lyrics-fill {
    flex: 1;
    min-height: 0;
    display: grid;
  }

  /* Lagu Edukasi Visualizer */
  .song-visualizer {
    height: 100%;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    gap: 20px;
  }
  .speaker-circle {
    width: 88px;
    height: 88px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    color: #ffffff;
    background: linear-gradient(135deg, var(--violet), var(--violet-2));
    box-shadow: 0 0 32px rgba(168, 85, 247, 0.45);
  }
  .bars {
    height: 68px;
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .bars span {
    width: 10px;
    height: calc(16px + 48px * var(--h));
    border-radius: 999px;
    background: linear-gradient(180deg, #c084fc 0%, #7c3aed 100%);
    transform-origin: center;
    transform: scaleY(0.35);
    transition: transform 200ms ease;
  }
  .song-visualizer.is-playing .bars span {
    animation: wavePulse 760ms ease-in-out infinite alternate;
    animation-delay: var(--d);
  }
  @keyframes wavePulse {
    from {
      transform: scaleY(0.3);
      opacity: 0.65;
    }
    to {
      transform: scaleY(1);
      opacity: 1;
    }
  }
  .song-status {
    font-size: 22px;
    font-weight: 700;
    color: #e9d5ff;
  }

  /* StikerNews Karaoke Explanation + Insight/Podcast Toggle */
  .karaoke-box {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    display: flex;
    align-items: center;
  }
  .karaoke-text {
    font-size: 25px;
    line-height: 1.55;
    font-weight: 600;
    color: rgba(203, 213, 240, 0.45);
  }
  .karaoke-text span.passed {
    color: #dbe4ff;
  }
  .karaoke-text span.active {
    color: #facc15;
    font-weight: 800;
    text-shadow: 0 0 14px rgba(250, 204, 21, 0.45);
  }

  .mode-toggle-row {
    display: flex;
    justify-content: flex-end;
    gap: 14px;
    flex-shrink: 0;
  }
  .mode-btn {
    height: 44px;
    padding: 0 20px;
    border-radius: 999px;
    font-size: 17px;
    font-weight: 700;
    color: #cbd5f0;
    background: rgba(255, 255, 255, 0.08);
    border: 2px solid rgba(255, 255, 255, 0.2);
  }
  .mode-btn.selected {
    color: #ffffff;
    background: linear-gradient(90deg, var(--violet), var(--violet-2));
    border-color: rgba(255, 255, 255, 0.7);
  }

  /* Seekbar & 5 Control Buttons */
  .footer-controls {
    display: flex;
    flex-direction: column;
    gap: 16px;
    flex-shrink: 0;
  }
  .seekbar {
    display: grid;
    grid-template-columns: 56px 1fr 56px;
    grid-column-gap: 14px;
    align-items: center;
    font-size: 16px;
    font-weight: 700;
    color: #cbd5f0;
    font-variant-numeric: tabular-nums;
  }
  .seekbar span:last-child {
    text-align: right;
  }
  .track {
    height: 8px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.16);
    overflow: hidden;
  }
  .track i {
    display: block;
    height: 100%;
    border-radius: 999px;
    background: linear-gradient(90deg, var(--violet), var(--violet-2));
  }

  .btn-row {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 14px;
  }
  .btn-row.secondary {
    grid-template-columns: repeat(3, 1fr);
    margin-top: -4px;
  }
  .ctrl-btn {
    height: 54px;
    padding: 0 14px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    grid-column-gap: 8px;
    font-size: 17px;
    font-weight: 700;
    color: #e2e8f0;
    background: rgba(255, 255, 255, 0.08);
    border: 2px solid rgba(255, 255, 255, 0.22);
  }
  .ctrl-btn.active {
    color: #facc15;
    border-color: rgba(250, 204, 21, 0.7);
    background: rgba(250, 204, 21, 0.14);
  }
  .ctrl-btn.primary {
    color: #ffffff;
    background: linear-gradient(90deg, var(--violet), var(--violet-2));
    border-color: rgba(255, 255, 255, 0.65);
  }
  .ctrl-btn.stop {
    color: #fecdd3;
  }
</style>
