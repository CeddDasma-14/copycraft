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
- [x] S5: Color Thief palette + optional "Extract style" (user's own key)
**Re-planned Nov 26 (plan §1 Direction + §10):** a versatile poster maker. Any reference + any raw product; not one soda template. Flow: reference first → product → explore → edit.
- [x] S6: AI background removal for the product (RMBG-1.4, lazy-loaded) — built after S9 at the user's request (Nov 26)
- [x] S7: Flexible design engine (general layer types; soda poster rebuilt as the first design)
- [x] S8: Layout library (~8) + decoration library + bigger font set + custom font + extra image upload
- [x] S9: Claude builds a full design from the reference + "Explore" 3–4 variations (Color Thief + manual layout without a key)
- [x] S10: Guided flow (Reference → Product → Explore → Edit) + export PNG/JPG/PDF in 3 sizes
- [x] S10b: Text effects (outline, shadow, glow, gradient text). In the original plan §2.
- [x] S10c: Share a design as a file (export / open). In the original plan §2.
- [ ] S11: Deploy to Vercel. LIVE Nov 29 at https://copycraft-app.vercel.app (old link poster-style-copier.vercel.app still works) (production). vercel.json adds a CSP (self + Google Fonts + api.anthropic.com + Hugging Face + jsDelivr; blob: scripts needed by the AI engine), nosniff, no-referrer. Live check passed: poster draws, fonts load, AI background removal works (18 s), no CSP blocks, no console errors. Not yet checked live: Extract style with Claude (needs your key). Still to do for S11: README.

## Now (user picked a, b, c, d on Nov 29). Commit after each.
- [x] (a) Quick categories (Nov 29):
  - New 16:9 size (1080×608 / large 2160×1215).
  - Layouts: **Thumbnail** (big headline left, product in a spotlight, arrow), **Sale banner** (band + headline, discount starburst, price + crossed-out old price, dates strip), **Quote card** (quotation mark, wrapped quote that fits its box, author, small product).
  - New text fields: discount, old price, dates, quote, author (Design → Text; double-click on the poster edits them).
  - New parts: `paragraph`, `discountBurst`, `arrow`, `oldPrice`.
  - Claude can pick the new layouts.
  - Test 10/10. All 44 layout × size combinations build cleanly; earlier suites pass (Explore counts updated to 11).
- [x] (d) Pro panels: layer previews, opacity, blend modes, History list, Swatches
  - Under the poster: one panel with tabs **Layers / History / Swatches**.
  - Layers: small preview per row; the selected layer gets an Opacity slider and a Blend mode list (14 modes). Both show on screen and in every export, are undoable, and are kept in design files (checked and clamped on import).
  - History: every step named (e.g. "Layout: Split panel", "Opacity: Headline line 1"); click any step to jump back or forward.
  - Swatches: brand kit colours, reference colours and the last 12 colours used, each clickable.
  - Phones: layer buttons go on their own line so names stay readable.
  - Test 17/17. All earlier suites pass (s2 15, s3 17, s4 19, kit 10, s5 22, s79 23, recolor 11, scroll 8, s10 17, fx 8 + 1 skip, share 12, sharp 2, a 10). Some old test selectors were narrowed to the controls column, since the Swatches tab repeats the brand colours.
  - Test tool fix: Chrome 158 needs a full path for its profile folder or it never opens the debug port.
- [x] Sample vs blank (user picked option A, Nov 29)
  - A "Sample" note above the poster with a **Start fresh** button; it goes away once you add your own product photo.
  - Start fresh: neutral text (YOUR / HEADLINE, Your tagline…), plain colours, no fruit, and a dashed "YOUR PRODUCT" card instead of the can. Layout, size and fonts stay. Undo brings the sample back.
  - The sample's style recipe is hidden in step 1; a recipe from a reference (Color Thief or Claude) still shows.
  - New style setting `sample` (design files keep it; older files open as before).
  - Test 13/13; all 14 earlier suites pass.
- [x] Reference colour fix (user report, Nov 29: pizza reference came out cream with red text in the soda layout)
  - Background = the colour covering the most area; headline = the colour that stands out most on it (WCAG contrast ≥ 3); badge = another strong colour, text white or dark by contrast. Radial centre is a lighter shade of the background.
  - After "Use these colours": message says the free copy cannot see the layout, plus a **Choose a layout →** button that opens Explore.
  - Start fresh placeholder card is neutral off-white/grey on any background.
  - Test 8/8 (pizza + Sprite references); all 15 other suites pass.
- [x] Published to GitHub (user, Nov 30): https://github.com/CeddDasma-14/copycraft (public). Before pushing: no .env exists (the key is typed in the browser, never stored in code) and .env/.vercel are ignored; no keys or tokens in any commit; 5 third-party images (Sprite Poster, Pizza ref, juice, white sneaker, raw = RAW Pressery) removed from all history and ignored (still on disk); commit email switched to the GitHub noreply address. Lesson 10.
- [x] Uploaded autosave + stage 3 fixes to copycraft-app.vercel.app (user said go, Nov 30). Live checks: a text change survives a refresh with the restore note; poster, fonts, AI removal, Background studio and AI Select all work; no blocked downloads or console errors.
- [x] Autosave of work in progress (user report, Nov 29: refresh erased progress). engine/autosave.ts: settings/positions written instantly to localStorage on every change; photos (product + its uncut original, logo, added images, reference picture) to IndexedDB 0.6 s after changes, encoded once per picture. Restored on load with no undo step and a short note; then autosave starts (so the blank start-up never overwrites it). Reference remembers its recommendation was auto-applied, so a restore does not re-apply it. Reference picture moved into the store. Test cdp-autosave 9/9 (incl. a change 150 ms before reloading); s4 updated to clear the autosave where it tests blank starts; all 28 suites pass. Lesson 9.
- [x] Stage 3 (Nov 29): Claude's Extract style also returns a composition (product/headline boxes, diagonal, empty space, type-behind) in the pixel analysis's terms; sanitized (clamped, impossible boxes dropped, broken → ignored). It replaces the pixel reading for step 3 (source: claude), Claude's colours are used and its layout pick becomes "Like your reference" ("Claude's pick."). Same single request, same cost. Test cdp-claude3 10/10 with a mocked reply on 7ups1 (free analysis: Framed card → Claude's pick: Bold stack); all 27 suites pass. Not yet tried with a real key (needs the user's).
- [x] Uploaded to copycraft-app.vercel.app (user said go, Nov 29). Build clean, 0 vulnerabilities. Live checks: poster, fonts, AI removal (40 s cold), Choose step, Background studio, AI Select downloads and works under the CSP (19 s ready, 1.3 s per click), no blocked downloads, no console errors.
- [x] Shape tool in the Background studio (user, Nov 29; Photoshop's Polygonal Lasso): L / Shape; click corners, 3+ points fill blue; Keep shape / Remove shape / Cancel shape; Backspace removes a point, Esc cancels the shape (not the studio), Enter keeps. For straight edges the AI cannot see (white cap on white: extra Select clicks did not help). Tools grid 4 columns. Test cdp-shape 7/7 (ragged cap edge → straight, 47/47 rows, 0 pixels changed outside); all 26 suites pass.
- [x] AI smart select in the Background studio (user, Nov 29: open-source AI; picked SlimSAM). Xenova/slimsam-77-uniform, Apache-2.0 (checked on Hugging Face, upstream too), ~21 MB fp16 with WebGPU / ~14 MB q8 without, via the Transformers.js already installed (no new package), in its own worker (segment.worker.ts). Select tool (W): click to select a part, Alt+click to leave a part out, Keep selection / Remove selection / Clear; photo read once per visit. One click restores an erased cap exactly (0% → 100%, background beside it stays 0%); Remove selection cuts out just the clicked part. ~9 s first time (download + read), ~1.5 s per click. Tools in 2 rows; brush sliders hidden for Select and Hand. Test cdp-smart 10/10 (GPU and without); all 25 suites pass. This is also the planned S16 "AI smart select" engine for colour zones. Next AI option: MI-GAN (MIT) inpainting for blemishes; needs onnxruntime-web (approval).
- [x] Fill tool in the Background studio (user, Nov 29: "use the clone automatically"): paint over a spot (blue), let go. Mostly-removed selection = a gap from background removal → restore the real pixels from the photo, growing from the product and stopping at outlines (edge threshold 30: matches the AI cut exactly; 45 leaks). Selection on the product = content-aware patch (best ring match on colour + edge, nearby preferred, tone evened). Lesson: a removal gap is hidden pixels, not missing ones; first tries that invented texture failed. Test cdp-fill 9/9 with GPU; without GPU it restores the cap from the compressed AI's 34% to 97%. All 24 suites pass. Next: open-source AI (user, Nov 29) for smart select and inpainting; licences and sizes to check.
- [x] Clone tool in the Background studio (user, Nov 29; Photoshop's Clone Stamp): S or Clone; Alt+click (or Pick source, then tap) sets the source; painting copies photo and cut-out through the soft brush with an aligned offset and a source crosshair. Strokes read from a copy taken at their start; undo stores only the changed region. Apply keeps the edited full photo as the cut-out's original, so later studio visits keep clone edits. Test cdp-clone 9/9; all 23 suites pass. Follow-up idea: Healing brush (blends copied texture into the surrounding tone).
- [x] Background studio (user, Nov 29): pop-up from Product → Edit background…: AI pass, Keep / Erase brushes (size, softness), Hand, zoom, Show removed areas (red), preview on checks/white/dark/poster colour, studio-only undo (masks kept as 1 byte/pixel, 20 steps), Start over, Apply = one poster undo step. Paints from the original photo (cut-outs remember it), so erased parts come back in real colours. AI masks now drop specks and haze more than 4 px from the product (matters most without a GPU, where the compressed model is rougher). Simple removal now measures the background colour from the edges and defringes. Test cdp-studio 11/11 with GPU (10 + 1 reported skip without); all 21 suites pass.
- [x] Bottle cap erased by simple white removal (user report, Nov 29). Cause: the edge flood leaked into the white cap through gaps in its outline (and through transparent pixels after AI). Fix: walls = product colours + sharp edges, thickened 3 px to seal gaps, then a 3 px reach-back; transparent pixels count as background. Cap kept (57% vs 30% at the top of the bottle); AI removal was already fine (96%). White-on-white products like the sneaker still need AI: a hint now says so. ~0.3 s at 2400 px. Test cdp-cap 4/4; all 21 suites pass.
- [x] Colours and decorations for any product (user, Nov 29: "what if the user uses a non food object")
  - Colour themes (8 general + the 8 drink flavours; general themes change colours only). 10 code-drawn decorations (circles, rings, blobs, sparkles, triangles, squiggles, leaves, flowers, hearts, bubbles) in the poster colours, grouped with fruit; also in the torn strip. "Mint leaves" → Leaves.
  - "What is your product?" in step 2 (food, fashion, beauty, tech, home, other) picks suitable decorations; food keeps the flavour fruit. Adding a photo switches water droplets off (same undo step). Sample-can colours and flavour label only show while the sample can is on.
  - Design files and Claude accept the new values. Test cdp-decor 18/18 (uses white sneaker.jpg); all 20 suites pass.
- [x] **Reference-aware layouts (user brief, Nov 29): stages 1-3 done**
  - Findings: free path reads colours only (Color Thief → paletteToRecipe); layout stays 'hero' (defaultStyle) unless Claude's Extract style sets it. Claude returns layout + 3 alternatives (store.suggested, not saved). Product upload only cuts out/recolours; its shape is never analysed. Layouts are 11 fixed functions; per-layout knobs are product scale, tilt, badge, bg style, accents.
  - [x] A. engine/analyze.ts: free, in-browser reference analysis (no AI): background colour + treatment, subject position and size, headline band position, diagonal energy, negative space, density, contrast. Output a RefAnalysis object.
  - [x] B. Composition profile per layout (product position/size, headline position, diagonal, density, family) next to LAYOUTS.
  - [x] C. engine/recommend.ts: score layouts against RefAnalysis + product shape (tall/square/wide); return 3 options from different composition families: Like your reference / Product spotlight / Something different, each = layout + small style patch; best one marked Recommended.
  - [x] D. Step 3 becomes "Choose a design": 3 big previews, plain names, one-line reasons, Recommended tag, Use this design, Auto (pick for me), See all 11 layouts (current grid). Auto-applies the recommendation when product + reference are both in, so the soda layout is only a fallback.
  - Stage 2 review: ChooseDesign.tsx (3 option rows with previews, Recommended, Use this design / In use, Auto: pick for me, See all 13 layouts); reference analysis stored in the store on upload (not an undo step); auto-applies the recommendation once per reference+product pair (one undo step "Auto design: …"). Step 3 renamed Choose. Colour copy fixes found here: shape/badge colour prefers area over a tiny vivid dot; light type on vivid mid-bright backgrounds when the reference has a light colour. Test cdp-choose 18/18; all 19 suites pass.
  - [x] E. Claude Extract style also returns the same RefAnalysis fields (more accurate); local analysis is the fallback.
  - [x] F. (Optional, user decides) 2 new presets for common poster types the 11 don't cover: centre spotlight with bottom headline; top headline + product on a colour swoosh.
  - Stage 1 review: analysis grid (empty/flat/text/photo cells, dominant slant direction), profiles measured from the engine, families keep options distinct; Product spotlight draws from spotlight/stage/swoosh/stack/hero; sale and quote only as closest match. New layouts: Centre spotlight, Swoosh. Test cdp-rec 14/14: correct first pick for 6 references (Sprite→hero, pizza→swoosh, split, diagonal, stack, quote), options 37–83% different. All 17 suites pass (layout counts 11→13).
  - [x] Tested with the user's 7 references in refs/ (3x 7UP, fresh, mello, soda, spike). Fixes: shrink by own block averaging (GPU and software canvases now give identical picks), type-behind = text above AND below the product, headline = widest text band, full-frame photos weigh the headline more, Sale needs stronger evidence. 11/13 good first picks; known limits: 7ups1 and 7ups2 (full-frame green-on-green photos) get a partial match (Framed card). cdp-rec 26/26.
- [ ] Polish: quick wins (from the outside review, Nov 29; personal + portfolio use)
  - [x] App icon (tab icon + mark next to the title) and page description
  - [x] Headline: "Your product. Any style. Ready to post." + supporting line
  - [x] "Best for" label under each layout in Explore
  - [x] Claude privacy note visible before entering a key
  - [x] Licence note by AI removal (personal, non-commercial; your own photos)
  - [x] Privacy summary at the end of the controls column (first tried as a page footer, but it took editing space on desktop)
  - [ ] Feedback link (needs a destination from the user)
  - Also fixed: the "Use sample can" button says "Remove photo" after Start fresh.
  - Test 17/17 (incl. finger tap, drag and corner-resize at phone size); all 16 other suites pass. Old suites open Advanced by default via cdp-lib.
  - [x] Advanced editing toggle: Layers/History/Swatches start collapsed
  - [x] Touch test: drag/resize on the poster with finger events at phone size
- [ ] Starter examples for other products (needs 2-3 product photos the user owns)
- [ ] (c) Colour zones part A (S15b): zoomable product editor, zones, brush, eraser, magic wand
- [ ] (b) Photo style copier: S12 adjustments, S13 Match Color, S14 copier
- [ ] (c) Colour zones part B (with S16): AI smart select

## Later (plan §10)
- v2 photo editing:
  - [ ] S12 Adjustments
  - [ ] S13 Match Color
  - [ ] S14 Photo style copier
  - [ ] S15 Crop/straighten/perspective
  - [ ] S15b Colour zones part A: zoomable product editor; zones with their own colour settings; brush, eraser, magic wand (plan §10, saved Nov 26)
- v3 AI tools:
  - [ ] S16 Object select + colour zones part B ("Smart select (AI)" for zones)
  - [ ] S17 Object removal + healing
  - [ ] S18 Upscale
  - [ ] S19 Depth blur
- v4 extras:
  - [ ] S20 Optional AI backgrounds (paid image service)
  - [ ] S21+ More layouts and sizes (carousel, 16:9 thumbnail, banners, menu, flyer)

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

### S5 (Nov 26): done
- `engine/recipe.ts`: the style recipe is the contract (plan §8).
  - `sanitizeRecipe()` treats any reply as untrusted. It keeps only known fields: hex colours, listed fruits and fonts, booleans, tilt clamped to ±30, h1 ≤ 14 chars, ≤ 10 lines of ≤ 140 chars.
  - `paletteToRecipe()` maps the reference palette: lightest → background, most vivid → headline and can, darkest → badge, contrast for badge text.
- Section 1 (`ReferencePanel`):
  - Upload a reference (real file-type check). Color Thief 3.5.0 (MIT) shows 8 clickable colours.
  - "Use these colours" is one undo step. Optional Claude section below it.
- `engine/extract.ts`, lazy-loaded (its own 371 KB chunk, only on click), using `@anthropic-ai/sdk` 1.8.0 (Apache-2.0):
  - Request: `claude-opus-5-5`, effort `low`, `max_tokens` 4096, structured JSON output, server-side refusal fallback (`fallbacks: "default"`), image downscaled to ≤ 1024 px JPEG.
  - Typed errors become plain messages (401, 403, 429, 5xx/529, offline, refusal, cut-off reply).
  - Note: SDK 1.x sends the key as `Authorization: Bearer` (API version 2026-10-21), as designed.
- `engine/apiKey.ts`: the key is kept in memory by default, or in localStorage with "Remember on this device". "Forget key" removes it. Format check before any request. Sent only to api.anthropic.com.
- Shared `components/Swatches.tsx` (`SwatchPicker`, `ImageThumb`), now used by the brand kit too.
- Style now carries `recipeTitle` + `recipe` lines, so a saved design keeps its recipe.
- Verified in headless Chrome with a mocked Claude API: 22/22 checks. Covered: request headers and body, bad reply cleaned, 401/429/refusal messages, key remember/forget, SDK not loaded before click, phone width.
- All earlier tests still pass: S2 15, S3 17, S4 19, kit 10, sharpness 2.
- Not yet tested against the real Claude API: needs the user's key (costs a few cents).

### S10b + S10c (Nov 26): done
- **S10b headline effects** (`engine/draw/textfx.ts`; Design → Text → Headline effects): outline (width + colour), shadow (soft/hard/long 3D + colour), glow (size + colour), gradient (to a colour), "Remove effects".
  - Drawn around the letter shapes after stretching, so the outline is even on condensed text.
  - With every effect off, the headline is pixel-identical to before.
  - The outline uses a fixed 36 stamps: 20–60 ms per change with GPU canvas (about 300 ms in software-only canvas).
- **S10c share a design as a file** (`engine/designfile.ts`; Export step → Saved designs → "Download design file" / "Open design file"):
  - One `.poster.json` holding style, arrangement, photo, logo and added images.
  - Opening is fully sanitized: known keys only, allowed choices, hex colours, clamped numbers, short strings, valid layer ids, images re-checked like uploads, ≤ 20 extras.
  - Missing custom fonts are reported. Opening is one undo step and is not auto-saved.
- Verified: effects test 9/9 (plus a speed check that passes with GPU canvas); share test 12/12, including a fresh second browser profile, a tampered file and a non-design file. All earlier suites pass; build OK; audit 0.
- Note: two earlier reports overstated check counts (recolour said 13, really 11; S10 said 18, really 17). Counts now come from the test output.

### S10 (Nov 26): done
- **Guided steps** (`components/Steps.tsx`): 1 Reference · 2 Product · 3 Explore · 4 Design · 5 Export.
  - Tabs stay pinned at the top of the controls; each step shows only its panels (others hidden, not unmounted).
  - Back/Next at the end of each step.
  - The open step is remembered per browser (`localStorage`, wrapped in try/catch).
  - Section headings lost their numbers; Explore moved from under the poster into step 3.
- **Export** (`engine/export.ts` + `components/ExportPanel.tsx`):
  - `renderPoster()` draws any size off-screen at the 2× resolution, then scales down. The user's moves and layer edits carry over to every size.
  - PNG/JPG: one file per size (`brand-layout-4x5.png`), saved one after another.
  - PDF: one file, a page per size (jsPDF 4.2.1, MIT, lazy-loaded).
  - Large option = 2160 px wide. JPG/PDF get a white base (no transparency).
  - The quick "Download PNG" under the poster uses the same renderer; its message clears after 5 s (fixes the old stale "Saved as…").
- Verified: S10 test 17/17 (steps, remembered step, 1 and 3 sizes, JPG smaller, 3-page PDF at the correct page sizes, 2160×2700 large, download matches the preview within 0.65% of pixels, phone width).
  - All earlier tests updated for the step layout (they open the step they need first) and pass.

### Product recolour (Nov 26): done (user request, between S6 and S10)
- `engine/adjust.ts`: `adjustProduct()` recolours the prepared product photo; the original is never changed.
  - **Colorize** maps the product's own 2nd–98th percentile brightness range onto the chosen colour (deep shade → colour → light tint), so white products take the colour and keep their shading.
  - Hue and saturation use the CSS filter colour matrices; brightness and contrast are linear. Transparent pixels are skipped.
- The settings live in `style` (`pColorOn`, `pColor`, `pStrength`, `pHue`, `pSat`, `pBright`, `pContrast`), so they're undoable and saved with designs.
  - App applies them after a 60 ms settle; Explore previews use the recoloured product.
- UI (section 2, when a photo is in): Colorize + colour (picking one turns it on) + strength; "Use headline / badge / background 2 colour"; hue, saturation, brightness, contrast; "Reset product colour". Slider values now show for unitless ranges.
- Verified: 11/11 recolour checks (white → blue with shading kept, transparency kept, hue/brightness, undo, reset, badge-colour button). About 150 ms for a 1400×2400 photo. All earlier tests pass.

### Editor layout (Nov 26): done (user request)
- Desktop (> 820 px): the app fills the window. The title stays on top and the controls and poster columns each scroll on their own (`overscroll-behavior: contain`, thin scrollbars), so the poster stays visible while scrolling the controls. Phones keep normal page scrolling.
- Verified: 9/9 scroll checks (last control reachable, poster in view, page never scrolls, Explore/Layers reachable, phone unchanged). All earlier tests pass.
- Later: recolouring only one part (e.g. the sole) needs object selection (S16).

### S6 (Nov 26): done
- `engine/cutout.worker.ts` runs BRIA RMBG-1.4 through Transformers.js 4.3.2 (Apache-2.0; the model itself is non-commercial, fine for personal use) in a Web Worker.
  - WebGPU (fp16) when available, otherwise WASM (q8, ~44 MB download, cached by the browser).
  - The library's ready-made background-removal pipeline rejects RMBG-1.4's model type, so the model loads with `model_type: 'custom'`. Pre- and post-processing are ours: resize to 1024², centre on 0.5, min-max mask stretched back to full size into the alpha channel.
- `engine/cutout.ts`: main-thread wrapper with progress phases. Download errors become a plain message.
- Section 2: a "Remove background (AI)" button with a download progress bar.
  - The result replaces the photo as one undo step (`setCutout`, which also turns off the simple white removal).
  - The old option is renamed "Simple white removal (plain white backgrounds only)".
  - Note in the UI: only use photos you own.
- `vite.config.ts`: Transformers.js excluded from dep pre-bundling (avoids a dev-server reload); workers built as ES modules. The ONNX runtime (6.8 MB gzipped) ships with the app and loads only on first use.
- Verified with the real model in headless Chrome (CPU path):
  - First run including download 14 s; cached run 2 s.
  - Grey-gradient background → transparent; white product kept; undo restores the original.
  - All earlier tests still pass (108 checks).
- Limitation: a hard-edged shadow can be kept as part of the product; soft real-photo shadows are usually removed.

### S7–S9 (Nov 26): done
- **S7 engine:**
  - `engine/parts.ts` holds `Builder`, the shared parts: background (radial/linear/solid + texture), headline (stretch/fit, left/centre, rotatable), text line (shrinks to max width), product (soft/long/floor/no shadow), fruit, mint, price badge (circle/burst/tag), mark/logo, torn strip, podium, accents, added images.
  - `engine/layouts.ts` has 8 layouts (Type behind = the original soda poster, Torn strip, Split panel, Stage, Framed card, Diagonal band, Minimal, Bold stack). `layout.ts` picks the layout and merges the user's layer order.
  - Each layer carries `field` for on-poster text editing.
  - Switching layout resets moves (one undo step).
  - Product size is capped by width so 9:16 posters don't get an over-wide product.
- **Soda look unchanged:** old vs new exports compared pixel by pixel against the previous commit, ≤ 0.008% of pixels differ (anti-aliasing noise) in 4 setups.
- **S8:**
  - 14 fonts (serif, sans, condensed, script), loaded only when used.
  - Small-text font, headline case, second background colour, background style, texture, product shadow, badge shape, accents (sparkles/dots/rings/confetti).
  - Custom font upload (`engine/fonts.ts`): TTF/OTF/WOFF/WOFF2 checked by signature, ≤ 10 MB, saved in IndexedDB, reloaded on start.
  - Added images (`extras` in the snapshot; Add image / Remove in Layers), saved with designs, covered by undo.
- **S9:**
  - Claude's schema now picks layout + 3 alternatives and every new style field; all sanitized (unknown values dropped, max 2 accents).
  - `ExploreLayouts` renders the current style in all 8 layouts (`engine/thumb.ts`, debounced), Claude's picks first ("Suggested", "Also fits").
- **Text layers** are clickable anywhere in their box; pictures still use visible-pixel hits.
- **Verified in headless Chrome:**
  - S7–S9 test 23/23; all earlier tests pass (S2 15, S3 17, S4 19, kit 10, S5 22, sharp 2).
  - Paint after a change: tilt ~25 ms, layout switch ~55 ms.
  - No console errors; phone width OK.
- **Testing notes:**
  - Headless Chrome's GPU canvas garbles some small text, so visual checks run with `--disable-accelerated-2d-canvas --disable-gpu`.
  - `document.fonts.check()` reports fonts as ready before they download, so the app always calls `fonts.load()`.

## Next session
- S11 deploy: user said go on Nov 29 ("lets uploaded it in vercel"). Live at https://copycraft-app.vercel.app. Ask before each later redeploy.
  - Remove the dev-only test hook (Vite drops it automatically) and check there's no `console.log`.
- Pro panels (layer thumbnails, opacity, blend modes, History list, Swatches): done Nov 29.
- The user should test AI background removal on their real sneaker photo.
- Try Extract style again with the real key: Claude now also picks the layout and the alternatives (S9).
- Extract style was verified with the user's real key on Nov 26 (torn-paper citrus reference → "Torn Paper Citrus Reveal").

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
