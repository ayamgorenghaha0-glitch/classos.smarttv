<script lang="ts">
  import { iconPaths, type IconName } from '../icons';

  interface Props {
    name: IconName;
    size?: number;
    strokeWidth?: number;
  }
  let { name, size = 28, strokeWidth = 2 }: Props = $props();
</script>

<svg
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width={strokeWidth}
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  {@html iconPaths[name]}
</svg>
