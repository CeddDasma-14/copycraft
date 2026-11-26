# Poster Style Copier — Generator Plan

Status: planning only. Nothing is built until approved.

## 0. Prototype (reference)

- **Live prototype:** [Poster Style Copier](https://claude.ai/artifact/SDHPQo3MkVZcQTpzAwxfKB) (Claude artifact, private to the owner)
- **Source file:** `poster-copier.html` (single HTML file, vanilla JS + canvas)

| Area | What the prototype does |
|---|---|
| 1. Reference style | Shows the loaded style recipe; upload a new reference and press "Extract style" (Claude vision) to fill the settings |
| 2. Your product | Upload a product photo; optional white-background removal with strength slider; brand name and flavor label; sample can when no photo |
| 3. Flavor and colors | 8 flavor presets; slice and corner fruit pickers; 6 color pickers (background, headline, badge, can top, can bottom, badge text) |
| 4. Text | Headline lines 1 and 2, font (Anton, Bebas Neue, Oswald, Archivo Black), currency, price, tagline, corner mark |
| 5. Layout and effects | Product tilt and size; toggles for droplets, mint, slices, corner fruit, corner blur, price badge; reset to reference style |
| Output | 4:5, 1:1, 9:16; PNG download |

The Vercel generator starts from this prototype and adds the features in sections 2–4.

## 1. Decisions

| Question | Decision |
|---|---|
| Tool | One standalone generator; Claude Design removed, its features moved into the generator |
| Server | None; browser-only static site |
| Hosting | Vercel Hobby (free; personal, non-commercial use) |
| Use | Personal, shared with friends by link |
| AI rendering | Not now; everything is code-drawn |
| Categories | Product poster first, then more (see roadmap) |
| Direction (Nov 26) | **Versatile poster maker, not a soda template.** Any reference + any raw product photo. The style is copied through a general design engine (layouts, text blocks, decorations, product treatments). Claude picks and fills the design; without a key, Color Thief + manual layout choice. "Explore" shows 3–4 variations. Copies the style, not the reference's artwork |
| Flow (Nov 26) | Reference first → your product → explore variations → edit → export |

## 2. Generator features (moved from Claude Design)

| Feature | How the generator does it | Library |
|---|---|---|
| Drag, resize, rotate any element | Every poster part is a layer you can grab | Konva (MIT) |
| Edit text on the poster | Click a headline or price to type | Konva |
| Layers panel | Reorder, hide, lock layers | Konva |
| Undo / redo | History of every change | Own code |
| Upload images and fonts | Product photo, logo, extra fruit, custom fonts | Browser file input |
| Brand kit | Saved colors, fonts and logo reused on every design | Saved in the browser |
| Several sizes at once | One design rendered as 4:5, 1:1 and 9:16 | Own code |
| Template library | Save, duplicate and reload designs | IndexedDB |
| Export | PNG, JPG and PDF download | Canvas + jsPDF |
| Share | Send the Vercel link; designs can be shared as a file | — |

Not included: live co-editing and comments (they need a server).

## 3. How it runs without a server

| Part | Method | Notes |
|---|---|---|
| Palette from a reference | [Color Thief](https://github.com/lokesh/color-thief) | MIT; instant |
| Product cut-out | [Transformers.js](https://github.com/huggingface/transformers.js) + BRIA RMBG-1.4, or [img.ly background-removal-js](https://github.com/imgly/background-removal-js) | One-time model download, then cached. RMBG-1.4 is non-commercial; img.ly is AGPL (keep the repo public). Both fine for personal use |
| "Extract style" (optional) | Each user pastes their own Anthropic API key; the browser calls Claude directly | Uses the opt-in browser header; each person's key stays in their own browser |
| Poster drawing | Current canvas code moved onto Konva layers | Same look |
| Saving designs | IndexedDB per browser | Not synced between devices |
| Hosting | Vercel Hobby | Free |

Without an API key the generator still works: Color Thief fills in the colors and the rest is set with the controls.

## 4. Photoshop-style editing tools

| Photoshop feature | Generator version | Method | Model / library |
|---|---|---|---|
| Remove Background | One-click product or person cut-out | AI segmentation | BRIA RMBG-1.4 via Transformers.js |
| Object Selection | Click an object to select it; right-click to exclude | AI segmentation from clicks | [SlimSAM](https://huggingface.co/Xenova/slimsam-77-uniform) |
| Remove tool / Content-Aware Fill | Click or brush over a person or object to remove it | SlimSAM mask → inpainting | [LaMa ONNX](https://huggingface.co/sapienkit/LaMa-ONNX) (Apache-2.0; [37 MB quantized](https://huggingface.co/othytenk/lama-int4-int8)) or MI-GAN ([inpaint-web](https://github.com/lxfater/inpaint-web)) |
| Spot Healing brush | Brush over spots, dust, wires, small text | Inpainting on a small mask | LaMa / MI-GAN |
| Super Resolution | Upscale 2×–4× | AI super-resolution | Real-ESRGAN or Swin2SR; [UpscalerJS](https://github.com/thekevinscott/upscalerjs) |
| Lens Blur / depth effects | Background blur, fog, depth haze | AI depth map → blur by distance | [Depth Anything V2 Small](https://huggingface.co/onnx-community/depth-anything-v2-small) (Apache-2.0) |
| Match Color | Copy a reference photo's color look | Color statistics transfer | Own code |
| Adjustments | Exposure, levels, curves, HSL, white balance, vibrance, sharpen, vignette, grain | GPU shaders | WebGL filters (e.g. PixiJS filters) |
| Crop, rotate, straighten, perspective | Transform tools | Canvas | Konva |
| Layers, masks, blend modes | Non-destructive editing | Canvas compositing | Konva |
| Text and layer effects | Stroke, shadow, glow, gradient text | Canvas | Konva |
| Generative Fill / Expand | Prompt to add or extend | Diffusion model | Not now (AI rendering) |

**Removal flow:** click the person → SlimSAM mask → widen the mask slightly → LaMa fills → brush to touch up.

**Limits**

- With WebGPU (recent Chrome, Edge, Safari) most tools take about 1–5 seconds; older phones are slower.
- Each AI tool downloads its model on first use (about 5–50 MB), then it is cached. Models load only when their tool is opened.
- Removal works best on simple backgrounds (walls, sky, sand, floors); large holes in busy scenes can look smeared.
- Use removal only on photos you own.

## 5. AI rendering

The current Sprite-style poster uses no AI rendering. Every part is drawn by code, so the same settings always give the same poster.

| Poster part | How it is made |
|---|---|
| Background | Radial gradient between two colors |
| Headline | Font text stretched to fill the frame |
| Can | Shapes, gradients and a silver rim (or the uploaded photo) |
| Water droplets | Small circles with a highlight and shadow, placed by a fixed seed |
| Fruit slices and corners | Circles and wedges with segments; corners blurred by code |
| Mint leaves | Curved leaf shapes with vein lines |
| Shadow | Canvas drop-shadow settings |

The optional **Extract style** button only reads a reference image and fills in settings. It never draws pixels.

| | Code-drawn (now) | AI rendering (later, optional) |
|---|---|---|
| Look | Clean, graphic, consistent | Photo-real fruit, splashes, lighting |
| Product and logo | Kept exactly | Can be distorted |
| Text and price | Always correct | Often misspelled |
| Speed | Instant | 10–60 seconds per image |
| Cost | Free | GPU or paid API |
| Needs a server | No | Yes (or a paid API) |
| Control | Every value adjustable | Re-roll until it looks right |

Possible later step: keep the code-drawn layout and text, and use AI only for the background and lighting behind the real product photo.

## 6. Asset category roadmap

All categories share the same engine (layers, brand kit, export, editing tools); only the template and recipe change.

| # | Category | What it copies from a reference | Inputs | Priority |
|---|---|---|---|---|
| 1 | Product poster | Layout, headline style, garnish, droplets, palette, shadow | Product photo, flavor, price | Prototype done |
| 2 | Photo style copier | Color grade, tone curve, warmth, saturation, grain, vignette | Raw photo | High |
| 3 | Social media post and carousel | Grid, text overlay, brand colors, slide template | Photos, captions | High |
| 4 | YouTube thumbnail / cover | Subject cut-out, outlined text, high-contrast background, arrows | Face or product photo, title | High |
| 5 | Promo / sale banner | Price burst, discount badge, urgency layout | Product, discount, dates | High |
| 6 | Menu / price board | Item grid with prices, food photos, section headers | Item list, photos | Medium |
| 7 | Event flyer / invitation | Date block, venue, hero image, type mood | Event details | Medium |
| 8 | Quote / announcement card | Background treatment, text box, font pairing | Text | Medium |
| 9 | Logo lockup and brand kit | Palette, font pairing, logo placement | Logo, colors | Medium (used by all) |
| 10 | Website hero / landing mockup | Section layout, buttons, color system, imagery | Copy, screenshots | Lower |
| 11 | Packaging label | Label layout, flavor color coding, finish | Product name, flavors | Lower |

Build order: 1 → 2 → 9 → 3 → 5 → 4, then the rest.

## 7. Pipeline

1. **Analyze reference:** Color Thief palette, plus optional Claude vision recipe (JSON).
2. **Prepare product:** background removal in the browser.
3. **Edit photo (optional):** remove objects, heal, upscale, adjust, blur.
4. **Compose:** apply the recipe to a layered template with presets.
5. **Edit:** drag, resize, retype, undo in the generator.
6. **Export:** PNG, JPG or PDF at 4:5, 1:1 and 9:16.

## 8. Style recipe: fresh soda poster

Source: the Sprite product poster reference. Only the style is recorded, not the brand.

### Format

| Element | Value |
|---|---|
| Category | Graphic design: product poster / social ad |
| Canvas | 4:5 portrait, 1080 × 1350 px (also 1:1 and 9:16) |
| Mood | Fresh, cold, clean, commercial |

### Layout

| Element | Value |
|---|---|
| Headline | Two lines, ultra-condensed heavy sans, all caps, filling ~78% width and ~37% height per line |
| Layers (back to front) | Background → headline → mint → product → slices → price badge → blurred corner fruit |
| Product | Centered, overlapping both headline lines, ~62% of poster height |
| Tilt | About −10° (top leans left) |
| Balance | Diagonal: corner fruit top-right and bottom-left; slices mid-left and upper-right |
| Negative space | Low; type fills the frame |

### Colors (lemon-lime)

| Role | Hex |
|---|---|
| Background (warm off-white, radial light center) | #E8E7E0 |
| Headline | #1F8A3C |
| Product top | #1D3F8F |
| Product bottom | #1F9A3E |
| Price badge | #1D2F7A |
| Badge text | #FFFFFF |
| Accents | Lime #9FD43C, lemon #F7D42E, mint #4FA83A |

Rule: one dominant brand color for type, one deep accent for the price, fruit colors as highlights.

### Lighting

- Soft, bright studio light from the upper left.
- Glossy highlight band on the left third of the can.
- Soft drop shadow down and right (x 18 px, y 30 px, blur 45 px).
- High-key; no dramatic contrast.

### Texture and effects

- Condensation droplets across the product, each with a highlight and dark lower edge.
- Frost or splash burst behind the logo area.
- Corner fruit heavily blurred; everything else sharp.

### Garnish

- Two citrus wedges floating in front, rotated opposite ways.
- Mint sprigs behind the product (top-right and bottom-left).
- Oversized citrus halves cropped at two opposite corners.

### Typography

| Element | Value |
|---|---|
| Headline | Ultra-condensed grotesque (Anton, Bebas Neue, Oswald Bold, Archivo Black) |
| Price | Bold condensed numerals; small currency above |
| Brand mark | Small logo or monogram, bottom right, headline color |

### Editable variables

| Variable | Default |
|---|---|
| Product image | Cut-out PNG; white-background removal optional |
| Brand name | Fizzo (sample) |
| Flavor | Lemon-lime |
| Headline line 1 / 2 | FRESH / brand name |
| Font | Anton |
| Colors | Background, headline, badge, badge text, product top, product bottom |
| Slice fruit / corner fruit | Lime / lemon |
| Price | ₱ 35.00 (sample) |
| Tagline / corner mark | "Ice cold. Locally made." / FZ (sample) |
| Toggles | Droplets, mint, slices, corner fruit, corner blur, price badge |
| Tilt / size | −10° / 100% |
| Output size | 4:5, 1:1, 9:16 |

### Flavor presets

| Preset | Background | Headline | Product top → bottom | Badge | Fruit | Word |
|---|---|---|---|---|---|---|
| Lemon-lime | #E8E7E0 | #1F8A3C | #1D3F8F → #1F9A3E | #1D2F7A | Lime / lemon | FRESH |
| Calamansi | #EEF0E2 | #3F7F1A | #2F6B14 → #F2B51C | #2F6B14 | Calamansi | TANGY |
| Orange | #F3EBE0 | #EC7410 | #D9430E → #F6A21A | #7A2A0A | Orange | ZESTY |
| Lemon | #F4F0DC | #D9A400 | #C98A00 → #F6D21C | #1F6B3A | Lemon | SUNNY |
| Pink grapefruit | #F4E6E3 | #DE4A66 | #B8264A → #F39A7A | #5A1430 | Grapefruit | PINK |
| Blood orange | #F2E4DC | #B3202E | #6E0F1C → #E2551F | #2B0A10 | Blood orange / orange | BOLD |
| Strawberry | #F6E9EC | #D91E3C | #8F0F2A → #EF3B55 | #2F6B2A | Strawberry | BERRY |
| Grape | #ECE8F2 | #6B2FA3 | #2C1458 → #8A3FC4 | #2C1458 | Grape | GRAPE |

### Recipe JSON

```json
{
  "category": "graphic_design.product_poster",
  "canvas": { "ratio": "4:5", "w": 1080, "h": 1350 },
  "layout": { "headline_lines": 2, "headline_fill": [0.78, 0.37], "product_center": [0.5, 0.5], "product_height": 0.62, "tilt": -10 },
  "layers": ["background", "headline", "mint", "product", "slices", "badge", "corner_fruit"],
  "color": { "bg": "#e8e7e0", "head": "#1f8a3c", "canTop": "#1d3f8f", "canBot": "#1f9a3e", "badge": "#1d2f7a", "badgeText": "#ffffff" },
  "lighting": { "key": "upper-left", "quality": "soft", "shadow": { "x": 18, "y": 30, "blur": 45, "alpha": 0.32 } },
  "texture": { "droplets": true, "corner_blur": true },
  "garnish": { "slices": "lime", "corner": "lemon", "mint": true },
  "type": { "font": "Anton", "case": "upper" },
  "mood": ["fresh", "cold", "clean", "commercial"]
}
```

## 9. Reference repos

### Browser-side tools

| Repo | Use | License |
|---|---|---|
| [lokesh/color-thief](https://github.com/lokesh/color-thief) | Palette extraction | MIT |
| [huggingface/transformers.js](https://github.com/huggingface/transformers.js) | Runs RMBG-1.4, SlimSAM, Depth Anything in the browser | Apache-2.0 |
| [imgly/background-removal-js](https://github.com/imgly/background-removal-js) | Background removal | AGPL-3.0 |
| [lxfater/inpaint-web](https://github.com/lxfater/inpaint-web) | Object removal + upscaling | GPL-3.0 |
| [thekevinscott/upscalerjs](https://github.com/thekevinscott/upscalerjs) | Upscaling | See repo |
| [konvajs/konva](https://github.com/konvajs/konva) | Canvas layers, drag, transform, export | MIT |
| [fabricjs/fabric.js](https://github.com/fabricjs/fabric.js) | Alternative canvas engine | MIT |

### Editor references

| Repo | Use |
|---|---|
| [polotno-project/polotno-studio](https://github.com/polotno-project/polotno-studio) | Canva-style editor reference (SDK is commercial) |
| [ikuaitu/vue-fabric-editor](https://github.com/ikuaitu/vue-fabric-editor) | Template editor reference |
| [xarmian/canvas](https://github.com/xarmian/canvas) | Template → many variants via URL |

### Later (server / AI rendering)

| Repo | Use |
|---|---|
| [danielgatis/rembg](https://github.com/danielgatis/rembg) | Server-side background removal (MIT) |
| [Sanster/IOPaint](https://github.com/Sanster/IOPaint) | Self-hosted removal and inpainting |
| [tencent-ailab/IP-Adapter](https://github.com/tencent-ailab/IP-Adapter) | Image-prompt style transfer |
| [InstantStyle/InstantStyle](https://github.com/InstantStyle/InstantStyle) | Style-only transfer |
| [cubiq/ComfyUI_IPAdapter_plus](https://github.com/cubiq/ComfyUI_IPAdapter_plus) | ComfyUI style/composition nodes (GPL-3.0) |
| [lllyasviel/IC-Light](https://github.com/lllyasviel/IC-Light) | Relighting a product to match a scene |

### Research

| Project | Note |
|---|---|
| [CreatiPoster](https://github.com/graphic-design-ai/creatiposter) | Multi-layer, editable poster generation |
| [PosterOmni](https://ephemeral182.github.io/PosterOmni/) | Image-to-poster following a reference |
| [PosterCraft](https://arxiv.org/abs/2506.10741) | Unified text, art and layout |
| [PosterVerse](https://github.com/wuhaer/PosterVerse) | HTML-based poster typography |

## 10. Stage roadmap (re-planned Nov 26, 2026: versatile poster maker)

Each stage is built, shown and tested before the next one starts. The Nov 25 roadmap was one fixed soda design plus separate category templates. It is replaced by one flexible design engine that any reference can drive (see §1 Direction).

### v1: versatile poster maker

| Stage | What | Status |
|---|---|---|
| S1 | Port the prototype onto Konva layers | Done |
| S2 | Drag/resize/rotate, edit text on the poster, layers panel | Done |
| S3 | Undo/redo | Done |
| S4 | Brand kit + saved designs | Done |
| S5 | Reference colours (Color Thief) + optional Claude style read | Done |
| S6 | AI background removal for the product photo (RMBG-1.4, in the browser) | |
| S7 | Flexible design engine: general layer types (background, text block, product, shape/decoration, image); the soda poster rebuilt as the first design | |
| S8 | Layout library (~8: centred hero, split, stage/podium, big type behind, card frame, diagonal band, grid…), decoration library, bigger font set, custom font + extra image upload | |
| S9 | Claude reads the reference and builds a full design (layout, fonts, text styles, decorations, product treatment); "Explore" shows 3–4 variations; Color Thief + manual layout without a key | |
| S10 | Guided flow: Reference → Product → Explore → Edit; export PNG/JPG/PDF in 4:5, 1:1, 9:16 | |
| S11 | Deploy to Vercel | |

### v2: photo editing

| Stage | What |
|---|---|
| S12 | Adjustments: exposure, levels, curves, HSL, white balance, vibrance, sharpen, vignette, grain |
| S13 | Match Color (copy a reference photo's colour grade onto the product photo) |
| S14 | Photo style copier (category 2), built from S12 + S13 |
| S15 | Crop, straighten, perspective |
| S15b | **Colour zones, part A** (saved Nov 26): "Edit colours by area" opens a zoomable product editor. Zones each have their own colorize/strength/hue/saturation/brightness; unzoned areas keep the whole-product colour. Tools: brush (size, softness), eraser, magic wand (connected similar colour, tolerance). Undo + saved with designs. No downloads |

### v3: AI photo tools

| Stage | What |
|---|---|
| S16 | Object select (SlimSAM), also **colour zones part B**: "Smart select (AI)": click a part (sole, laces) and the whole part becomes a zone, even white-on-white. ~50 MB one-time download, runs in the browser |
| S17 | Object removal + spot healing (LaMa / MI-GAN) |
| S18 | Upscale 2×–4× |
| S19 | Lens blur / depth effects (Depth Anything V2) |

### v4: extras

| Stage | What |
|---|---|
| S20 | Optional AI-painted backgrounds behind the real product (option C; needs a paid image service) |
| S21+ | More layouts and sizes: social carousel, YouTube thumbnail 16:9, sale banners, menu board, event flyer |

The old category templates (social post, promo banner, thumbnail, menu, flyer…) become layouts and sizes in the S8 library instead of separate builds.

**Still open from the original v1 feature list (§2), found in the Nov 26 review of the plan PDF:**
- **S10b, text effects:** outline, shadow, glow and gradient text for headlines. They were meant to move into S7/S8 but were not built.
- **S10c, share a design as a file:** export a design file and open it on another device or from a friend. Generative Fill / Expand and copying a reference's actual artwork stay out (they need AI rendering; see §5).
