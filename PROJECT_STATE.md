# PROJECT_STATE — ClassOS Family TV

## Current Wave
W-AUTH-LAZY-01 (Guest-First + Lazy QR Login) — DONE

## Last Commit
3fbbf8b (source changes from 5ac4dc7)

## What changed (this wave)
- Boot now opens Beranda for guests when there is no stored token; an existing token still restores the authenticated state.
- Added the focusable `Mode Tamu · Masuk` topbar pill beside the audio badge. It opens the existing QR Login view as a modal.
- Guest `+ Playlist` requests retain `{ type: 'ADD_TO_PLAYLIST', itemId }` until QR success. Success authenticates, closes the modal, adds the item once, and shows a toast.
- QR modal traps D-Pad focus, closes on Back/Esc, restores prior focus, clears canceled actions, and cancels an in-flight QA login timer when unmounted.
- No payment or monetization code changed.

## Previous wave: W-UI-GLOBAL-FONT-AND-POLISH-04 (Global Font Scale/Family Sync + Settings & PlayerOverlay Polish) — DONE
### What changed
- Root font binding already in place (W-UI-FIX-FONT-POLISH-01): `settings.svelte.ts` `applyFont()` sets `--app-font-family`, `--app-font-scale` (Kecil 0.875 / Sedang 1 / Besar 1.125 / Sangat Besar 1.25 → root 14/16/18/20px) and `data-font-size` on `<html>`; `app.css` applies `html { font-size: calc(16px * var(--app-font-scale)) }` + `body`/`button`/`input` inherit `var(--app-font-family)`; persisted via `localStorage` key `classos.family.settings.v1` and re-applied on store init — no changes needed.
- Converted all hardcoded `px` font sizes → `rem` (÷16) in remaining target files:
  - `src/lib/components/PlayerOverlay.svelte` — 52 declarations (obtn, pills, detail/belajar/sim/learn shells, player titles, karaoke text, mbtn, seekbar, report modal).
  - `src/lib/components/LearnView.svelte` — 18 declarations.
  - `src/lib/components/LearnSessionModal.svelte` — 18 declarations.
  - `src/lib/components/QuizStage.svelte` — 17 declarations.
  - `src/lib/components/LyricsScroller.svelte` — 2 declarations.
- PlayerOverlay polish:
  - `.karaoke-box` narrative block: `overflow-y: auto` + hidden scrollbar (`scrollbar-width: none` + `::-webkit-scrollbar { display:none }`), `overflow-x: hidden`; `.karaoke-text` uses `margin-block: auto` so text stays vertically centered when it fits and scrolls from top when it overflows at 'Sangat Besar'.
  - `.cover-tag` (audio info pill, bottom-left of cover): darker translucent bg `rgba(6,9,26,0.72)` + brighter border + `backdrop-filter: blur(6px)` for contrast over bright artwork.
  - `.p-footer` gets `margin-top: 12px` — breathing room between action-button row (`.mode-row`) and seek/progress bar.
  - `.mbtn.focused` ring strengthened 2px → 3px white (`0 0 0 3px var(--focus)`), matching `.obtn.focused`.
- SettingsStage polish: verified already complete from W-UI-FIX-FONT-POLISH-01 — secondary text `#b9c2e6`, values `#e6eaff`, `.focused` = white 3px ring + `scale(1.02)` no glow, `.selected` = soft violet gradient (no white ring); both columns share `.panel` padding `22px 24px` and uniform 54px row heights — aligned.
- MediaCard title already has `-webkit-line-clamp: 1` + `overflow: hidden` — safe at 'Sangat Besar'.
- No `font-family` overrides in target components (only intentional `.font-preview`/`.font-preview-tag` in SettingsStage). No Tailwind arbitrary `text-[Npx]`.

## Previous wave: W-UI-FIX-GLOBAL-FONT-SYNC-02
- Converted px→rem in HeroBillboard, ContentRow, MediaCard, NewsView (StikerNews), SongsView (Lagu Edukasi), App.svelte toast; verified root binding + overflow clamps.

## Previous wave: W-UI-FIX-FONT-POLISH-01
- FONT_SIZE_OPTIONS scales 0.875/1/1.125/1.25; `data-font-size` attr; SettingsStage contrast + focus/selected separation.

## Verify
- `npm run build` — PASS (vite build, 3.00s)

## Blockers
- None.

## Next Target Files
- `src/lib/components/SettingsView.svelte` — legacy/unused settings component (not referenced anywhere); candidate for deletion or alignment with SettingsStage polish.
- Wider px→rem audit still open for non-target chrome: `Header`, `TopBar`, `Sidebar`, `SidebarRail`, `PlayerBar`, `AudioPlayerBar`, `NewsRow`, `SpotlightRow`, `SectionHead`, `LevelTabs`, `KeyLegend`, `HeroBanner`, `PlaylistView`, `ProjectsView`, `CharacterView`, modals (`DetailOverlay`, `ExpandedMediaModal`, `PlaylistModal`, `SimModal`, `SimPreviewModal`, `ExitModal`, `SavePlaylistButton`) — all still use px font-sizes, so they do NOT scale with the global font-size setting.
