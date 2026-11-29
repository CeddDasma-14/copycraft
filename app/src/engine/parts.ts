import { bodyFont, type Style } from './presets'
import { productCanvas } from './draw/can'
import { burstPath, podium, sparkle, texture, tornStrip } from './draw/decor'
import { blurCanvas, type FruitMode } from './draw/fruit'
import { decorCanvas, decorPattern } from './draw/shapes'
import { mintCanvas } from './draw/mint'
import { applyTextFx, fxReach, hasFx } from './draw/textfx'
import { circ, ctx, fitText, fnt, makeCanvas, mix, rng, rr, type Ctx } from './draw/util'
import { isFruit, type DecorKey } from './presets'

export interface Shadow { color: string; blur: number; x: number; y: number }

/**
 * One poster part. Konva places the image so its (offsetX, offsetY) point sits at (x, y), rotated by `rotation` degrees.
 * `width`/`height` set its size on the poster when the image holds extra pixels (e.g. a logo kept at full resolution).
 * `field` names the text setting this part shows, so double-clicking it on the poster edits that text.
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
  field?: TextField
}

export type TextField = 'h1' | 'h2' | 'mark' | 'tagline' | 'price' | 'discount' | 'oldPrice' | 'dates' | 'quote' | 'author'

/** An image the user added to the poster (a logo, extra fruit, sticker…). `w` is its width as a share of the poster width. */
export interface Extra { id: string; image: HTMLImageElement; w: number }
export interface Box { x: number; y: number; w: number; h: number }

// Drawn parts are reused while nothing they depend on changes: tilting the can only rotates it,
// and an unchanged part keeps its click map. Oldest parts are dropped past a memory budget.
const drawCache = new Map<string, HTMLCanvasElement>()
const CACHE_BYTES = 160e6
let cacheBytes = 0
const bytes = (cv: HTMLCanvasElement) => cv.width * cv.height * 4

export function cached(key: string, draw: () => HTMLCanvasElement): HTMLCanvasElement {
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
const centered = (id: string, name: string, image: HTMLCanvasElement, x: number, y: number, rotation = 0, shadow?: Shadow, field?: TextField): PosterElement =>
  ({ id, name, image, x, y, offsetX: image.width / 2, offsetY: image.height / 2, rotation, shadow, field })

/** Rotates the offset (dx, dy) by `degrees` around (cx, cy). Used to place text along a tilted band. */
export const rotPt = (cx: number, cy: number, dx: number, dy: number, degrees: number): [number, number] => {
  const a = degrees * Math.PI / 180
  return [cx + dx * Math.cos(a) - dy * Math.sin(a), cy + dx * Math.sin(a) + dy * Math.cos(a)]
}

/**
 * Assembles a poster from shared parts. Every layout (plan §10) calls these in back-to-front order;
 * each part catches its own errors so one failure never blanks the whole poster.
 */
export class Builder {
  readonly u: number
  readonly elements: PosterElement[] = []
  readonly errors: string[] = []

  constructor(readonly S: Style, readonly W: number, readonly H: number,
    readonly photo: HTMLCanvasElement | null, readonly logo: HTMLImageElement | null) {
    this.u = W / 1080
  }

  add(name: string, make: () => PosterElement | null) {
    try {
      const el = make()
      if (el) this.elements.push(el)
    } catch (e) {
      this.errors.push(`${name} could not be drawn: ${e instanceof Error ? e.message : String(e)}`)
    }
  }

  /** A generic part: a w×h canvas drawn once per cache key, centred at (x, y). */
  part(id: string, name: string, key: string, w: number, h: number, draw: (c: Ctx, w: number, h: number) => void,
    x: number, y: number, rotation = 0, shadow?: Shadow) {
    this.add(name, () => {
      const cv = cached(`${id}|${key}|${w}|${h}`, () => { const cv = makeCanvas(w, h); draw(ctx(cv), cv.width, cv.height); return cv })
      return centered(id, name, cv, x, y, rotation, shadow)
    })
  }

  background() {
    const { S, W, H, u } = this
    this.add('Background', () => {
      const cv = cached(`bg|${W}|${H}|${S.bg}|${S.bg2}|${S.bgStyle}|${S.texture}`, () => {
        const cv = makeCanvas(W, H), c = ctx(cv)
        if (S.bgStyle === 'solid') c.fillStyle = S.bg
        else if (S.bgStyle === 'linear') {
          const g = c.createLinearGradient(0, 0, W * .3, H)
          g.addColorStop(0, mix(S.bg, S.bg2, .45)); g.addColorStop(1, S.bg); c.fillStyle = g
        } else {
          const g = c.createRadialGradient(W * .45, H * .4, 0, W * .5, H * .5, Math.hypot(W, H) * .6)
          g.addColorStop(0, mix(S.bg, S.bg2, .55)); g.addColorStop(1, S.bg); c.fillStyle = g
        }
        c.fillRect(0, 0, W, H)
        texture(c, W, H, S.texture, S.head, u)
        return cv
      })
      return { id: 'background', name: 'Background', image: cv, x: 0, y: 0, offsetX: 0, offsetY: 0, rotation: 0 }
    })
  }

  /**
   * A headline in a box: 'stretch' fills the box exactly (the condensed poster look), 'fit' scales evenly.
   * With a rotation it is placed around the box centre (used on tilted bands).
   */
  headline(id: string, name: string, field: 'h1' | 'h2', box: Box, mode: 'stretch' | 'fit' = 'stretch',
    align: 'center' | 'left' = 'center', color = this.S.head, rotation = 0) {
    const { S } = this, text = S[field]
    this.add(name, () => {
      if (!String(text || '').trim()) return null
      // Effects (outline, shadow, glow, gradient) need room around the letters; with none, this is the plain headline.
      const fx = hasFx(S), pad = 8 + (fx ? fxReach(S, this.u) : 0), upper = S.headCase === 'upper'
      const fxKey = fx ? [S.fxOutline, S.fxOutlineColor, S.fxShadow, S.fxShadowColor, S.fxGlow, S.fxGlowColor, S.fxGradient, S.fxGradColor].join(',') : ''
      const cv = cached(`head|${box.w}|${box.h}|${text}|${color}|${S.font}|${mode}|${align}|${upper}|${fxKey}`, () => {
        const cv = makeCanvas(box.w + pad * 2, box.h + pad * 2)
        fitText(ctx(cv), text, pad, pad, box.w, box.h, color, S.font, mode === 'fit', upper, align)
        return fx ? applyTextFx(cv, S, this.u, pad, pad + box.h, color) : cv
      })
      if (rotation) return centered(id, name, cv, box.x + box.w / 2, box.y + box.h / 2, rotation, undefined, field)
      return { id, name, image: cv, x: box.x - pad, y: box.y - pad, offsetX: 0, offsetY: 0, rotation: 0, field }
    })
  }

  private readonly measure = ctx(makeCanvas(1, 1))

  /** One line of text on its baseline at (X, Y), shrunk to `maxW` if it is wider. */
  text(id: string, name: string, field: TextField | undefined, t: string, fontAt: (px: number) => string, px: number,
    fill: string, align: 'right' | 'center' | 'left', X: number, Y: number, maxW?: number) {
    this.add(name, () => {
      if (!t) return null
      let font = fontAt(px)
      this.measure.font = font
      let m = this.measure.measureText(t)
      if (maxW && m.width > maxW) { font = fontAt(px * maxW / m.width); this.measure.font = font; m = this.measure.measureText(t) }
      const L = m.actualBoundingBoxLeft, asc = m.actualBoundingBoxAscent, pad = 4
      const cv = cached(`text|${t}|${font}|${fill}`, () => {
        const cv = makeCanvas(L + m.actualBoundingBoxRight + pad * 2, asc + m.actualBoundingBoxDescent + pad * 2), c = ctx(cv)
        c.font = font; c.fillStyle = fill; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(t, pad + L, pad + asc)
        return cv
      })
      const originX = align === 'right' ? X - m.width : align === 'center' ? X - m.width / 2 : X
      return { id, name, image: cv, x: originX, y: Y, offsetX: pad + L, offsetY: pad + asc, rotation: 0, field }
    })
  }

  /** A small all-purpose line of body text (kicker, tagline) in the body font. */
  bodyLine(id: string, name: string, field: TextField | undefined, t: string, px: number, fill: string,
    align: 'right' | 'center' | 'left', X: number, Y: number, maxW?: number, weight?: number) {
    this.text(id, name, field, t, p => bodyFont(this.S.bodyFont, p, weight), px * this.u, fill, align, X, Y, maxW)
  }

  mint(id: string, name: string, x: number, y: number, L: number, rot: number) {
    this.add(name, () =>
      centered(id, name, cached(`mint|${L}`, () => mintCanvas(L)), x, y, deg(rot), { color: 'rgba(0,0,0,.25)', blur: L * .12, x: 0, y: L * .06 }))
  }

  /** The product (photo cut-out or sample can) centred at (cx, cy), pH tall, with the chosen shadow style. */
  product(cx: number, cy: number, pH: number, tilt: number) {
    const { S, W, u } = this
    // The sample can also depends on the brand, flavor label, can colours and font; a photo does not.
    const canKey = this.photo ? '' : [S.sample, S.canTop, S.canBot, S.brand, S.flavorName, S.font, S.bodyFont].join('|')
    let cv: HTMLCanvasElement
    try {
      cv = cached(`prod|${idOf(this.photo)}|${pH}|${W}|${S.droplets}|${canKey}`, () => productCanvas(S, this.photo, pH, W))
    } catch (e) {
      this.errors.push(`Product could not be drawn: ${e instanceof Error ? e.message : String(e)}`)
      return
    }
    if (S.productShadow === 'floor') {
      this.part('floor', 'Floor shadow', 'floor', cv.width * 1.2, cv.width * .3, (c, w, h) => {
        const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
        g.addColorStop(0, 'rgba(0,0,0,.38)'); g.addColorStop(1, 'rgba(0,0,0,0)')
        c.fillStyle = g; c.save(); c.scale(1, h / w); c.beginPath(); c.arc(w / 2, w / 2, w / 2, 0, Math.PI * 2); c.fill(); c.restore()
      }, cx, cy + cv.height / 2 - cv.height * .03)
    }
    const shadow: Shadow | undefined = {
      soft: { color: 'rgba(0,0,0,.32)', blur: 45 * u, x: 18 * u, y: 30 * u },
      long: { color: 'rgba(0,0,0,.22)', blur: 14 * u, x: 40 * u, y: 56 * u },
      floor: { color: 'rgba(0,0,0,.16)', blur: 20 * u, x: 0, y: 8 * u },
      none: undefined,
    }[S.productShadow]
    this.elements.push(centered('product', 'Product', cv, cx, cy, tilt, shadow))
  }

  piece(id: string, name: string, k: DecorKey, mode: FruitMode, x: number, y: number, r: number, rot: number, blur: boolean) {
    const S = this.S
    // Shapes take the poster's colours (fruit has its own): accent for floating pieces, a softer tone for corners.
    const col = { main: S.badge, soft: mix(S.head, S.bg, .45) }
    this.add(name, () => {
      const sp = cached(`decor|${k}|${mode}|${r}|${blur}|${isFruit(k) ? '' : col.main + col.soft}`, () => (blur ? blurCanvas(decorCanvas(k, mode, r, col), r * .06) : decorCanvas(k, mode, r, col)))
      return blur
        ? centered(id, name, sp, x, y, deg(rot))
        : centered(id, name, sp, x, y, deg(rot), { color: 'rgba(0,0,0,.28)', blur: r * .25, x: r * .06, y: r * .12 })
    })
  }

  /** Price badge (circle, starburst or tag) centred at (bx, by). Colours can be overridden per layout. */
  badge(bx: number, by: number, r: number, fill = this.S.badge, ink = this.S.badgeText) {
    const { S, u } = this
    if (!S.showBadge || !(S.price || S.cur)) return
    this.add('Price badge', () => {
      const pad = 40 * u, tag = S.badgeShape === 'tag'
      const w = tag ? 2.5 * r : 2 * r, h = tag ? 1.15 * r : 2 * r
      const cv = cached(`badge|${u}|${fill}|${ink}|${S.cur}|${S.price}|${S.font}|${S.bodyFont}|${S.badgeShape}|${r}`, () => {
        const cv = makeCanvas(w + 2 * pad, h + 2 * pad), c = ctx(cv), p = r + pad
        c.save(); c.shadowColor = 'rgba(0,0,0,.25)'; c.shadowBlur = 20 * u; c.shadowOffsetY = 8 * u; c.fillStyle = fill
        if (S.badgeShape === 'burst') { burstPath(c, p, p, r * 1.08, r * .9); c.fill() }
        else if (tag) { rr(c, pad, pad, w, h, h * .3); c.fill() }
        else circ(c, p, p, r)
        c.restore()
        c.fillStyle = ink
        if (tag) {
          c.textAlign = 'left'; c.textBaseline = 'middle'; c.font = bodyFont(S.bodyFont, h * .32, 700); c.fillText(S.cur, pad + h * .28, pad + h / 2)
          fitText(c, S.price, pad + h * .28 + c.measureText(S.cur).width + 8 * u, pad + h * .22, w - h * .56 - c.measureText(S.cur).width - 8 * u, h * .56, ink, S.font, true)
        } else {
          c.textAlign = 'center'; c.font = bodyFont(S.bodyFont, 28 * u, 700); c.fillText(S.cur, p, p - r * .32)
          fitText(c, S.price, p - r * .72, p - r * .2, r * 1.44, r * .52, ink, S.font, true)
        }
        return cv
      })
      const el = centered('badge', 'Price badge', cv, bx, by)
      el.field = 'price'
      return el
    })
  }

  /** Corner mark: the brand kit logo when switched on, otherwise the text mark, right-aligned on baseline Y. */
  mark(X: number, Y: number, color = this.S.head) {
    const { S, u, logo } = this
    if (S.markLogo && logo) {
      this.add('Corner mark', () => {
        // Its pixels are kept at up to 4x its poster size (never above the original), so it stays sharp when enlarged.
        const w = Math.min(logo.naturalWidth * 70 * u / logo.naturalHeight, 240 * u), h = w * logo.naturalHeight / logo.naturalWidth
        const k = Math.max(1, Math.min(4, logo.naturalWidth / w))
        const cv = cached(`logo|${idOf(logo)}|${w}`, () => {
          const cv = makeCanvas(w * k, h * k), c = ctx(cv)
          c.imageSmoothingQuality = 'high'
          c.drawImage(logo, 0, 0, cv.width, cv.height)
          return cv
        })
        return { id: 'mark', name: 'Corner mark', image: cv, width: w, height: h, x: X - w, y: Y - h, offsetX: 0, offsetY: 0, rotation: 0 }
      })
    } else this.text('mark', 'Corner mark', 'mark', S.mark, p => fnt(S.font, p), 46 * u, color, 'right', X, Y)
  }

  /** A user-added image, centred on the poster; kept at up to 3x its poster size in pixels so it stays sharp. */
  extraImage(e: Extra, n: number) {
    this.add('Image', () => {
      const w = this.W * e.w, h = w * e.image.naturalHeight / e.image.naturalWidth
      const k = Math.max(1, Math.min(3, e.image.naturalWidth / w))
      const cv = cached(`extra|${idOf(e.image)}|${w}`, () => {
        const cv = makeCanvas(w * k, h * k), c = ctx(cv)
        c.imageSmoothingQuality = 'high'
        c.drawImage(e.image, 0, 0, cv.width, cv.height)
        return cv
      })
      return { id: e.id, name: `Image ${n}`, image: cv, width: w, height: h, x: this.W * .5, y: this.H * .5, offsetX: w / 2, offsetY: h / 2, rotation: 0 }
    })
  }

  /** Wrapped text that fills a box: the largest size (up to maxPx) at which every line fits. */
  paragraph(id: string, name: string, field: TextField, text: string, box: Box, fontAt: (px: number) => string,
    maxPx: number, color: string, align: 'center' | 'left' = 'center') {
    const { S } = this
    this.add(name, () => {
      const t = (S.headCase === 'upper' ? String(text || '').toUpperCase() : String(text || '')).trim()
      if (!t) return null
      const words = t.split(/\s+/), m = this.measure
      const wrap = (px: number) => {
        m.font = fontAt(px)
        const lines: string[] = []
        let line = ''
        for (const w of words) {
          const next = line ? `${line} ${w}` : w
          if (line && m.measureText(next).width > box.w) { lines.push(line); line = w } else line = next
        }
        if (line) lines.push(line)
        return lines
      }
      let px = maxPx, lines = wrap(px)
      while (px > 8 && (lines.length * px * 1.15 > box.h || lines.some(l => m.measureText(l).width > box.w))) { px *= .94; lines = wrap(px) }
      const pad = 8
      const cv = cached(`para|${box.w}|${box.h}|${t}|${color}|${fontAt(px)}|${align}`, () => {
        const cv = makeCanvas(box.w + pad * 2, box.h + pad * 2), c = ctx(cv)
        c.font = fontAt(px); c.fillStyle = color; c.textBaseline = 'middle'; c.textAlign = align
        const lh = px * 1.15, top = pad + (box.h - lines.length * lh) / 2 + lh / 2
        lines.forEach((l, i) => c.fillText(l, align === 'center' ? pad + box.w / 2 : pad, top + i * lh))
        return cv
      })
      return { id, name, image: cv, x: box.x - pad, y: box.y - pad, offsetX: 0, offsetY: 0, rotation: 0, field }
    })
  }

  /** A big starburst carrying the discount text ("30% OFF"). */
  discountBurst(x: number, y: number, r: number, rotation = -8) {
    const { S, u } = this
    if (!S.discount.trim()) return
    this.add('Discount', () => {
      const pad = 30 * u, size = 2 * (r * 1.12 + pad)
      const cv = cached(`disc|${r}|${S.discount}|${S.badge}|${S.badgeText}|${S.font}`, () => {
        const cv = makeCanvas(size, size), c = ctx(cv), p = size / 2
        c.save(); c.shadowColor = 'rgba(0,0,0,.28)'; c.shadowBlur = 24 * u; c.shadowOffsetY = 10 * u
        c.fillStyle = S.badge; burstPath(c, p, p, r * 1.12, r * .92, 22); c.fill(); c.restore()
        const words = S.discount.trim().split(/\s+/)
        if (words.length > 1) {
          fitText(c, words[0], p - r * .62, p - r * .52, r * 1.24, r * .62, S.badgeText, S.font, true)
          fitText(c, words.slice(1).join(' '), p - r * .5, p + r * .14, r * 1.0, r * .36, S.badgeText, S.font, true)
        } else fitText(c, words[0], p - r * .66, p - r * .34, r * 1.32, r * .68, S.badgeText, S.font, true)
        return cv
      })
      const el = centered('discount', 'Discount', cv, x, y, rotation)
      el.field = 'discount'
      return el
    })
  }

  /** A hand-drawn style curved arrow from (x1, y1) to (x2, y2), bending to one side. */
  arrow(x1: number, y1: number, x2: number, y2: number, color: string) {
    const { u } = this
    this.add('Arrow', () => {
      const lw = 14 * u, head = 46 * u, bend = .35
      const mx = (x1 + x2) / 2 - (y2 - y1) * bend, my = (y1 + y2) / 2 + (x2 - x1) * bend
      const minX = Math.min(x1, x2, mx) - head * 1.5, minY = Math.min(y1, y2, my) - head * 1.5
      const w = Math.max(x1, x2, mx) - minX + head * 1.5, h = Math.max(y1, y2, my) - minY + head * 1.5
      const cv = cached(`arrow|${[x1, y1, x2, y2].map(Math.round).join(',')}|${color}|${u}`, () => {
        const cv = makeCanvas(w, h), c = ctx(cv), X = (v: number) => v - minX, Y = (v: number) => v - minY
        c.strokeStyle = color; c.fillStyle = color; c.lineWidth = lw; c.lineCap = 'round'
        c.beginPath(); c.moveTo(X(x1), Y(y1)); c.quadraticCurveTo(X(mx), Y(my), X(x2), Y(y2)); c.stroke()
        const a = Math.atan2(y2 - my, x2 - mx)
        c.beginPath(); c.moveTo(X(x2) + Math.cos(a) * head * .35, Y(y2) + Math.sin(a) * head * .35)
        c.lineTo(X(x2) + Math.cos(a + 2.5) * head, Y(y2) + Math.sin(a + 2.5) * head)
        c.lineTo(X(x2) + Math.cos(a - 2.5) * head, Y(y2) + Math.sin(a - 2.5) * head); c.closePath(); c.fill()
        return cv
      })
      return { id: 'arrow', name: 'Arrow', image: cv, x: minX, y: minY, offsetX: 0, offsetY: 0, rotation: 0, shadow: { color: 'rgba(0,0,0,.25)', blur: 10 * u, x: 0, y: 6 * u } }
    })
  }

  /** The old price, crossed out (sale layouts). */
  oldPrice(X: number, Y: number, px: number, color: string) {
    const { S } = this
    if (!S.oldPrice.trim()) return
    this.add('Old price', () => {
      const t = `${S.cur}${S.oldPrice}`, font = bodyFont(S.bodyFont, px, 700), m = this.measure
      m.font = font
      const tm = m.measureText(t), pad = 6, w = tm.width + pad * 2, h = (tm.actualBoundingBoxAscent + tm.actualBoundingBoxDescent) + pad * 2
      const cv = cached(`old|${t}|${font}|${color}`, () => {
        const cv = makeCanvas(w, h), c = ctx(cv)
        c.font = font; c.fillStyle = color; c.textBaseline = 'alphabetic'; c.fillText(t, pad, pad + tm.actualBoundingBoxAscent)
        c.strokeStyle = color; c.lineWidth = Math.max(2, px * .09)
        c.beginPath(); c.moveTo(pad * .5, h * .58); c.lineTo(w - pad * .5, h * .42); c.stroke()
        return cv
      })
      const el = centered('old-price', 'Old price', cv, X, Y)
      el.field = 'oldPrice'
      return el
    })
  }

  /** A torn paper strip showing the slice fruit (or the badge colour when there is no fruit). */
  strip(x: number, y: number, w: number, h: number, rotation: number) {
    const { S, u } = this
    this.add('Torn strip', () => {
      const cv = cached(`strip|${w}|${h}|${S.slice}|${S.badge}|${S.badgeText}|${S.bg2}|${S.texture}`, () => tornStrip(w, h, u, mix(S.bg2, '#ffffff', .5), (c, cw, ch) => {
        if (S.slice !== 'none') decorPattern(c, cw, ch, S.slice, u, { main: S.badgeText, soft: S.badgeText, fill: S.badge })
        else { c.fillStyle = S.badge; c.fillRect(0, 0, cw, ch); texture(c, cw, ch, 'paper', S.badgeText, u) }
      }))
      return centered('strip', 'Torn strip', cv, x, y, rotation, { color: 'rgba(0,0,0,.28)', blur: 22 * u, x: 0, y: 12 * u })
    })
  }

  podium(x: number, y: number, w: number, h: number) {
    this.part('podium', 'Podium', `${this.S.badge}`, w, h, (c, cw, ch) => podium(c, cw, ch, this.S.badge), x, y)
  }

  /** Optional accents drawn behind the product: rings around (cx, cy) and a halftone dot patch. */
  accentsBehind(cx: number, cy: number, r: number) {
    const { S, W, H, u } = this
    if (S.accents.includes('rings')) {
      this.part('rings', 'Rings', `${S.head}|${r}`, r * 2.2, r * 2.2, (c, w, h) => {
        c.strokeStyle = S.head; c.globalAlpha = .35
        for (const [k, lw] of [[1, 5], [.86, 2.5], [.72, 1.5]]) { c.lineWidth = lw * u; c.beginPath(); c.arc(w / 2, h / 2, r * k, 0, Math.PI * 2); c.stroke() }
      }, cx, cy)
    }
    if (S.accents.includes('dots')) {
      this.part('dots', 'Dot pattern', S.head, W * .42, W * .42, (c, w, h) => {
        c.fillStyle = S.head; c.globalAlpha = .22
        const s = 22 * u
        for (let y = s / 2; y < h; y += s) for (let x = s / 2; x < w; x += s) {
          const fade = 1 - Math.hypot(x - w, y) / (w * 1.15)
          if (fade > 0) { c.beginPath(); c.arc(x, y, 4.5 * u * fade, 0, Math.PI * 2); c.fill() }
        }
      }, W * .79, H * .2)
    }
  }

  /** Optional accents drawn on top: sparkles or confetti scattered over the poster. */
  accentsFront() {
    const { S, W, H, u } = this
    if (S.accents.includes('sparkles')) {
      this.part('sparkles', 'Sparkles', `${S.bg2}|${S.head}`, W, H, c => {
        const R = rng(31)
        for (let i = 0; i < 9; i++) {
          c.fillStyle = i % 3 ? mix(S.bg2, '#ffffff', .6) : S.head; c.globalAlpha = .85
          sparkle(c, W * (.08 + R() * .84), H * (.08 + R() * .8), (10 + R() * 22) * u)
        }
      }, W / 2, H / 2)
    }
    if (S.accents.includes('confetti')) {
      this.part('confetti', 'Confetti', `${S.head}|${S.badge}|${S.bg2}`, W, H, c => {
        const R = rng(41), colors = [S.head, S.badge, mix(S.bg2, S.head, .4)]
        for (let i = 0; i < 40; i++) {
          c.save(); c.translate(W * R(), H * R()); c.rotate(R() * Math.PI); c.fillStyle = colors[i % 3]; c.globalAlpha = .8
          c.fillRect(-6 * u, -2.5 * u, 12 * u, 5 * u); c.restore()
        }
      }, W / 2, H / 2)
    }
  }
}
