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
export function processProduct(raw: HTMLImageElement, rmbg: boolean, tol: number): HTMLCanvasElement {
  const s = Math.min(1, PRODUCT_MAX / Math.max(raw.naturalWidth, raw.naturalHeight))
  const c = makeCanvas(raw.naturalWidth * s, raw.naturalHeight * s), x = ctx(c)
  x.drawImage(raw, 0, 0, c.width, c.height)
  if (rmbg) {
    const W = c.width, H = c.height, d = x.getImageData(0, 0, W, H), a = d.data, t = tol * 2.2, lim = t * 1.6
    const seen = new Uint8Array(W * H), st: number[] = []
    const dist = (i: number) => {
      const r = a[i * 4], g = a[i * 4 + 1], b = a[i * 4 + 2], mn = Math.min(r, g, b), mx = Math.max(r, g, b)
      return 255 - mn + (mx - mn) * 1.5
    }
    for (let i = 0; i < W; i++) st.push(i, (H - 1) * W + i)
    for (let j = 0; j < H; j++) st.push(j * W, j * W + W - 1)
    while (st.length) {
      const i = st.pop()!
      if (seen[i]) continue
      seen[i] = 1
      const dd = dist(i)
      if (dd >= lim) continue
      a[i * 4 + 3] = dd < t ? 0 : Math.min(a[i * 4 + 3], Math.round(255 * (dd - t) / (lim - t)))
      const px = i % W
      if (px > 0) st.push(i - 1)
      if (px < W - 1) st.push(i + 1)
      if (i >= W) st.push(i - W)
      if (i < W * (H - 1)) st.push(i + W)
    }
    x.putImageData(d, 0, 0)
  }
  return trim(c)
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
