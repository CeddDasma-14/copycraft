# CopyCraft

**Your product. Any style. Ready to post.**

Upload a design you like and a photo of your product. CopyCraft reads the reference's colours and composition, suggests three original designs around your product, and lets you fine-tune and export them, all in the browser.

**Live:** [copycraft-app.vercel.app](https://copycraft-app.vercel.app)

![Six designs made by CopyCraft from the same product](docs/gallery.jpg)

CopyCraft copies a reference's *style* (colours, layout, type, mood), never its logo, artwork or wording. Every design is drawn fresh by code.

## Features

### Copy a reference's style
- **Free colour reading:** picks the background, headline and accent colours from any image, checking contrast so text stays readable.
- **Free composition reading:** finds where the product and headline sit, how large they are, slanted shapes, empty space, and whether the type sits behind the product. Runs in the browser, no AI.
- **Claude reading (optional):** Claude Opus reads the whole style (layout, fonts, mood, effects, composition) with your own API key. Its layout pick is only trusted when it agrees with the composition it described.

### Three designs to choose from
![The Choose step with three design options](docs/choose.jpg)

- **Like your reference**, **Product spotlight** and **Something different**, always from different layout families, never one template recoloured.
- Each has a preview and a one-line reason. **Auto** picks for you; **See all layouts** shows every option.
- Adding your product applies the recommended design automatically, as a single undo step.

### Background studio
![The Background studio with AI smart select](docs/studio.jpg)

| Tool | What it does |
|---|---|
| **Remove background (AI)** | One-click cut-out, run on your device |
| **Select** | Click a part and the AI selects exactly it (Segment Anything) |
| **Keep / Erase** | Brushes with size and softness |
| **Clone** | Copy texture from one spot to another (Alt+click the source) |
| **Fill** | Paint over a gap and the real product comes back, or a blemish gets patched |
| **Shape** | Click corners for perfectly straight edges |

Plus zoom, a red overlay of removed areas, a preview on any backdrop, its own undo, and keyboard shortcuts. Brushes always paint from the original photo, so nothing erased is lost.

### Design editor
![The design editor](docs/editor.jpg)

- **13 layouts** (Type behind, Split panel, Stage, Diagonal band, Centre spotlight, Swoosh, Sale banner, YouTube thumbnail, Quote card and more) in **4 sizes**: 4:5, 1:1, 9:16 and 16:9.
- **Colour themes** and **decorations for any product**: fruit for food and drinks, or code-drawn shapes (sparkles, rings, flowers, leaves…) in the poster's colours, chosen by product type.
- **14 fonts** plus your own font uploads; headline outline, shadow, glow and gradient.
- **Product recolour:** colorize, hue, saturation, brightness and contrast, keeping the shading.
- **Advanced editing:** drag, resize and rotate every part; layers with opacity and 14 blend modes; a clickable History; colour swatches.

### Save, share, export
- **Autosave:** your work survives a page refresh.
- **Brand kit** (logo and colours), **saved designs**, and shareable **design files**.
- **Export** PNG, JPG or PDF in several sizes at once, at 1080 or 2160 px wide.

## Privacy
Everything runs in your browser; there is no CopyCraft server. Photos and designs stay on your device. Only *Extract style* sends a smaller copy of the reference image to Anthropic, using your own API key, which is kept in your browser and never stored in this code. The AI models download once from Hugging Face and are then cached.

## Tech
- **React 19**, **TypeScript**, **Vite**, **Zustand**
- **Konva** (canvas editing) and a custom canvas drawing engine (layouts, decorations, text effects)
- **Transformers.js** in Web Workers, WebGPU with a CPU fallback:
  - [BRIA RMBG-1.4](https://huggingface.co/briaai/RMBG-1.4) for background removal
  - [SlimSAM](https://huggingface.co/Xenova/slimsam-77-uniform) for smart select
- **Claude API** (`@anthropic-ai/sdk`) with structured outputs for style reading
- **Color Thief**, **idb-keyval** (browser storage), **jsPDF**
- Deployed on **Vercel** with a strict Content-Security-Policy

## Run it locally
Requires Node.js 20 or newer.

```bash
cd app
npm install
npm run dev
```

Open http://localhost:5173. `npm run build` makes a production build in `app/dist`.

No environment variables or API keys are needed. To try *Extract style*, paste your own Anthropic API key into the app; it stays in your browser.

## Project layout
```
app/src/
  components/   UI: steps, Choose a design, Background studio, panels
  engine/       drawing engine, layouts, reference analysis, recommender, AI workers, autosave
docs/           README screenshots
tasks/          plan, progress notes and lessons
```

## Licences and use
- **BRIA RMBG-1.4** is licensed for **non-commercial use only**. CopyCraft is a personal and portfolio project; swap the model before any commercial use.
- **SlimSAM** is Apache-2.0.
- Use only product photos you own or have permission to use. Reference designs are read for style only.

Built by [CeddDasma-14](https://github.com/CeddDasma-14).
