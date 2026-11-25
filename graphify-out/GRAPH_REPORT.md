# Graph Report - Media Copier Generator  (2026-11-25)

## Corpus Check
- 23 files · ~15,399 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .css 1)

## Summary
- 273 nodes · 550 edges · 11 communities (10 shown, 1 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 29 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ace38780`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Dev Framework & Rules
- Security & Browser-Only
- Prototype Drawing Code
- Prototype Settings & Style Apply
- Editor Engine & Storage
- In-Browser AI Editing Tools
- Sprite Reference Style
- Plan & Category Roadmap
- Fizzo Output Poster
- Fonts
- PosterStage.tsx

## God Nodes (most connected - your core abstractions)
1. `usePoster` - 19 edges
2. `makeCanvas()` - 16 edges
3. `buildPoster()` - 16 edges
4. `ctx()` - 15 edges
5. `compilerOptions` - 13 edges
6. `Poster Style Copier - Generator Plan` - 13 edges
7. `Sprite Poster (Style Reference)` - 11 edges
8. `CLAUDE.md - Vibe Coding Mastery Framework` - 10 edges
9. `Poster Style Copier - Development Guide` - 10 edges
10. `App()` - 9 edges

## Surprising Connections (you probably didn't know these)
- `Token Discipline` --semantically_similar_to--> `Token Efficiency Rules`  [INFERRED] [semantically similar]
  Poster-Copier-Dev-Guide.md → tasks/token-efficiency.md
- `Windows Encoding Rule (no PowerShell edits)` --semantically_similar_to--> `Lesson: PowerShell Corrupted Peso/Emoji`  [INFERRED] [semantically similar]
  Poster-Copier-Dev-Guide.md → tasks/lessons.md
- `S1: Port Prototype Drawing to Konva` --references--> `render()`  [INFERRED]
  tasks/todo.md → poster-copier.html
- `Lesson: Do Only What Was Asked` --conceptually_related_to--> `Poster Style Copier - Development Guide`  [INFERRED]
  tasks/lessons.md → Poster-Copier-Dev-Guide.md
- `Build Stages S1-S8` --references--> `Brand Kit`  [EXTRACTED]
  tasks/todo.md → Poster-Style-Copier-Plan.md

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

## Communities (11 total, 1 thin omitted)

### Community 0 - "Dev Framework & Rules"
Cohesion: 0.05
Nodes (30): CLAUDE.md - Vibe Coding Mastery Framework, 5-Phase Project Framework (Discovery, Planning, Building, Polish, Handoff), Security Playbook (24 rules), poster-copier.html (prototype), window.claude.use init (downloads, sample), Poster Style Copier - Development Guide, Obsidian Vault (Poster Style Copier hub), Vercel Hobby Hosting (+22 more)

### Community 1 - "Security & Browser-Only"
Cohesion: 0.07
Nodes (32): dependencies, konva@10.9.1, react@19.3.1, react-dom@19.3.1, react-konva@19.3.2, zustand@5.1.0, devDependencies, @types/react@19.3.0 (+24 more)

### Community 2 - "Prototype Drawing Code"
Cohesion: 0.09
Nodes (30): applyAI() validate and apply extracted style, applyFlavor(), BASE (default settings), berry(), can() sample can drawing, citrus(), cluster(), drops() condensation droplets (+22 more)

### Community 3 - "Prototype Settings & Style Apply"
Cohesion: 0.15
Nodes (35): can(), drops(), productCanvas(), berry(), blurCanvas(), citrus(), cluster(), fruit() (+27 more)

### Community 4 - "Editor Engine & Storage"
Cohesion: 0.10
Nodes (39): App(), UI_FONTS, Check(), Color(), Controls(), KeysOf, Pick(), Range() (+31 more)

### Community 5 - "In-Browser AI Editing Tools"
Cohesion: 0.18
Nodes (15): Depth Anything V2 Small (lens blur / depth effects), fabric.js (alternative canvas engine), img.ly background-removal-js, inpaint-web, Konva (canvas layer engine), LaMa ONNX / MI-GAN Inpainting, Photoshop-Style Editing Tools, Removal Flow (SlimSAM mask -> widen -> LaMa fill -> touch up) (+7 more)

### Community 6 - "Sprite Reference Style"
Cohesion: 0.23
Nodes (13): Plain Off-White Gradient Background, Small Green 'Z' Brand Mark (bottom right), Condensation Droplets and Frost on Can, Headline 'FRESH SPRITE' (giant condensed bold sans, green), Centered Hero Layout with Text-Behind-Product Depth, Blurred Lemon Halves at Corners, Soft Studio Lighting with Drop Shadows, Lime Wedge Garnish (+5 more)

### Community 7 - "Plan & Category Roadmap"
Cohesion: 0.13
Nodes (14): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noUnusedLocals (+6 more)

### Community 8 - "Fizzo Output Poster"
Cohesion: 0.33
Nodes (9): Fizzo Lemon-Lime Soda Can, Lime Wedges, Mint Leaves and Blurred Lemon Slices, Green / Navy / Off-White Palette, FIZZO Brand Logo, FRESH FIZZO Background Headline, Lemon-Lime Flavor, Fizzo Lemon-Lime Promotional Poster, PHP 35.00 Price Badge (+1 more)

### Community 10 - "PosterStage.tsx"
Cohesion: 0.28
Nodes (8): Editing, FIELD_LABEL, Props, TEXT_FIELDS, TextField, PlacedElement, Poster, PosterElement

## Ambiguous Edges - Review These
- `FIZZO Brand Logo` → `Fizzo Lemon-Lime Promotional Poster`  [AMBIGUOUS]
  fizzo-lemonlime copy.png · relation: conceptually_related_to

## Knowledge Gaps
- **19 isolated node(s):** `Obsidian Vault (Poster Style Copier hub)`, `fabric.js (alternative canvas engine)`, `jsPDF Export`, `Category 2: Photo Style Copier`, `polotno-studio (editor reference)` (+14 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 57 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Poster Style Copier - Generator Plan` connect `Dev Framework & Rules` to `Prototype Drawing Code`, `In-Browser AI Editing Tools`?**
  _High betweenness centrality (0.043) - this node is a cross-community bridge._
- **What connects `Obsidian Vault (Poster Style Copier hub)`, `fabric.js (alternative canvas engine)`, `jsPDF Export` to the rest of the system?**
  _19 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Dev Framework & Rules` be split into smaller, more focused modules?**
  _Cohesion score 0.05380852550663871 - nodes in this community are weakly interconnected._
- **Why does `render()` connect `Prototype Drawing Code` to `In-Browser AI Editing Tools`?**
  _High betweenness centrality (0.032) - this node is a cross-community bridge._
- **Should `Security & Browser-Only` be split into smaller, more focused modules?**
  _Cohesion score 0.0746031746031746 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Security & Browser-Only` to `PosterStage.tsx`, `Editor Engine & Storage`?**
  _High betweenness centrality (0.030) - this node is a cross-community bridge._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `FIZZO Brand Logo` and `Fizzo Lemon-Lime Promotional Poster`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._