# Todo: Poster Style Copier

> Plan first, check in, then build. Mark items as they finish. Add a review note at the end of each stage.

## Phase 2: Planning
- [x] Approve v1 scope: product poster on the new engine + background removal; other AI editing tools wait for v2
- [x] Build setup: Vite + React + TypeScript + Konva/react-konva + Zustand (in `app/`)
- [ ] Freeze the recipe JSON schema (plan §8) as the template contract (before S5)

## Phase 3: Building (each stage viewable)
- [x] S1: Port the prototype's drawing onto Konva layers (same look)
- [x] S2: Drag/resize/rotate, edit text in place, layers panel
- [x] S3: Undo/redo history
- [x] S4: Brand kit + template library (IndexedDB)
- [ ] S5: Color Thief palette + optional "Extract style" (user's own key)
- [ ] S6: Background removal (RMBG-1.4, lazy-loaded)
- [ ] S7: Export PNG/JPG/PDF at 4:5, 1:1, 9:16
- [ ] S8: Deploy to Vercel

## Later (roadmap locked Nov 25, plan §10)
- v2 photo editing:
  - [ ] S9 Adjustments
  - [ ] S10 Match Color
  - [ ] S11 Photo style copier
  - [ ] S12 Crop/perspective + text and layer effects
- v3 AI tools:
  - [ ] S13 Object select
  - [ ] S14 Object removal + healing
  - [ ] S15 Upscale
  - [ ] S16 Depth blur
- v4 categories:
  - [ ] S17 Social post/carousel
  - [ ] S18 Promo banner
  - [ ] S19 YouTube thumbnail
  - [ ] S20+ the rest

## Review

### S4 (Nov 25): done
- `engine/storage.ts`: IndexedDB via `idb-keyval` (6.3.0, pinned, audit clean). Everything stays in this browser.
  - Brand kit is stored under `kit`.
  - Design list (name, date, thumbnail) under `designs`; each full design under `design:<id>`.
  - Photos are saved as PNG (product up to 1400 px, logo up to 800 px).
  - Older saves are filled in with defaults when opened.
  - Storage errors show a plain message (storage full, or private browsing).
- Brand kit panel saves brand name, font, headline/badge colours, currency, tagline, corner mark, a 6-colour palette and the logo.
  - "Apply my brand" is one undo step and keeps the flavor.
  - The palette shows up as swatches in every colour picker (`<datalist>`).
- The logo can replace the text corner mark (`style.markLogo`). The logo is part of undo snapshots.
- Saved designs panel: save, save changes, save as new, close, open (one undo step), duplicate, delete (asks first), each with a JPEG thumbnail. Renaming = edit the name, then "Save changes".
- Verified in headless Chrome:
  - Real file uploads, and page reloads to prove things persist.
  - S4 19/19, S3 17/17, S2 15/15; no console errors; no sideways scroll on phones.
- Not scheduled yet: the plan's "custom fonts" and "extra images" uploads (plan §2). Ask the user where they go.
- **Sharpness + speed fix** (user reported a pixelated logo):
  - The poster is now drawn at 2× (`RES = 2`, 2160 px wide); downloads stay 1080 px (`OUTPUT_W`).
  - The logo keeps up to 4× its poster size in pixels (`width`/`height` on the element). Product photos are kept up to 2400 px (`PRODUCT_MAX`).
  - Drawn parts are cached by their inputs (`cached()` in `layout.ts`, 160 MB budget, oldest dropped first), so moving or tilting a part doesn't redraw it.
  - Click maps are a third of the size and CPU-backed (`hit.ts`).
  - Paint time after a change: tilt ~12 ms (was ~140), typing ~12 ms, flavor ~60 ms (was ~110).
  - Dev-only `window.__poster` store hook so the browser tests reach the live store.
  - All tests pass: S2 15, S3 17, S4 19, sharpness 2.
- **Brand kit clarity** (user asked what the panel is for):
  - The panel now explains itself.
  - Colour squares are clickable: pick one, then use it for background, headline, price badge, badge text, can top or can bottom (undoable), or copy its code.
  - Kit test 10/10.

## Next session
- S5: Color Thief + optional Extract style.
- Open question for the user: where do custom font uploads and extra image uploads go? (Suggested: fonts in S12, images in S7.)

### S3 (Nov 25): done
- `store.ts`: every change goes through `change()`, which saves a snapshot `{ style, arrangement, raw }` before applying it.
  - Changes to the same thing within 1 s (typing, slider drags, repeated moves of one layer) merge into one step.
  - Flavor, reset, photo, hide, lock and reorder are always their own step.
  - No-op changes are ignored. History is capped at 100 steps. A new change clears Redo.
- Undo/Redo buttons in the poster bar, disabled when there's nothing to undo or redo.
- Shortcuts: Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z, Ctrl+Y. Inside text boxes the browser's own typing undo is used instead.
- Selection is not part of history.
- Verified in headless Chrome: 17/17 undo/redo checks pass, and the 15 S2 checks still pass. No console errors.

### S2 (Nov 25): done
- The user's layer edits live in `arrangement`, separate from `style`: move/resize/rotate, order, hidden, locked. `arrange()` in `layout.ts` applies them on top of the template.
  - Offsets are stored as fractions of the poster size, so edits survive a size change.
  - S3 undo can snapshot `{ style, arrangement }`.
- `PosterStage`:
  - Clicks pick only visible pixels (`engine/hit.ts`), so empty corners of a fruit's canvas pass through to the layer below.
  - Konva Transformer handles resize and rotate (corners keep proportions, snaps at 0/90/180/270°).
  - Double-click (or double-tap) on a headline, the tagline, the corner mark or the price opens a text box. Enter keeps the change; Esc undoes it.
- `LayersPanel`: front-to-back list with select, forward/back, hide/show, lock/unlock, and "Reset positions and layers". The background starts locked.
- Selection handles are kept out of downloads; export is byte-identical with or without a selection.
- The removal strength slider is greyed out until "Remove white background" is on.
- Verified in headless Chrome with real mouse events: 15/15 checks pass, no console errors. Covered: select, drag, corner resize, pixel hit-test, double-click edit, hide, lock, reorder, clean export, phone width.

### S1 (Nov 25): done
- `app/src/engine/`: the prototype's drawing ported to TypeScript (`draw/`), `layout.ts` builds 13 layers back to front, and `product.ts` handles upload checks (real file type, 20 MB / 40 MP caps), white-background removal and trimming.
- Each layer is a Konva image with its own position, rotation and shadow, ready for drag/resize in S2.
- The poster renders at 1080 px and the preview scales it down, so exports stay full resolution.
- Verified in headless Chrome:
  - Looks the same as the prototype side by side.
  - All 8 flavors × 3 sizes build with no errors.
  - Background removal trims correctly, and a fake PNG is rejected.
  - Download PNG = 1080×1350.
  - No sideways scroll at 390 px phone width; no console errors.
  - `npm audit`: 0 vulnerabilities. Packages pinned to versions at least 2 weeks old.
- Not ported yet: reference upload + Extract style (S5).
- Follow-ups:
  - The bundle is 575 KB because Konva loads in full. Revisit at S7/S8.
  - The "Saved as…" message stays after later edits. S7 reworks export anyway.
