<script lang="ts">
  import Icon from './Icon.svelte';
  import type { IconName } from '../icons';

  interface Props {
    icon?: IconName;
    title: string;
    sub?: string;
    tone?: string;
  }
  let { icon, title, sub, tone }: Props = $props();
</script>

<div class="head">
  <h2>
    {#if icon}
      <span class="ic" style:color={tone ?? '#a78bfa'}><Icon name={icon} size={30} /></span>
    {/if}
    {title}
  </h2>
  {#if sub}<span class="sub">{sub}</span>{/if}
</div>

<style>
  .head {
    display: grid;
    grid-template-columns: 1fr auto;
    grid-column-gap: 20px;
    align-items: end;
  }
  h2 {
    font-size: 26px;
    font-weight: 800;
    display: inline-grid;
    grid-auto-flow: column;
    grid-column-gap: 12px;
    justify-content: start;
    align-items: center;
  }
  .ic {
    display: grid;
  }
  .sub {
    font-size: 18px;
    font-weight: 500;
    color: var(--muted);
  }
</style>
