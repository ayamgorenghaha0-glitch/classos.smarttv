import type { KeyAction } from '../types';

// Keycode remote Hisense VIDAA OS + keyboard PC.
const KEYCODES: Record<number, KeyAction> = {
  37: 'left',
  38: 'up',
  39: 'right',
  40: 'down',
  13: 'enter',
  461: 'back', // Return di remote VIDAA
  10009: 'back', // cadangan (gaya Tizen)
  8: 'back', // Backspace
  27: 'back', // ESC
  36: 'home' // Home (PC)
};

export function resolveKey(e: KeyboardEvent): KeyAction | null {
  const byCode = KEYCODES[e.keyCode];
  if (byCode) return byCode;

  switch (e.key) {
    case 'ArrowLeft': return 'left';
    case 'ArrowRight': return 'right';
    case 'ArrowUp': return 'up';
    case 'ArrowDown': return 'down';
    case 'Enter': return 'enter';
    case 'Escape':
    case 'Backspace':
    case 'GoBack':
    case 'BrowserBack': return 'back';
    case 'Home':
    case 'GoHome':
    case 'BrowserHome': return 'home';
    default: return null;
  }
}
