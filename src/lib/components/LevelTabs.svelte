<script lang="ts">
  import { focusable } from '../nav/focusable';
  import type { Level } from '../types';

  interface Props {
    levels: Level[];
    value: Level;
    onchange: (level: Level) => void;
  }
  let { levels, value, onchange }: Props = $props();
</script>

<div class="tabs">
  {#each levels as lv, i (lv)}
    <button
      class="tab"
      class:on={lv === value}
      use:focusable={{ zone: 'tabs', index: i, onSelect: () => onchange(lv) }}
    >
      Student: {lv}
    </button>
  {/each}
</div>

<style>
  .tabs {
    display: grid;
    grid-auto-flow: column;
    justify-content: start;
    grid-column-gap: 14px;
    align-items: center;
  }
  .tab {
    height: 52px;
    padding: 0 30px;
    border-radius: 999px;
    font-size: 18px;
    font-weight: 700;
    background: var(--panel);
    border: 1px solid rgba(255, 255, 255, 0.14);
    color: #e5eaee;
  }
  .tab.on {
    color: #fff;
    background: linear-gradient(90deg, var(--violet), var(--violet-2));
    border-color: var(--violet-2);
  }
</style>
