// Reads the composition of a reference design from its pixels, in the browser and without AI: where the
// product and the headline sit, how slanted and busy it is, and what the background does. The result feeds the
// layout recommender (recommend.ts); Claude's Extract style can supply the same fields more accurately.
import { ctx, makeCanvas } from './draw/util'

export interface Spot { x: number; y: number; w: number; h: number }

export interface RefAnalysis {
  /** Main background colour and how it is painted. */
  bg: string
  bgStyle: 'solid' | 'linear' | 'radial'
  /** The photo-like subject (centre and size as fractions of the design), or null when there is none. */
  product: Spot | null
  /** The biggest block of text, or null. */
  headline: Spot | null
  /** 0–1: how much of the design is built on slanted edges. */
  diagonal: number
  /** 0–1: share of calm, empty background. */
  space: number
  /** 0–1: how busy the design is. */
  density: number
  /** Typography covers more of the design than the product. */
  textLed: boolean
  /** Width / height of the reference. */
  aspect: number
}

type Kind = 'empty' | 'flat' | 'text' | 'photo'

const SIDE = 160, CELL = 8

/** A cell grid of the reference, classified by colour variety and edge strength (exported for testing). */
export function classify(img: CanvasImageSource & { width: number; height: number }) {
  const s = SIDE / Math.max(img.width, img.height)
  const w = Math.max(CELL * 4, Math.round(img.width * s)), h = Math.max(CELL * 4, Math.round(img.height * s))
  const cv = makeCanvas(w, h), c = ctx(cv)
  c.drawImage(img, 0, 0, w, h)
  const d = c.getImageData(0, 0, w, h).data
  const at = (x: number, y: number) => (y * w + x) * 4
  const lum = new Float32Array(w * h)
  for (let i = 0; i < w * h; i++) lum[i] = .299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2]

  // Background: the most common coarse colour around the border.
  const votes = new Map<number, number[]>()
  const vote = (x: number, y: number) => {
    const i = at(x, y), k = (d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | d[i + 2] >> 4
    const v = votes.get(k) ?? [0, 0, 0, 0]; v[0]++; v[1] += d[i]; v[2] += d[i + 1]; v[3] += d[i + 2]; votes.set(k, v)
  }
  for (let x = 0; x < w; x++) { vote(x, 0); vote(x, 1); vote(x, h - 1); vote(x, h - 2) }
  for (let y = 0; y < h; y++) { vote(0, y); vote(1, y); vote(w - 1, y); vote(w - 2, y) }
  const top = [...votes.values()].sort((a, b) => b[0] - a[0])[0]
  const bgRGB = [top[1] / top[0], top[2] / top[0], top[3] / top[0]]
  const far = (i: number, t: number) => Math.hypot(d[i] - bgRGB[0], d[i + 1] - bgRGB[1], d[i + 2] - bgRGB[2]) > t

  // Edge strength (Sobel on brightness) and its direction.
  const mag = new Float32Array(w * h), ang = new Float32Array(w * h)
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const L = (dx: number, dy: number) => lum[(y + dy) * w + x + dx]
    const gx = L(1, -1) + 2 * L(1, 0) + L(1, 1) - L(-1, -1) - 2 * L(-1, 0) - L(-1, 1)
    const gy = L(-1, 1) + 2 * L(0, 1) + L(1, 1) - L(-1, -1) - 2 * L(0, -1) - L(1, -1)
    mag[y * w + x] = Math.hypot(gx, gy); ang[y * w + x] = Math.atan2(gy, gx)
  }

  const cols = Math.floor(w / CELL), rows = Math.floor(h / CELL)
  const kinds: Kind[] = []
  for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
    const bins = new Set<number>()
    let fg = 0, edge = 0, strong = 0
    for (let y = r * CELL; y < (r + 1) * CELL; y++) for (let x = q * CELL; x < (q + 1) * CELL; x++) {
      const i = at(x, y)
      bins.add((d[i] >> 5) << 6 | (d[i + 1] >> 5) << 3 | d[i + 2] >> 5)
      if (far(i, 56)) fg++
      const m = mag[y * w + x]; edge += m; if (m > 220) strong++
    }
    const n = CELL * CELL, fgShare = fg / n, edgeMean = edge / n
    // Photos have many colours; text is two-tone with sharp edges; flat shapes have neither.
    kinds.push(bins.size >= 11 && fgShare > .25 ? 'photo'
      : strong >= n * .12 && bins.size <= 10 ? 'text'
      : fgShare < .2 && edgeMean < 40 ? 'empty' : 'flat')
  }

  // Slant: is there one dominant slanted edge direction? Round shapes spread evenly over all angles and
  // text is mostly upright, so compare the strongest slanted direction with the average direction.
  const hist = new Float32Array(18)
  for (let i = 0; i < w * h; i++) if (mag[i] > 160) hist[Math.floor(((ang[i] * 180 / Math.PI) % 180 + 180) % 180 / 10) % 18] += mag[i]
  const mean = hist.reduce((a, b) => a + b) / 18 || 1
  let slant = 0
  for (let k = 0; k < 18; k++) {
    const deg = k * 10 + 5, off = Math.min(deg % 90, 90 - deg % 90) // distance from upright/flat
    if (off < 20) continue
    slant = Math.max(slant, (hist[(k + 17) % 18] + hist[k] + hist[(k + 1) % 18]) / 3 / mean)
  }

  // Background treatment: compare the border with the middle band of empty cells.
  const corner = [lum[0], lum[w - 1], lum[(h - 1) * w], lum[h * w - 1]]
  const cornerMean = corner.reduce((a, b) => a + b) / 4
  const midTop = lum[Math.floor(h * .05) * w + (w >> 1)], midBot = lum[Math.floor(h * .95) * w + (w >> 1)]

  return { cols, rows, kinds, bg: bgRGB, slant, cornerMean, midTop, midBot, centre: lum[(h >> 1) * w + (w >> 1)], aspect: img.width / img.height }
}

/** Bounding spot of the largest 4-connected group of cells of the given kinds. */
function largestGroup(kinds: Kind[], cols: number, rows: number, want: Kind[]): { spot: Spot; cells: number } | null {
  const seen = new Uint8Array(kinds.length)
  let best: { spot: Spot; cells: number } | null = null
  for (let i = 0; i < kinds.length; i++) {
    if (seen[i] || !want.includes(kinds[i])) continue
    const stack = [i]; seen[i] = 1
    let n = 0, x0 = cols, x1 = 0, y0 = rows, y1 = 0
    while (stack.length) {
      const j = stack.pop()!, q = j % cols, r = (j - q) / cols
      n++; x0 = Math.min(x0, q); x1 = Math.max(x1, q); y0 = Math.min(y0, r); y1 = Math.max(y1, r)
      for (const [dq, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const qq = q + dq, rr = r + dr, k = rr * cols + qq
        if (qq >= 0 && qq < cols && rr >= 0 && rr < rows && !seen[k] && want.includes(kinds[k])) { seen[k] = 1; stack.push(k) }
      }
    }
    if (!best || n > best.cells) best = { cells: n, spot: { x: (x0 + x1 + 1) / 2 / cols, y: (y0 + y1 + 1) / 2 / rows, w: (x1 - x0 + 1) / cols, h: (y1 - y0 + 1) / rows } }
  }
  return best
}

const hex = (rgb: number[]) => '#' + rgb.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')

/** Analyse a reference image. Throws only if the image cannot be read. */
export function analyzeReference(img: CanvasImageSource & { width: number; height: number }): RefAnalysis {
  try {
    const g = classify(img), total = g.kinds.length
    const count = (k: Kind) => g.kinds.filter(x => x === k).length
    const photo = largestGroup(g.kinds, g.cols, g.rows, ['photo'])
    const text = largestGroup(g.kinds, g.cols, g.rows, ['text'])
    const product = photo && photo.cells >= total * .04 ? photo.spot : null
    const headline = text && text.cells >= total * .015 ? text.spot : null
    const space = count('empty') / total
    const vertical = Math.abs(g.midTop - g.midBot), radial = Math.abs(g.centre - g.cornerMean)
    return {
      bg: hex(g.bg),
      bgStyle: vertical > 28 ? 'linear' : radial > 28 && space > .2 ? 'radial' : 'solid',
      product, headline,
      diagonal: Math.min(1, Math.max(0, (g.slant - 1.1) / .8)),
      space, density: Math.min(1, (count('text') + count('photo') + count('flat') * .5) / total),
      textLed: !!headline && (!product || headline.w * headline.h > product.w * product.h * .8), aspect: g.aspect,
    }
  } catch (e) {
    throw new Error(`Could not read the layout of that image: ${e instanceof Error ? e.message : String(e)}`)
  }
}
