<script lang="ts">
  import Icon from './Icon.svelte';
  import type { CardTheme } from '../types';

  interface Props {
    theme: CardTheme;
    variant?: 'card' | 'hero';
  }
  let { theme, variant = 'card' }: Props = $props();
</script>

<div class="art" class:hero={variant === 'hero'} style:background={theme.gradient} aria-hidden="true">
  <svg class="pattern" viewBox="0 0 400 225" preserveAspectRatio="xMidYMid slice">
    {#if theme.pattern === 'orbits'}
      <circle cx="290" cy="112" r="110" fill="none" stroke={theme.accent} stroke-opacity="0.22" stroke-width="1.5" />
      <circle cx="290" cy="112" r="76" fill="none" stroke={theme.secondary} stroke-opacity="0.28" stroke-width="1.5" stroke-dasharray="6 6" />
      <circle cx="290" cy="112" r="42" fill={theme.accent} fill-opacity="0.14" />
      <circle cx="218" cy="84" r="6" fill={theme.secondary} fill-opacity="0.7" />
      <circle cx="348" cy="154" r="8" fill={theme.accent} fill-opacity="0.65" />
    {:else if theme.pattern === 'waves'}
      <path d="M-20 140 Q 90 90 200 140 T 420 140 L 420 240 L -20 240 Z" fill={theme.accent} fill-opacity="0.16" />
      <path d="M-20 172 Q 110 128 220 172 T 420 172 L 420 240 L -20 240 Z" fill={theme.secondary} fill-opacity="0.18" />
      <circle cx="310" cy="64" r="34" fill={theme.secondary} fill-opacity="0.16" />
    {:else if theme.pattern === 'notes'}
      <rect x="215" y="130" width="12" height="58" rx="6" fill={theme.accent} fill-opacity="0.28" />
      <rect x="241" y="96" width="12" height="92" rx="6" fill={theme.secondary} fill-opacity="0.34" />
      <rect x="267" y="72" width="12" height="116" rx="6" fill={theme.accent} fill-opacity="0.4" />
      <rect x="293" y="108" width="12" height="80" rx="6" fill={theme.secondary} fill-opacity="0.3" />
      <rect x="319" y="84" width="12" height="104" rx="6" fill={theme.accent} fill-opacity="0.26" />
      <circle cx="110" cy="62" r="56" fill={theme.secondary} fill-opacity="0.08" />
    {:else if theme.pattern === 'botanical'}
      <circle cx="320" cy="130" r="88" fill={theme.accent} fill-opacity="0.14" />
      <path d="M250 225 C 250 150 310 110 385 100 C 375 170 330 215 250 225 Z" fill={theme.secondary} fill-opacity="0.18" />
      <path d="M180 225 C 195 165 245 140 295 150 C 275 198 230 222 180 225 Z" fill={theme.accent} fill-opacity="0.16" />
    {:else if theme.pattern === 'rays'}
      <polygon points="280,112 420,10 420,85" fill={theme.accent} fill-opacity="0.18" />
      <polygon points="280,112 420,115 420,210" fill={theme.secondary} fill-opacity="0.16" />
      <polygon points="280,112 190,225 320,225" fill={theme.accent} fill-opacity="0.14" />
      <circle cx="280" cy="112" r="44" fill={theme.secondary} fill-opacity="0.16" />
    {:else}
      <polygon points="250,24 375,190 150,190" fill={theme.accent} fill-opacity="0.15" />
      <polygon points="310,48 410,210 210,210" fill={theme.secondary} fill-opacity="0.14" />
      <circle cx="96" cy="168" r="48" fill={theme.accent} fill-opacity="0.1" />
    {/if}
  </svg>

  <div class="emblem">
    <div class="ring" style:border-color={theme.accent}></div>
    <div class="icon-wrap" style:color={theme.accent}>
      <Icon name={theme.icon} size={variant === 'hero' ? 96 : 44} strokeWidth={1.45} />
    </div>
  </div>
</div>

<style>
  .art {
    position: absolute;
    inset: 0;
    overflow: hidden;
  }
  .pattern {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
  }
  .emblem {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
  }
  .hero .emblem {
    justify-items: end;
    padding-right: 110px;
  }
  .ring {
    position: absolute;
    width: 82px;
    height: 82px;
    border-radius: 50%;
    border: 2px solid;
    opacity: 0.35;
    background: rgba(6, 9, 26, 0.32);
  }
  .hero .ring {
    width: 220px;
    height: 220px;
    right: 48px;
    opacity: 0.42;
  }
  .icon-wrap {
    position: relative;
    z-index: 1;
    display: grid;
    place-items: center;
    filter: drop-shadow(0 6px 18px rgba(6, 9, 26, 0.55));
  }
  .hero .icon-wrap {
    width: 220px;
    height: 220px;
    right: -62px;
  }
</style>
