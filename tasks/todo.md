# Todo: Poster Style Copier

> Plan first, check in, then build. Mark items as they finish. Add a review note at the end of each stage.

## Phase 2: Planning
- [x] Approve v1 scope: product poster on the new engine + background removal; other AI editing tools wait for v2
- [x] Build setup: Vite + React + TypeScript + Konva/react-konva + Zustand (in `app/`)
- [ ] Freeze the recipe JSON schema (plan §8) as the template contract (before S5)

## Phase 3: Building (each stage viewable)
- [x] S1: Port the prototype's drawing onto Konva layers (same look)
- [ ] S2: Drag/resize/rotate, edit text in place, layers panel
- [ ] S3: Undo/redo history
- [ ] S4: Brand kit + template library (IndexedDB)
- [ ] S5: Color Thief palette + optional "Extract style" (user's own key)
- [ ] S6: Background removal (RMBG-1.4, lazy-loaded)
- [ ] S7: Export PNG/JPG/PDF at 4:5, 1:1, 9:16
- [ ] S8: Deploy to Vercel

## Review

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
