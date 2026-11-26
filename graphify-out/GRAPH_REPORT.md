# Graph Report - Media Copier Generator  (2026-11-26)

## Corpus Check
- 40 files · ~32,705 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .css 1)

## Summary
- 435 nodes · 1176 edges · 18 communities (17 shown, 1 thin omitted)
- Extraction: 90% EXTRACTED · 10% INFERRED · 0% AMBIGUOUS · INFERRED: 122 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d30bfbc6`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- CLAUDE.md - Vibe Coding Mastery Framework
- Security & Browser-Only
- render
- Prototype Settings & Style Apply
- presets.ts
- In-Browser AI Editing Tools
- Sprite Reference Style
- Plan & Category Roadmap
- Fizzo Output Poster
- Fonts
- applyAI() validate and apply extracted style
- storage.ts
- Controls.tsx
- Recipe JSON Schema (template contract)
- Architecture Rules
- Generator Features (layers, undo/redo, brand kit, multi-size, templates, export)
- Poster Style Copier - Generator Plan
- mix

## God Nodes (most connected - your core abstractions)
1. `makeCanvas()` - 32 edges
2. `ctx()` - 31 edges
3. `usePoster` - 31 edges
4. `mix()` - 21 edges
5. `Builder` - 21 edges
6. `Controls()` - 17 edges
7. `Style` - 17 edges
8. `diagonal()` - 16 edges
9. `App()` - 15 edges
10. `ReferencePanel()` - 15 edges

## Surprising Connections (you probably didn't know these)
- `Token Discipline` --semantically_similar_to--> `Token Efficiency Rules`  [INFERRED] [semantically similar]
  Poster-Copier-Dev-Guide.md → tasks/token-efficiency.md
- `Windows Encoding Rule (no PowerShell edits)` --semantically_similar_to--> `Lesson: PowerShell Corrupted Peso/Emoji`  [INFERRED] [semantically similar]
  Poster-Copier-Dev-Guide.md → tasks/lessons.md
- `Lesson: Do Only What Was Asked` --conceptually_related_to--> `Poster Style Copier - Development Guide`  [INFERRED]
  tasks/lessons.md → Poster-Copier-Dev-Guide.md
- `S1: Port Prototype Drawing to Konva` --references--> `render()`  [INFERRED]
  tasks/todo.md → poster-copier.html
- `CLAUDE.md - Vibe Coding Mastery Framework` --references--> `Token Efficiency Rules`  [EXTRACTED]
  CLAUDE.md → tasks/token-efficiency.md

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

## Communities (18 total, 1 thin omitted)

### Community 0 - "CLAUDE.md - Vibe Coding Mastery Framework"
Cohesion: 0.22
Nodes (6): CLAUDE.md - Vibe Coding Mastery Framework, 5-Phase Project Framework (Discovery, Planning, Building, Polish, Handoff), Poster Style Copier - Development Guide, Obsidian Vault (Poster Style Copier hub), Lessons Learned, Todo: Poster Style Copier

### Community 1 - "Security & Browser-Only"
Cohesion: 0.05
Nodes (43): dependencies, @anthropic-ai/sdk@1.8.0, colorthief@3.5.0, @huggingface/transformers@4.3.2, idb-keyval@6.3.0, konva@10.9.1, react@19.3.1, react-dom@19.3.1 (+35 more)

### Community 2 - "render"
Cohesion: 0.17
Nodes (15): berry(), can() sample can drawing, citrus(), cluster(), drops() condensation droplets, fitText(), FR (fruit color table), fruit() dispatcher (+7 more)

### Community 3 - "Prototype Settings & Style Apply"
Cohesion: 0.13
Nodes (39): CutoutPhase, getWorker(), removeBackground(), can(), drops(), productCanvas(), burstPath(), fruitPattern() (+31 more)

### Community 4 - "presets.ts"
Cohesion: 0.07
Nodes (56): App(), UI_FONTS, ExploreLayouts(), KEYS, LayersPanel(), Editing, FIELD_LABEL, PosterStage() (+48 more)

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

### Community 10 - "applyAI() validate and apply extracted style"
Cohesion: 0.17
Nodes (15): applyAI() validate and apply extracted style, applyFlavor(), BASE (default settings), FL (flavor preset table), process() white-background removal flood fill, RECIPE (style recipe text list), req() requestAnimationFrame render scheduler, reset() (+7 more)

### Community 11 - "storage.ts"
Cohesion: 0.19
Nodes (23): BrandKitPanel(), errText(), errText(), SavedDesigns(), when(), COLOR_ROLES, ImageThumb(), SwatchPicker() (+15 more)

### Community 12 - "Controls.tsx"
Cohesion: 0.06
Nodes (60): Accents(), CASES, Check(), Color(), Controls(), KeysOf, Pick(), ProductColour() (+52 more)

### Community 13 - "Recipe JSON Schema (template contract)"
Cohesion: 0.18
Nodes (7): Security Playbook (24 rules), window.claude.use init (downloads, sample), Download PNG handler, Extract style click handler (sampler.json prompt), Extract Style (Claude vision, user's own key), Generation Pipeline (analyze, prepare, edit, compose, edit, export), Recipe JSON Schema (template contract)

### Community 14 - "Architecture Rules"
Cohesion: 0.18
Nodes (5): Vercel Hobby Hosting, Asset Category Roadmap (11 categories), Category 2: Photo Style Copier, Category 1: Product Poster, v1 Scope: Product Poster on New Engine

### Community 15 - "Generator Features (layers, undo/redo, brand kit, multi-size, templates, export)"
Cohesion: 0.15
Nodes (11): poster-copier.html (prototype), Brand Kit, Color Thief (palette extraction), fabric.js (alternative canvas engine), Generator Features (layers, undo/redo, brand kit, multi-size, templates, export), IndexedDB Template Library, jsPDF Export, Konva (canvas layer engine) (+3 more)

### Community 16 - "Poster Style Copier - Generator Plan"
Cohesion: 0.29
Nodes (5): Poster Style Copier - Generator Plan, polotno-studio (editor reference), Poster Generation Research (CreatiPoster, PosterOmni, PosterCraft, PosterVerse), Later Server / AI Rendering Repos (rembg, IOPaint, IP-Adapter, InstantStyle, IC-Light), Token Efficiency Rules

### Community 18 - "mix"
Cohesion: 0.29
Nodes (18): texture(), mix(), diagonal(), frame(), hero(), minimal(), productHeight(), split() (+10 more)

## Ambiguous Edges - Review These
- `FIZZO Brand Logo` → `Fizzo Lemon-Lime Promotional Poster`  [AMBIGUOUS]
  fizzo-lemonlime copy.png · relation: conceptually_related_to

## Knowledge Gaps
- **19 isolated node(s):** `Obsidian Vault (Poster Style Copier hub)`, `Category 2: Photo Style Copier`, `polotno-studio (editor reference)`, `Later Server / AI Rendering Repos (rembg, IOPaint, IP-Adapter, InstantStyle, IC-Light)`, `Poster Generation Research (CreatiPoster, PosterOmni, PosterCraft, PosterVerse)` (+14 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 78 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `storage.ts` to `Security & Browser-Only`, `presets.ts`, `Controls.tsx`?**
  _High betweenness centrality (0.043) - this node is a cross-community bridge._
- **What connects `Obsidian Vault (Poster Style Copier hub)`, `Category 2: Photo Style Copier`, `polotno-studio (editor reference)` to the rest of the system?**
  _19 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Security & Browser-Only` be split into smaller, more focused modules?**
  _Cohesion score 0.053877551020408164 - nodes in this community are weakly interconnected._
- **Why does `makeCanvas()` connect `Prototype Settings & Style Apply` to `mix`, `storage.ts`, `presets.ts`, `Controls.tsx`?**
  _High betweenness centrality (0.027) - this node is a cross-community bridge._
- **Should `Prototype Settings & Style Apply` be split into smaller, more focused modules?**
  _Cohesion score 0.12588652482269502 - nodes in this community are weakly interconnected._
- **Why does `ctx()` connect `Prototype Settings & Style Apply` to `mix`, `storage.ts`, `presets.ts`, `Controls.tsx`?**
  _High betweenness centrality (0.026) - this node is a cross-community bridge._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `FIZZO Brand Logo` and `Fizzo Lemon-Lime Promotional Poster`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._