# Graph Report - Media Copier Generator  (2026-11-29)

## Corpus Check
- 55 files · ~58,723 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .css 1)

## Summary
- 598 nodes · 1732 edges · 25 communities (24 shown, 1 thin omitted)
- Extraction: 90% EXTRACTED · 10% INFERRED · 0% AMBIGUOUS · INFERRED: 180 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `2c89aafc`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- CLAUDE.md - Vibe Coding Mastery Framework
- package.json
- render
- Prototype Settings & Style Apply
- layout.ts
- In-Browser AI Editing Tools
- Sprite Reference Style
- Plan & Category Roadmap
- Fizzo Output Poster
- Fonts
- Controls.tsx
- presets.ts
- designfile.ts
- Recipe JSON Schema (template contract)
- Poster Style Copier - Generator Plan
- Build Stages S1-S8
- applyAI() validate and apply extracted style
- devDependencies
- mix
- BackgroundStudio.tsx
- cutout.worker.ts
- cutout.worker.ts
- vercel.json
- fonts.ts
- scripts

## God Nodes (most connected - your core abstractions)
1. `makeCanvas()` - 46 edges
2. `usePoster` - 46 edges
3. `ctx()` - 45 edges
4. `mix()` - 28 edges
5. `Controls()` - 26 edges
6. `Builder` - 25 edges
7. `Style` - 25 edges
8. `BackgroundStudio()` - 18 edges
9. `Ctx` - 17 edges
10. `react` - 16 edges

## Surprising Connections (you probably didn't know these)
- `Token Discipline` --semantically_similar_to--> `Token Efficiency Rules`  [INFERRED] [semantically similar]
  Poster-Copier-Dev-Guide.md → tasks/token-efficiency.md
- `Windows Encoding Rule (no PowerShell edits)` --semantically_similar_to--> `Lesson: PowerShell Corrupted Peso/Emoji`  [INFERRED] [semantically similar]
  Poster-Copier-Dev-Guide.md → tasks/lessons.md
- `Lesson: Do Only What Was Asked` --conceptually_related_to--> `Poster Style Copier - Development Guide`  [INFERRED]
  tasks/lessons.md → Poster-Copier-Dev-Guide.md
- `S1: Port Prototype Drawing to Konva` --implements--> `Port, Don't Rewrite (canvas to Konva)`  [INFERRED]
  tasks/todo.md → Poster-Copier-Dev-Guide.md
- `S1: Port Prototype Drawing to Konva` --references--> `render()`  [INFERRED]
  tasks/todo.md → poster-copier.html

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Prototype poster render flow (render -> layer/can/drops, piece/fruit, mint/leaf, fitText)** — poster_copier_render, poster_copier_layer, poster_copier_can, poster_copier_drops, poster_copier_piece, poster_copier_fruit, poster_copier_mint, poster_copier_fittext [EXTRACTED 1.00]
- **Ice-Cold Freshness Cues** — sprite_poster_condensation_droplets, sprite_poster_mint_leaves, sprite_poster_lime_wedges, sprite_poster_headline [INFERRED 0.75]
- **Text-behind-product poster composition** — fizzo_lemonlime_copy_fresh_fizzo_headline, fizzo_lemonlime_copy_can, fizzo_lemonlime_copy_citrus_garnish, fizzo_lemonlime_copy_price_badge, fizzo_lemonlime_copy_tagline [INFERRED 0.85]
- **Lazy-loaded in-browser AI models via Transformers.js** — poster_style_copier_plan_rmbg_1_4, poster_style_copier_plan_slimsam, poster_style_copier_plan_lama_inpainting, poster_style_copier_plan_depth_anything, poster_copier_dev_guide_lazy_load_models [INFERRED 0.85]
- **Citrus and Herb Garnish System** — sprite_poster_lime_wedges, sprite_poster_mint_leaves, sprite_poster_lemon_halves, sprite_poster_product_can [INFERRED 0.85]
- **Depth Layering (background text, hero can, blurred foreground)** — sprite_poster_headline, sprite_poster_product_can, sprite_poster_lemon_halves, sprite_poster_layout [INFERRED 0.85]
- **Style extraction: reference -> Extract style / Color Thief -> recipe JSON -> validated apply** — poster_style_copier_plan_extract_style, poster_style_copier_plan_color_thief, poster_style_copier_plan_recipe_json, poster_copier_extract_handler, poster_copier_applyai, poster_copier_dev_guide_untrusted_recipe_validation [INFERRED 0.85]

## Communities (25 total, 1 thin omitted)

### Community 0 - "CLAUDE.md - Vibe Coding Mastery Framework"
Cohesion: 0.17
Nodes (8): CLAUDE.md - Vibe Coding Mastery Framework, 5-Phase Project Framework (Discovery, Planning, Building, Polish, Handoff), Poster Style Copier - Development Guide, Obsidian Vault (Poster Style Copier hub), Lessons Learned, Todo: Poster Style Copier, v1 Scope: Product Poster on New Engine, Token Efficiency Rules

### Community 1 - "package.json"
Cohesion: 0.13
Nodes (20): dependencies, @anthropic-ai/sdk@1.8.0, colorthief@3.5.0, idb-keyval@6.3.0, jspdf@4.2.1, react@19.3.1, react-dom@19.3.1, react-konva@19.3.2 (+12 more)

### Community 2 - "render"
Cohesion: 0.16
Nodes (15): berry(), can() sample can drawing, citrus(), cluster(), drops() condensation droplets, fitText(), FR (fruit color table), fruit() dispatcher (+7 more)

### Community 3 - "Prototype Settings & Style Apply"
Cohesion: 0.08
Nodes (60): adjustProduct(), hueSatMatrix(), NEUTRAL_ADJUST, ProductAdjust, CutoutPhase, getWorker(), removeBackground(), can() (+52 more)

### Community 4 - "layout.ts"
Cohesion: 0.06
Nodes (59): konva@10.9.1, App(), UI_FONTS, ExportPanel(), FORMATS, Editing, FIELD_LABEL, PosterStage() (+51 more)

### Community 5 - "In-Browser AI Editing Tools"
Cohesion: 0.27
Nodes (11): Depth Anything V2 Small (lens blur / depth effects), img.ly background-removal-js, inpaint-web, LaMa ONNX / MI-GAN Inpainting, Photoshop-Style Editing Tools, Removal Flow (SlimSAM mask -> widen -> LaMa fill -> touch up), BRIA RMBG-1.4 (background removal model), SlimSAM (object selection) (+3 more)

### Community 6 - "Sprite Reference Style"
Cohesion: 0.23
Nodes (13): Plain Off-White Gradient Background, Small Green 'Z' Brand Mark (bottom right), Condensation Droplets and Frost on Can, Headline 'FRESH SPRITE' (giant condensed bold sans, green), Centered Hero Layout with Text-Behind-Product Depth, Blurred Lemon Halves at Corners, Soft Studio Lighting with Drop Shadows, Lime Wedge Garnish (+5 more)

### Community 7 - "Plan & Category Roadmap"
Cohesion: 0.13
Nodes (14): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noUnusedLocals (+6 more)

### Community 8 - "Fizzo Output Poster"
Cohesion: 0.33
Nodes (9): Fizzo Lemon-Lime Soda Can, Lime Wedges, Mint Leaves and Blurred Lemon Slices, Green / Navy / Off-White Palette, FIZZO Brand Logo, FRESH FIZZO Background Headline, Lemon-Lime Flavor, Fizzo Lemon-Lime Promotional Poster, PHP 35.00 Price Badge (+1 more)

### Community 10 - "Controls.tsx"
Cohesion: 0.06
Nodes (73): BrandKitPanel(), errText(), ChooseDesign(), idOf(), ids, Accents(), CASES, Check() (+65 more)

### Community 11 - "presets.ts"
Cohesion: 0.07
Nodes (50): errText(), ReferencePanel(), analyzeReference(), classify(), hex(), Kind, largestGroup(), forgetKey() (+42 more)

### Community 12 - "designfile.ts"
Cohesion: 0.15
Nodes (30): errText(), SavedDesigns(), when(), CHOICES, clamp(), imageFromDataURL(), isHex(), isId() (+22 more)

### Community 13 - "Recipe JSON Schema (template contract)"
Cohesion: 0.18
Nodes (7): Security Playbook (24 rules), window.claude.use init (downloads, sample), Download PNG handler, Extract style click handler (sampler.json prompt), Extract Style (Claude vision, user's own key), Generation Pipeline (analyze, prepare, edit, compose, edit, export), Recipe JSON Schema (template contract)

### Community 14 - "Poster Style Copier - Generator Plan"
Cohesion: 0.11
Nodes (15): poster-copier.html (prototype), Vercel Hobby Hosting, Poster Style Copier - Generator Plan, Brand Kit, Asset Category Roadmap (11 categories), fabric.js (alternative canvas engine), Generator Features (layers, undo/redo, brand kit, multi-size, templates, export), IndexedDB Template Library (+7 more)

### Community 15 - "Build Stages S1-S8"
Cohesion: 0.40
Nodes (4): Color Thief (palette extraction), Sprite Poster Reference, Build Stages S1-S8, S1: Port Prototype Drawing to Konva

### Community 16 - "applyAI() validate and apply extracted style"
Cohesion: 0.17
Nodes (15): applyAI() validate and apply extracted style, applyFlavor(), BASE (default settings), FL (flavor preset table), process() white-background removal flood fill, RECIPE (style recipe text list), req() requestAnimationFrame render scheduler, reset() (+7 more)

### Community 17 - "devDependencies"
Cohesion: 0.18
Nodes (11): devDependencies, @types/react@19.3.0, @types/react-dom@19.3.0, typescript@7.0.2, vite@8.3.7, @vitejs/plugin-react@6.3.0, @types/react, @types/react-dom (+3 more)

### Community 18 - "mix"
Cohesion: 0.25
Nodes (25): burstPath(), texture(), fitText(), fnt(), mix(), diagonal(), frame(), hero() (+17 more)

### Community 19 - "BackgroundStudio.tsx"
Cohesion: 0.14
Nodes (24): Backdrop, BACKDROPS, BackgroundStudio(), canvas(), ctx2d(), maskFrom(), Pt, readMask() (+16 more)

### Community 20 - "cutout.worker.ts"
Cohesion: 0.27
Nodes (9): @huggingface/transformers@4.3.2, Embeddings, hasWebGPU(), load(), post(), Processor, progress(), Sizes (+1 more)

### Community 21 - "cutout.worker.ts"
Cohesion: 0.36
Nodes (7): applyMask(), hasWebGPU(), load(), Model, post(), progress(), removeSpecks()

### Community 22 - "vercel.json"
Cohesion: 0.50
Nodes (3): framework, headers, $schema

### Community 23 - "fonts.ts"
Cohesion: 0.33
Nodes (8): addFontFile(), db, isFont(), loadSavedFonts(), nameFor(), register(), SavedFont, customFonts

### Community 24 - "scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, preview, typecheck

## Ambiguous Edges - Review These
- `FIZZO Brand Logo` → `Fizzo Lemon-Lime Promotional Poster`  [AMBIGUOUS]
  fizzo-lemonlime copy.png · relation: conceptually_related_to

## Knowledge Gaps
- **19 isolated node(s):** `Obsidian Vault (Poster Style Copier hub)`, `Download PNG handler`, `fabric.js (alternative canvas engine)`, `jsPDF Export`, `Category 2: Photo Style Copier` (+14 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 116 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `Controls.tsx` to `package.json`, `layout.ts`, `presets.ts`, `designfile.ts`, `BackgroundStudio.tsx`?**
  _High betweenness centrality (0.059) - this node is a cross-community bridge._
- **What connects `Obsidian Vault (Poster Style Copier hub)`, `Download PNG handler`, `fabric.js (alternative canvas engine)` to the rest of the system?**
  _19 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.12857142857142856 - nodes in this community are weakly interconnected._
- **Why does `@huggingface/transformers` connect `cutout.worker.ts` to `package.json`, `cutout.worker.ts`?**
  _High betweenness centrality (0.043) - this node is a cross-community bridge._
- **Should `Prototype Settings & Style Apply` be split into smaller, more focused modules?**
  _Cohesion score 0.07981220657276995 - nodes in this community are weakly interconnected._
- **Why does `makeCanvas()` connect `Prototype Settings & Style Apply` to `layout.ts`, `Controls.tsx`, `presets.ts`, `designfile.ts`, `mix`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `FIZZO Brand Logo` and `Fizzo Lemon-Lime Promotional Poster`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._