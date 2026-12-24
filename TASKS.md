# TASKS — ClassOS Family TV

## Wave 1: QR+Token Login & Read-Only Playlist/Favorite API Integration

- [DONE] **T01 · Two-Step Login UI (QR + Manual Token) & API Client** | `W1` | `Utama` | `L` | `Req: R-01, NF-01` | `after: -`
- [DONE] **T02 · Read-Only Playlist/Favorite Integration + `>` Switcher & Refresh** | `W1` | `Utama` | `S` | `Req: R-02, NF-01` | `after: T01`

## Wave 2: Single-Screen QR-or-Token Login + Dev CORS Proxy Fix

- [DONE] **T03 · Proxy-Safe API Base & Silent School Token Handling** | `W2` | `Utama` | `S` | `Req: R-03, NF-01` | `after: T02`
- [DONE] **T04 · Single-Screen Login UI (QR Tab OR Token Tab)** | `W2` | `Utama` | `M` | `Req: R-04, NF-01` | `after: T03`

## Wave 3: Restore Split QR Login UI + Token-Only Switch

- [DONE] **T05 · Split QR-First Login Modal & Token-Only Tab** | `W3` | `Utama` | `M` | `Req: R-05, NF-01` | `after: T04`

## Wave 5: Fix Login 404, Token Tab Submit & Restore Playlist UI

- [DONE] **T07 · Fix `/v1/login` 404 Proxy & Auth/Token Tab Wiring** | `W5` | `Utama` | `L` | `Req: R-07, NF-01` | `after: T06`
- [DONE] **T08 · Restore Split Playlist Layout with `>` Switcher** | `W5` | `Utama` | `S` | `Req: R-08, NF-01` | `after: T07`

## Wave 6: Remove Top 3 Buttons, Single </> Switcher & Fix Login Token Input

- [DONE] **T09 · Clean Playlist Header & `<` / `>` Switcher Only** | `W6` | `Utama` | `S` | `Req: R-09, NF-01` | `after: T08`
- [DONE] **T10 · Fix `Login / Token` Tab Focus & Input Submission** | `W6` | `Utama` | `M` | `Req: R-10, NF-01` | `after: T09`

## Wave 6c: Unified List for Playlists & Favorites

- [DONE] **T12 · Unified Library List & Clean Split Layout** | `W6c` | `Utama` | `M` | `Req: R-12, NF-01` | `after: T11`

## Wave 6e: Inline Title Switcher & D-Pad Return to Dashboard

- [DONE] **T14 · Inline Title Switcher & D-Pad Sidebar Escape** | `W6e` | `Utama` | `M` | `Req: R-14, NF-01` | `after: T13`

## Wave 6g: Fix derived_inert & 1080p Stage Clipping

- [DONE] **T16 · Eliminate `derived_inert` & Lock `.tv-layout` Scroll Bounds** | `W6g` | `Utama` | `M` | `Req: R-16, NF-01` | `after: T15`

## Wave 7: Cinema Split Editorial Polish & D-Pad Zone Fix

- [DONE] **T18 · Cinema Split Editorial Polish & Same-Line Play/Shuffle** | `W7` | `Utama` | `M` | `Req: R-18, NF-01` | `after: T17`
- [DONE] **T19 · Fix D-Pad Focus Handoff & `derived_inert` Guards** | `W7` | `Utama` | `S` | `Req: R-19, NF-01` | `after: T18`

## Wave 7b: Balance Vertical Rhythm Like Reference Photo 1

- [DONE] **T20 · Center Left Library Column & Reduce Bottom Void** | `W7b` | `Utama` | `S` | `Req: R-20, NF-01` | `after: T19`

## Wave 7c: Fix gambar_url TS Error, Cover Fallback & Split Spacing

- [DONE] **T21 · Support `gambar_url` Typing & Cover Fallback** | `W7c` | `Utama` | `M` | `Req: R-21, NF-01` | `after: T20`
- [DONE] **T22 · Widen Split Spacing & Unstick Library Focus Bar** | `W7c` | `Utama` | `S` | `Req: R-22, NF-01` | `after: T21`

## Wave 7e: Lock .tl-split & .tl-left CSS Proportions

- [DONE] **T24 · Lock `.tl-split`, `.tl-left` & `.tl-right-list` Styles** | `W7e` | `Utama` | `S` | `Req: R-24, NF-01` | `after: T23`

## Wave 7g: Center-Balance Library Like Standard & Square Beranda Covers

- [DONE] **T26 · Center-Balance Library Split Like Standard** | `W7g` | `Utama` | `S` | `Req: R-26, NF-01` | `after: T25`
- [DONE] **T27 · Square `1:1` Thumbnails on Beranda Cards** | `W7g` | `Utama` | `M` | `Req: R-27, NF-01` | `after: T26`

## Wave 7h: Center `.tl-split` Horizontally in `.tl-lib`

- [DONE] **T28 · Center `.tl-split` Horizontally in `.tl-lib`** | `W7h` | `Utama` | `S` | `Req: R-28, NF-01` | `after: T27`

## Wave 7i: True 10-Foot TV Scale & Unclip `<` Switcher

- [DONE] **T29 · True 10-Foot Smart TV Scale & Unclip `<` Switcher** | `W7i` | `Utama` | `M` | `Req: R-29, NF-01` | `after: T28`

## Wave 7j: Unclip Title, Meta & Focus Ring Polish

- [DONE] **T30 · Unclip Collection Title, Meta & Track Focus Ring** | `W7j` | `Utama` | `S` | `Req: R-30, NF-01` | `after: T29`

## Wave 7k: Permanently Fix `.tl-row` Focus Ring Clipping

- [DONE] **T31 · Fix `.tl-row.tl-focus` Left/Right Edge Clipping** | `W7k` | `Utama` | `S` | `Req: R-31, NF-01` | `after: T30`

## Wave 7l: Prevent Hero Billboard from Scrolling Under Topbar

- [DONE] **T32 · Keep Hero Visible & Prevent Topbar Collision on Focus** | `W7l` | `Utama` | `M` | `Req: R-32, NF-01` | `after: T31`

## Wave UI-REV: 5-Point Boss Revision (TV View-Only Playlists)

- [DONE] **T01 · Remove "Save to Playlist" + Default Favorit Tab + Rename Login** | `W-REV` | `Utama` | `M` | `Req: R-01, R-02, R-03, NF-01` | `after: -`
- [DONE] **T02 · Slides Full-Image Square (1:1) & Right-Only Book Mode** | `W-REV` | `Utama` | `M` | `Req: R-04, NF-01` | `after: -`
- [DONE] **T03 · CapCut-Style Premium Diamond Badge** | `W-REV` | `Penting` | `S` | `Req: R-05` | `after: -`
