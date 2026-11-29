import { ctx, makeCanvas } from './draw/util'

const MAX_BYTES = 20 * 1024 * 1024
const MAX_PIXELS = 40_000_000
/** Longest side kept for product photos: enough for the product's full height at the 2x drawing resolution. */
export const PRODUCT_MAX = 2400

/** Checks the real file type from its first bytes (not the extension), then decodes it. */
export async function readImageFile(file: File): Promise<HTMLImageElement> {
  if (file.size > MAX_BYTES) throw new Error('That image is over 20 MB. Try a smaller one.')
  const b = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  const ascii = (from: number, to: number) => String.fromCharCode(...b.slice(from, to))
  const ok = (b[0] === 0x89 && ascii(1, 4) === 'PNG') || (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) ||
    (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') || ascii(0, 4) === 'GIF8'
  if (!ok) throw new Error('Only PNG, JPG, WebP or GIF images work here.')
  const url = URL.createObjectURL(file)
  try {
    const im = new Image()
    im.src = url
    await im.decode()
    if (im.naturalWidth * im.naturalHeight > MAX_PIXELS) throw new Error('That image is too large (over 40 megapixels).')
    return im
  } catch (e) {
    throw e instanceof Error && e.message.startsWith('That') ? e : new Error('Could not open that image. It may be damaged.')
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Downscales the photo, optionally removes a white background (flood fill from the edges), and trims empty space. */
export function processProduct(raw: HTMLImageElement, rmbg: boolean, tol: number, trimmed = true): HTMLCanvasElement {
  const s = Math.min(1, PRODUCT_MAX / Math.max(raw.naturalWidth, raw.naturalHeight))
  const c = makeCanvas(raw.naturalWidth * s, raw.naturalHeight * s), x = ctx(c)
  x.drawImage(raw, 0, 0, c.width, c.height)
  if (rmbg) {
    const W = c.width, H = c.height, d = x.getImageData(0, 0, W, H), a = d.data
    const seen = new Uint8Array(W * H), st: number[] = []
    for (let i = 0; i < W; i++) st.push(i, (H - 1) * W + i)
    for (let j = 0; j < H; j++) st.push(j * W, j * W + W - 1)
    // The background is measured from the photo's edges (its colour and how much it varies) rather than assumed
    // to be white: a clean white backdrop gets a tight limit, so near-white parts of the product (a bottle cap)
    // survive, and a light grey backdrop works too. The slider scales that limit; 30 = as measured.
    const opaque = st.filter(i => a[i * 4 + 3] >= 16), med = (k: number) => {
      const v = opaque.map(i => a[i * 4 + k]).sort((p, q) => p - q)
      return v.length ? v[v.length >> 1] : 255
    }
    const ref = [med(0), med(1), med(2)]
    // Already-transparent pixels (e.g. after AI removal) count as background.
    const dist = (i: number) => a[i * 4 + 3] < 16 ? 0 : Math.hypot(a[i * 4] - ref[0], a[i * 4 + 1] - ref[1], a[i * 4 + 2] - ref[2])
    const spread = opaque.map(dist).sort((p, q) => p - q)[Math.floor(opaque.length * .95)] ?? 0
    const t = Math.min(120, (Math.max(6, spread) + 8) * tol / 30), lim = t + 22
    // The fill must not leak into white parts of the product (a bottle cap, a sneaker). Its walls are the
    // product's coloured pixels plus sharp edges, thickened by SEAL pixels so small gaps in an outline are closed.
    const lum = new Float32Array(W * H)
    for (let i = 0; i < W * H; i++) lum[i] = a[i * 4 + 3] < 16 ? 255 : .299 * a[i * 4] + .587 * a[i * 4 + 1] + .114 * a[i * 4 + 2]
    const EDGE = 26, SEAL = 3
    const wall = new Uint8Array(W * H)
    for (let i = 0; i < W * H; i++) {
      const px = i % W, dd = dist(i)
      const gx = px > 0 && px < W - 1 ? Math.abs(lum[i + 1] - lum[i - 1]) : 0
      const gy = i >= W && i < W * (H - 1) ? Math.abs(lum[i + W] - lum[i - W]) : 0
      wall[i] = dd >= lim || (dd > 0 && Math.max(gx, gy) > EDGE) ? 1 : 0
    }
    // Thicken the walls (square dilation, done as a horizontal then a vertical pass).
    const tmp = new Uint8Array(W * H), sealed = new Uint8Array(W * H)
    for (let y = 0; y < H; y++) for (let px = 0; px < W; px++) {
      let v = 0
      for (let k = Math.max(0, px - SEAL); k <= Math.min(W - 1, px + SEAL) && !v; k++) v = wall[y * W + k]
      tmp[y * W + px] = v
    }
    for (let y = 0; y < H; y++) for (let px = 0; px < W; px++) {
      let v = 0
      for (let k = Math.max(0, y - SEAL); k <= Math.min(H - 1, y + SEAL) && !v; k++) v = tmp[k * W + px]
      sealed[y * W + px] = v
    }
    const bg = new Uint8Array(W * H)
    const flood = (q: number[], blocked: Uint8Array, steps: Int32Array | null) => {
      const visit = (i: number, j: number) => {
        if (seen[j] || blocked[j]) return
        if (steps) { if (steps[i] >= SEAL) return; steps[j] = steps[i] + 1 }
        seen[j] = 1; bg[j] = 1; q.push(j)
      }
      while (q.length) {
        const i = q.pop()!, px = i % W
        if (px > 0) visit(i, i - 1)
        if (px < W - 1) visit(i, i + 1)
        if (i >= W) visit(i, i - W)
        if (i < W * (H - 1)) visit(i, i + W)
      }
    }
    // 1) Fill the background from the border, kept out of the sealed walls.
    const seeds = st.filter(i => !sealed[i])
    for (const i of seeds) { seen[i] = 1; bg[i] = 1 }
    flood(seeds, sealed, null)
    // 2) Reach back up to SEAL pixels into the thickened band, so the background right up to the outline goes too.
    const steps = new Int32Array(W * H)
    // Only background pixels next to the sealed band can reach into it.
    const edgeSeeds: number[] = []
    for (let i = 0; i < W * H; i++) if (bg[i] && ((i % W > 0 && sealed[i - 1]) || (i % W < W - 1 && sealed[i + 1]) || (i >= W && sealed[i - W]) || (i < W * (H - 1) && sealed[i + W]))) edgeSeeds.push(i)
    flood(edgeSeeds, wall, steps)
    for (let i = 0; i < W * H; i++) {
      if (!bg[i]) continue
      const dd = dist(i)
      // Background-coloured pixels go fully; darker ones (soft shadows) are walls and stay.
      if (dd < lim) a[i * 4 + 3] = 0
    }
    // Defringe: the product's outermost pixels are part background colour (anti-aliasing), which shows as a pale
    // halo on a new background. Fade each by how close it still is to the background colour.
    // Two pixels deep: the blend between product and background is usually about that wide.
    for (let pass = 0, limit = 16; pass < 2; pass++, limit = 200) {
      const alpha = new Uint8Array(W * H)
      for (let i = 0; i < W * H; i++) alpha[i] = a[i * 4 + 3]
      const thin = (j: number) => alpha[j] < limit
      for (let i = 0; i < W * H; i++) {
        if (bg[i] || alpha[i] < 16) continue
        const px = i % W
        if (!((px > 0 && thin(i - 1)) || (px < W - 1 && thin(i + 1)) || (i >= W && thin(i - W)) || (i < W * (H - 1) && thin(i + W)))) continue
        a[i * 4 + 3] = Math.round(alpha[i] * Math.min(1, Math.max(.1, (dist(i) - t) / 140)))
      }
    }
    x.putImageData(d, 0, 0)
  }
  return trimmed ? trim(c) : c
}

function trim(c: HTMLCanvasElement): HTMLCanvasElement {
  const W = c.width, H = c.height, a = ctx(c).getImageData(0, 0, W, H).data
  let x0 = W, y0 = H, x1 = -1, y1 = -1
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (a[(y * W + x) * 4 + 3] > 12) {
    if (x < x0) x0 = x
    if (x > x1) x1 = x
    if (y < y0) y0 = y
    if (y > y1) y1 = y
  }
  if (x1 < 0) return c
  const o = makeCanvas(x1 - x0 + 1, y1 - y0 + 1)
  ctx(o).drawImage(c, -x0, -y0)
  return o
}
