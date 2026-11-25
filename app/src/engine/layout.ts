import type { FruitKey, Ratio, Style } from './presets'
import { productCanvas } from './draw/can'
import { blurCanvas, fruitCanvas, type FruitMode } from './draw/fruit'
import { mintCanvas } from './draw/mint'
import { circ, ctx, fitText, fnt, makeCanvas, mix } from './draw/util'

export interface Shadow { color: string; blur: number; x: number; y: number }

/**
 * One poster part. Konva places the image so its (offsetX, offsetY) point sits at (x, y), rotated by `rotation` degrees.
 * `width`/`height` set its size on the poster when the image holds extra pixels (e.g. a logo kept at full resolution).
 */
export interface PosterElement {
  id: string
  name: string
  image: HTMLCanvasElement
  width?: number
  height?: number
  x: number
  y: number
  offsetX: number
  offsetY: number
  rotation: number
  shadow?: Shadow
}

export interface Poster { W: number; H: number; elements: PosterElement[]; errors: string[] }

/** Width of the downloaded poster in pixels. */
export const OUTPUT_W = 1080
/**
 * The poster is drawn at twice the output size, so parts stay sharp when enlarged with the handles
 * or viewed on high-density screens; exports are scaled down to OUTPUT_W.
 */
export const RES = 2

export const dims = (ratio: Ratio): [number, number] => {
  const [a, b] = ratio.split(':').map(Number), W = OUTPUT_W * RES
  return [W, Math.round(W * b / a)]
}

// Drawn parts are reused while nothing they depend on changes: tilting the can only rotates it,
// and an unchanged part keeps its click map. Oldest parts are dropped past a memory budget.
const drawCache = new Map<string, HTMLCanvasElement>()
const CACHE_BYTES = 160e6
let cacheBytes = 0
const bytes = (cv: HTMLCanvasElement) => cv.width * cv.height * 4

function cached(key: string, draw: () => HTMLCanvasElement): HTMLCanvasElement {
  const hit = drawCache.get(key)
  if (hit) { drawCache.delete(key); drawCache.set(key, hit); return hit }
  const cv = draw()
  drawCache.set(key, cv); cacheBytes += bytes(cv)
  for (const [k, old] of drawCache) {
    if (cacheBytes <= CACHE_BYTES || old === cv) break
    drawCache.delete(k); cacheBytes -= bytes(old)
  }
  return cv
}

/** Forget all drawn parts, e.g. once web fonts finish loading and text must be redrawn. */
export function clearDrawCache() { drawCache.clear(); cacheBytes = 0 }

const imageIds = new WeakMap<object, number>()
let nextImageId = 1
const idOf = (o: object | null) => {
  if (!o) return 0
  let i = imageIds.get(o)
  if (!i) imageIds.set(o, i = nextImageId++)
  return i
}

const deg = (rad: number) => rad * 180 / Math.PI
const centered = (id: string, name: string, image: HTMLCanvasElement, x: number, y: number, rotation = 0, shadow?: Shadow): PosterElement =>
  ({ id, name, image, x, y, offsetX: image.width / 2, offsetY: image.height / 2, rotation, shadow })

/** Builds every layer of the fresh-soda template, back to front (plan §8 layer order). */
export function buildPoster(S: Style, product: HTMLCanvasElement | null, logo: HTMLImageElement | null = null): Poster {
  const [W, H] = dims(S.ratio), u = W / 1080
  const elements: PosterElement[] = [], errors: string[] = []
  const add = (name: string, make: () => PosterElement | null) => {
    try {
      const el = make()
      if (el) elements.push(el)
    } catch (e) {
      errors.push(`${name} could not be drawn: ${e instanceof Error ? e.message : String(e)}`)
    }
  }

  add('Background', () => {
    const cv = cached(`bg|${W}|${H}|${S.bg}`, () => {
      const cv = makeCanvas(W, H), c = ctx(cv)
      const g = c.createRadialGradient(W * .45, H * .4, 0, W * .5, H * .5, Math.hypot(W, H) * .6)
      g.addColorStop(0, mix(S.bg, '#ffffff', .55)); g.addColorStop(1, S.bg)
      c.fillStyle = g; c.fillRect(0, 0, W, H)
      return cv
    })
    return { id: 'background', name: 'Background', image: cv, x: 0, y: 0, offsetX: 0, offsetY: 0, rotation: 0 }
  })

  const lh = Math.min(H * .37, W * .62), gap = H * .03, top = H * .48 - (lh * 2 + gap) / 2
  const headline = (id: string, name: string, text: string, y: number) => add(name, () => {
    if (!String(text || '').trim()) return null
    const bw = W * .78, pad = 8
    const cv = cached(`head|${bw}|${lh}|${text}|${S.head}|${S.font}`, () => {
      const cv = makeCanvas(bw + pad * 2, lh + pad * 2)
      fitText(ctx(cv), text, pad, pad, bw, lh, S.head, S.font)
      return cv
    })
    return { id, name, image: cv, x: W * .11 - pad, y: y - pad, offsetX: 0, offsetY: 0, rotation: 0 }
  })
  headline('headline-1', 'Headline line 1', S.h1, top)
  headline('headline-2', 'Headline line 2', S.h2, top + lh + gap)

  const pH = Math.min(H * .62, W * 1.2) * S.scale / 100, cx = W * .5, cy = H * .5
  const mint = (id: string, name: string, x: number, y: number, L: number, rot: number) => add(name, () =>
    centered(id, name, cached(`mint|${L}`, () => mintCanvas(L)), x, y, deg(rot), { color: 'rgba(0,0,0,.25)', blur: L * .12, x: 0, y: L * .06 }))
  if (S.mint) {
    mint('mint-1', 'Mint (top)', cx + pH * .22, cy - pH * .36, 150 * u, -.5)
    mint('mint-2', 'Mint (bottom)', cx - pH * .2, cy + pH * .33, 135 * u, 2.7)
  }

  // The sample can also depends on the brand, flavor label, can colours and font; a photo does not.
  const canKey = product ? '' : [S.canTop, S.canBot, S.brand, S.flavorName, S.font].join('|')
  add('Product', () => centered('product', 'Product',
    cached(`prod|${idOf(product)}|${pH}|${W}|${S.droplets}|${canKey}`, () => productCanvas(S, product, pH, W)), cx, cy, S.tilt,
    { color: 'rgba(0,0,0,.32)', blur: 45 * u, x: 18 * u, y: 30 * u }))

  const piece = (id: string, name: string, k: FruitKey, mode: FruitMode, x: number, y: number, r: number, rot: number, blur: boolean) => add(name, () => {
    const sp = cached(`fruit|${k}|${mode}|${r}|${blur}`, () => (blur ? blurCanvas(fruitCanvas(k, mode, r), r * .06) : fruitCanvas(k, mode, r)))
    return blur
      ? centered(id, name, sp, x, y, deg(rot))
      : centered(id, name, sp, x, y, deg(rot), { color: 'rgba(0,0,0,.28)', blur: r * .25, x: r * .06, y: r * .12 })
  })
  if (S.showSlices && S.slice !== 'none') {
    piece('slice-1', 'Slice (left)', S.slice, 'cut', W * .16, H * .52, 118 * u, .5, false)
    piece('slice-2', 'Slice (right)', S.slice, 'cut', W * .86, H * .37, 112 * u, -.5, false)
  }

  if (S.showBadge && (S.price || S.cur)) add('Price badge', () => {
    const r = 92 * u, pad = 40 * u, p = r + pad
    const cv = cached(`badge|${u}|${S.badge}|${S.badgeText}|${S.cur}|${S.price}|${S.font}`, () => {
      const cv = makeCanvas(2 * p, 2 * p), c = ctx(cv)
      c.save(); c.shadowColor = 'rgba(0,0,0,.25)'; c.shadowBlur = 20 * u; c.shadowOffsetY = 8 * u; c.fillStyle = S.badge; circ(c, p, p, r); c.restore()
      c.fillStyle = S.badgeText; c.textAlign = 'center'; c.font = `700 ${28 * u}px Inter, sans-serif`; c.fillText(S.cur, p, p - r * .32)
      fitText(c, S.price, p - r * .72, p - r * .2, r * 1.44, r * .52, S.badgeText, S.font, true)
      return cv
    })
    return centered('badge', 'Price badge', cv, W * .85, H * .7)
  })

  const measure = ctx(makeCanvas(1, 1))
  const text = (id: string, name: string, t: string, font: string, fill: string, align: 'right' | 'center', X: number, Y: number) => add(name, () => {
    if (!t) return null
    measure.font = font
    const m = measure.measureText(t)
    const L = m.actualBoundingBoxLeft, asc = m.actualBoundingBoxAscent, pad = 4
    const cv = cached(`text|${t}|${font}|${fill}`, () => {
      const cv = makeCanvas(L + m.actualBoundingBoxRight + pad * 2, asc + m.actualBoundingBoxDescent + pad * 2), c = ctx(cv)
      c.font = font; c.fillStyle = fill; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(t, pad + L, pad + asc)
      return cv
    })
    const originX = align === 'right' ? X - m.width : X - m.width / 2
    return { id, name, image: cv, x: originX, y: Y, offsetX: pad + L, offsetY: pad + asc, rotation: 0 }
  })
  if (S.markLogo && logo) add('Corner mark', () => {
    // Logo sits where the text mark would: right-aligned, resting on the tagline's baseline.
    // Its pixels are kept at up to 4x its poster size (never above the original), so it stays sharp when enlarged.
    const w = Math.min(logo.naturalWidth * 70 * u / logo.naturalHeight, 240 * u), h = w * logo.naturalHeight / logo.naturalWidth
    const k = Math.max(1, Math.min(4, logo.naturalWidth / w))
    const cv = cached(`logo|${idOf(logo)}|${w}`, () => {
      const cv = makeCanvas(w * k, h * k), c = ctx(cv)
      c.imageSmoothingQuality = 'high'
      c.drawImage(logo, 0, 0, cv.width, cv.height)
      return cv
    })
    return { id: 'mark', name: 'Corner mark', image: cv, width: w, height: h, x: W * .95 - w, y: H * .965 - h, offsetX: 0, offsetY: 0, rotation: 0 }
  })
  else text('mark', 'Corner mark', S.mark, fnt(S.font, 46 * u), S.head, 'right', W * .95, H * .965)
  text('tagline', 'Tagline', S.tagline, `600 ${26 * u}px Inter, sans-serif`, mix(S.head, '#000000', .35), 'center', W * .5, H * .965)

  if (S.showCorners && S.corner !== 'none') {
    piece('corner-1', 'Corner fruit (top)', S.corner, 'round', W * .93, H * .02, 230 * u, .3, S.blurCorners)
    piece('corner-2', 'Corner fruit (bottom)', S.corner, 'round', W * .05, H * .95, 250 * u, -.2, S.blurCorners)
  }

  return { W, H, elements, errors }
}

/** Every layer id the template can produce, in default back-to-front order. */
export const LAYER_IDS = ['background', 'headline-1', 'headline-2', 'mint-1', 'mint-2', 'product', 'slice-1', 'slice-2', 'badge', 'mark', 'tagline', 'corner-1', 'corner-2']

/** The user's move/resize/rotate on top of a layer's template position. Offsets are fractions of the poster size, so they survive a size change. */
export interface Transform { dx: number; dy: number; rotation: number; scaleX: number; scaleY: number }

/** Everything the user changed about the layers (not the style). */
export interface Arrangement {
  transforms: Record<string, Transform>
  order: string[]
  hidden: Record<string, boolean>
  locked: Record<string, boolean>
}

export const defaultArrangement = (): Arrangement => ({ transforms: {}, order: [...LAYER_IDS], hidden: {}, locked: { background: true } })

export interface PlacedElement extends PosterElement { scaleX: number; scaleY: number; hidden: boolean; locked: boolean }

/** Applies the user's arrangement to the template layers: final position, stacking order, hidden and locked flags. */
export function arrange(p: Poster, a: Arrangement): PlacedElement[] {
  const rank = (id: string) => { const i = a.order.indexOf(id); return i < 0 ? LAYER_IDS.indexOf(id) : i }
  return p.elements
    .map(el => {
      const t = a.transforms[el.id]
      return {
        ...el,
        x: el.x + (t?.dx ?? 0) * p.W,
        y: el.y + (t?.dy ?? 0) * p.H,
        rotation: el.rotation + (t?.rotation ?? 0),
        scaleX: t?.scaleX ?? 1,
        scaleY: t?.scaleY ?? 1,
        hidden: !!a.hidden[el.id],
        locked: !!a.locked[el.id],
      }
    })
    .sort((x, y) => rank(x.id) - rank(y.id))
}
