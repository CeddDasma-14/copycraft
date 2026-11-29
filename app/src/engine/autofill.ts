// Automatic clone ("content-aware fill"): fills a painted selection with the patch that best matches the pixels
// around it, both colour and cut-out edge, then evens out the tone so the patch blends in. The patch brings its
// own edge with it, so a bite out of a rim is repaired with rim (product plus the right bit of background).

export interface FillResult { ok: boolean; reason?: string; offset?: { x: number; y: number } }

const KEPT = 200

/** Share of the selection that is currently removed (background). */
export function removedShare(mask: Uint8Array, hole: Uint8Array): number {
  let sel = 0, gone = 0
  for (let i = 0; i < hole.length; i++) if (hole[i] > 40) { sel++; if (mask[i] < KEPT) gone++ }
  return sel ? gone / sel : 0
}

/**
 * Repairs a gap left by background removal. The photo still holds the real pixels there; only the cut-out hid
 * them. Grows the product outward from its kept pixels into the selection and stops at visible outlines, so the
 * missing part comes back without the backdrop beyond its edge.
 */
export function repairGap(rgba: Uint8ClampedArray, mask: Uint8Array, hole: Uint8Array, w: number, h: number): FillResult {
  const n = w * h, inHole = (i: number) => hole[i] > 40
  const lum = (i: number) => .299 * rgba[i * 4] + .587 * rgba[i * 4 + 1] + .114 * rgba[i * 4 + 2]
  const EDGE = 30
  const edge = (i: number) => {
    const x = i % w
    const gx = x > 0 && x < w - 1 ? Math.abs(lum(i + 1) - lum(i - 1)) : 0
    const gy = i >= w && i < n - w ? Math.abs(lum(i + w) - lum(i - w)) : 0
    return Math.max(gx, gy) > EDGE
  }
  const grown = new Uint8Array(n), stack: number[] = []
  // Seeds: kept product pixels touching the selection.
  for (let i = 0; i < n; i++) {
    if (!inHole(i) || mask[i] >= KEPT) continue
    const x = i % w
    for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && mask[j] >= KEPT) { stack.push(j); break }
  }
  if (!stack.length) return { ok: false, reason: 'This gap does not touch the product. Paint so the selection overlaps the product\'s edge.' }
  let count = 0
  while (stack.length) {
    const i = stack.pop()!, x = i % w
    for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
      if (j < 0 || j >= n || grown[j] || !inHole(j) || mask[j] >= KEPT) continue
      grown[j] = 1; count++
      // Outline pixels are restored but not crossed, so the growth stops at the product's edge.
      if (!edge(j)) stack.push(j)
    }
  }
  for (let i = 0; i < n; i++) if (grown[i]) mask[i] = Math.max(mask[i], hole[i])
  return count ? { ok: true } : { ok: false, reason: 'Nothing to restore here.' }
}

/**
 * Fills `hole` (selection strength 0–255 per pixel) in place: `rgba` gets the copied colours and `mask` (cut-out
 * alpha, 0–255 per pixel) the copied cut-out.
 */
export function autoFill(rgba: Uint8ClampedArray, mask: Uint8Array, hole: Uint8Array, w: number, h: number): FillResult {
  let x0 = w, y0 = h, x1 = -1, y1 = -1, holeN = 0
  for (let i = 0; i < w * h; i++) if (hole[i] > 40) { const x = i % w, y = (i - x) / w; holeN++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
  if (!holeN) return { ok: false, reason: 'Paint over the area to fill first.' }
  const inHole = (i: number) => hole[i] > 40

  // The ring: pixels just outside the selection, product or background. They decide which patch fits.
  const RING = 5, ring: number[] = []
  for (let y = Math.max(0, y0 - RING); y <= Math.min(h - 1, y1 + RING); y++) for (let x = Math.max(0, x0 - RING); x <= Math.min(w - 1, x1 + RING); x++) {
    const i = y * w + x
    if (inHole(i)) continue
    let near = false
    for (let dy = -RING; dy <= RING && !near; dy += 1) for (let dx = -RING; dx <= RING && !near; dx += 1) {
      const xx = x + dx, yy = y + dy
      if (xx >= 0 && yy >= 0 && xx < w && yy < h && inHole(yy * w + xx)) near = true
    }
    if (near) ring.push(i)
  }
  if (ring.filter(i => mask[i] >= KEPT).length < 8) return { ok: false, reason: 'There is not enough of the product around this spot to copy from. Paint so the selection touches the product, or use Clone.' }

  // Samples keep the search fast on big selections.
  const holePts: number[] = []
  for (let i = 0; i < w * h; i++) if (inHole(i)) holePts.push(i)
  const sample = (a: number[], n: number) => a.length <= n ? a : Array.from({ length: n }, (_, k) => a[Math.floor(k * a.length / n)])
  const ringS = sample(ring, 400), holeS = sample(holePts, 300)

  const bw = x1 - x0 + 1, bh = y1 - y0 + 1, reach = Math.max(80, Math.max(bw, bh) * 2.5)
  const valid = (dx: number, dy: number) => {
    if (x0 + dx < 0 || y0 + dy < 0 || x1 + dx >= w || y1 + dy >= h) return false
    if (Math.abs(dx) < bw && Math.abs(dy) < bh) return false // the source must not overlap the hole
    let kept = 0
    for (const i of holeS) { const j = i + dy * w + dx; if (inHole(j)) return false; if (mask[j] >= KEPT) kept++ }
    return kept >= holeS.length * .3 // mostly product, never a patch of empty background
  }
  const cost = (dx: number, dy: number) => {
    let s = 0, n = 0
    for (const i of ringS) {
      const j = i + dy * w + dx
      if (j < 0 || j >= w * h) continue
      // Colour where both sides are product, plus the edge (cut-out) agreeing; a full edge mismatch counts about
      // as much as a clearly different colour, so neither one decides alone.
      const p = i * 4, q = j * 4, both = mask[i] >= KEPT && mask[j] >= KEPT, e = (mask[i] - mask[j]) * .25
      s += (both ? (rgba[p] - rgba[q]) ** 2 + (rgba[p + 1] - rgba[q + 1]) ** 2 + (rgba[p + 2] - rgba[q + 2]) ** 2 : 0) + 3 * e * e; n++
    }
    // Nearby texture is usually the right texture (the rest of the cap, not the far side of the bottle).
    return n < ringS.length * .9 ? Infinity : s / n + (dx * dx + dy * dy) * .05
  }
  // Coarse grid, then a fine search around the best spot.
  const stride = Math.max(2, Math.round(Math.sqrt(holeN) / 10))
  let best = { dx: 0, dy: 0, c: Infinity }
  for (let dy = -reach; dy <= reach; dy += stride) for (let dx = -reach; dx <= reach; dx += stride) {
    if (!valid(dx, dy)) continue
    const c = cost(dx, dy); if (c < best.c) best = { dx, dy, c }
  }
  if (best.c === Infinity) return { ok: false, reason: 'No matching part of the product was found nearby. Try a smaller selection, or use Clone.' }
  const coarse = best
  for (let dy = coarse.dy - stride; dy <= coarse.dy + stride; dy++) for (let dx = coarse.dx - stride; dx <= coarse.dx + stride; dx++) {
    if (!valid(dx, dy)) continue
    const c = cost(dx, dy); if (c < best.c) best = { dx, dy, c }
  }

  // Healing: shift the patch's average tone to the ring's, so lighting differences don't show. Both averages use
  // the same ring pixels (those that are product on both sides), or the shift would mix in unrelated colours.
  const off = best.dy * w + best.dx, here = [0, 0, 0], there = [0, 0, 0]
  let pairs = 0
  for (const i of ring) {
    const j = i + off
    if (mask[i] < KEPT || mask[j] < KEPT) continue
    for (let k = 0; k < 3; k++) { here[k] += rgba[i * 4 + k]; there[k] += rgba[j * 4 + k] }
    pairs++
  }
  const shift = here.map((v, k) => pairs ? Math.max(-40, Math.min(40, (v - there[k]) / pairs)) : 0)

  for (const i of holePts) {
    const j = i + off, t = hole[i] / 255, p = i * 4, q = j * 4
    for (let k = 0; k < 3; k++) rgba[p + k] = rgba[p + k] * (1 - t) + (rgba[q + k] + shift[k]) * t
    mask[i] = Math.round(mask[i] * (1 - t) + mask[j] * t)
  }
  return { ok: true, offset: { x: best.dx, y: best.dy } }
}
