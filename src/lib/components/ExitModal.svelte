<script lang="ts">
  import { focusable } from '../nav/focusable';

  interface Props {
    oncancel: () => void;
    onexit: () => void;
  }
  let { oncancel, onexit }: Props = $props();
</script>

<div class="overlay">
  <div class="dialog" role="alertdialog" aria-modal="true">
    <h2>Keluar dari ClassOS Family?</h2>
    <p>Kamu bisa kembali kapan saja untuk melanjutkan belajar.</p>
    <div class="actions">
      <button class="btn btn-ghost" use:focusable={{ zone: 'modal', index: 0, onSelect: oncancel }}>Batal</button>
      <button class="btn btn-primary" use:focusable={{ zone: 'modal', index: 1, onSelect: onexit }}>Keluar</button>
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
    display: grid;
    place-items: center;
    background: rgba(4, 7, 22, 0.82); /* tanpa backdrop-filter: berat di chipset TV */
    z-index: 50;
  }
  .dialog {
    width: 760px;
    padding: 48px 56px;
    border-radius: 28px;
    text-align: center;
    background: linear-gradient(160deg, #1e1b6b, #121c4d);
    border: 2px solid rgba(168, 85, 247, 0.6);
  }
  h2 {
    font-size: 42px;
    font-weight: 800;
  }
  p {
    margin-top: 14px;
    font-size: 22px;
    color: var(--muted);
  }
  .actions {
    margin-top: 40px;
    display: grid;
    grid-auto-flow: column;
    grid-column-gap: 28px;
    justify-content: center;
  }
  .actions .btn {
    min-width: 220px;
  }
</style>
