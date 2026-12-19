# PROJECT_STATE — ClassOS Family TV

## Current Wave
W-AUTH-LAZY-01 (Guest-First + Lazy QR Login) — DONE

## Last Commit
(none — changes uncommitted)

## What changed (this wave)
- Boot now opens Beranda for guests when there is no stored token; an existing token still restores the authenticated state.
- Added the focusable `Mode Tamu · Masuk` topbar pill beside the audio badge. It opens the existing QR Login view as a modal.
- Guest `+ Playlist` requests retain `{ type: 'ADD_TO_PLAYLIST', itemId }` until QR success. Success authenticates, closes the modal, adds the item once, and shows a toast.
- QR modal traps D-Pad focus, closes on Back/Esc, restores prior focus, clears canceled actions, and cancels an in-flight QA login timer when unmounted.
- No payment or monetization code changed.

## Previous wave: W-UI-GLOBAL-FONT-AND-POLISH-04
- Root font binding already in place (W-UI-FIX-FONT-POLISH-01): `settings.svelte.ts` `applyFont()` sets `--app-font-family`, `--app-font-scale` (Kecil 0.875 / Sedang 1 / Besar 1.125 / Sangat Besar 1.25 → root 14/16/18/20px) and `data-font-size` on `<html>`; `app.css` applies `html { font-size: calc(16px * var(--app-font-scale)) }` + `body`/`button`/`input` inherit `var(--app-font-family)`; persisted via `localStorage` key `classos.family.settings.v1` and re-applied on store init.
- Converted all hardcoded `px` font sizes → `rem` (÷16) in:
  - `src/lib/components/PlayerOverlay.svelte` — 52 declarations.
  - `src/lib/components/LearnView.svelte` — 18 declarations.
  - `src/lib/components/LearnSessionModal.svelte` — 18 declarations.
  - `src/lib/components/QuizStage.svelte` — 17 declarations.
  - `src/lib/components/LyricsScroller.svelte` — 2 declarations.
- PlayerOverlay polish:
  - `.karaoke-box` narrative block scrolls vertically with hidden scrollbars; `.karaoke-text` remains vertically centered when it fits.
  - `.cover-tag` contrast improved with a darker translucent background, brighter border, and backdrop blur.
  - `.p-footer` gets spacing below the action-button row.
  - `.mbtn.focused` ring strengthened to 3px white.
- SettingsStage contrast, focus/selected styling, and row alignment were already complete.
- MediaCard title already clamps to one line. No unintended font-family overrides or Tailwind arbitrary pixel font sizes were found.

## Previous wave: W-UI-FIX-GLOBAL-FONT-SYNC-02
- Converted px→rem in HeroBillboard, ContentRow, MediaCard, NewsView (StikerNews), SongsView (Lagu Edukasi), App.svelte toast; verified root binding + overflow clamps.

## Previous wave: W-UI-FIX-FONT-POLISH-01
- FONT_SIZE_OPTIONS scales 0.875/1/1.125/1.25; `data-font-size` attr; SettingsStage contrast + focus/selected separation.

## Verify
- `npm run build` — PASS (Vite build; two existing PlayerOverlay warnings).
- Browser flow checks — PASS (guest boot, QR entry, D-Pad lock, Back/Esc focus restore, pending add on success, canceled action, canceled in-flight login).

## Blockers
- None.

## Next Target Files
- `src/lib/components/SettingsView.svelte` — legacy/unused settings component (not referenced anywhere); candidate for deletion or alignment with SettingsStage polish.
- Wider px→rem audit still open for non-target chrome: `Header`, `TopBar`, `Sidebar`, `SidebarRail`, `PlayerBar`, `AudioPlayerBar`, `NewsRow`, `SpotlightRow`, `SectionHead`, `LevelTabs`, `KeyLegend`, `HeroBanner`, `PlaylistView`, `ProjectsView`, `CharacterView`, modals (`DetailOverlay`, `ExpandedMediaModal`, `PlaylistModal`, `SimModal`, `SimPreviewModal`, `ExitModal`, `SavePlaylistButton`) — all still use px font-sizes, so they do NOT scale with the global font-size setting.
