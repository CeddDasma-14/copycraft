import type { Ratio, Style } from './presets'
import { LAYOUT_FNS } from './layouts'
import { Builder, type Extra, type PosterElement } from './parts'

export { clearDrawCache, type Extra, type PosterElement, type Shadow, type TextField } from './parts'

export interface Poster { W: number; H: number; elements: PosterElement[]; errors: string[] }

/** Width of the downloaded poster in pixels. */
export const OUTPUT_W = 1080
/**
 * The poster is drawn at twice the output size, so parts stay sharp when enlarged with the handles
 * or viewed on high-density screens; exports are scaled down to OUTPUT_W.
 */
export const RES = 2

export const dims = (ratio: Ratio, res = RES): [number, number] => {
  const [a, b] = ratio.split(':').map(Number), W = Math.round(OUTPUT_W * res)
  return [W, Math.round(W * b / a)]
}

/** Builds every layer of the chosen layout, back to front, then the user's added images on top. `res` < RES gives small previews (Explore). */
export function buildPoster(S: Style, product: HTMLCanvasElement | null, logo: HTMLImageElement | null = null, res = RES, extras: Extra[] = []): Poster {
  const [W, H] = dims(S.ratio, res)
  const b = new Builder(S, W, H, product, logo)
  try {
    (LAYOUT_FNS[S.layout] ?? LAYOUT_FNS.hero)(b)
  } catch (e) {
    b.errors.push(`The layout could not be built: ${e instanceof Error ? e.message : String(e)}`)
  }
  extras.forEach((e, i) => b.extraImage(e, i + 1))
  return { W, H, elements: b.elements, errors: b.errors }
}

/** The user's move/resize/rotate on top of a layer's template position. Offsets are fractions of the poster size, so they survive a size change. */
export interface Transform { dx: number; dy: number; rotation: number; scaleX: number; scaleY: number }

/** Everything the user changed about the layers (not the style). `order` is empty until the user reorders. */
export interface Arrangement {
  transforms: Record<string, Transform>
  order: string[]
  hidden: Record<string, boolean>
  locked: Record<string, boolean>
  /** Layer opacity 0–1 (missing = 1) and blend mode (missing = normal). Older saves may lack these. */
  opacity?: Record<string, number>
  blend?: Record<string, string>
}

export const defaultArrangement = (): Arrangement => ({ transforms: {}, order: [], hidden: {}, locked: { background: true }, opacity: {}, blend: {} })

export interface PlacedElement extends PosterElement { scaleX: number; scaleY: number; hidden: boolean; locked: boolean; opacity: number; blend: GlobalCompositeOperation }

/**
 * Stacking order: the layout's own order, adjusted by the user's reorders. A layer the user never placed
 * (e.g. mint switched on later) goes right after the layer it follows in the layout.
 */
function stackOrder(ids: string[], order: string[]): string[] {
  if (!order.length) return ids
  const seq = order.filter(id => ids.includes(id))
  ids.forEach((id, i) => {
    if (seq.includes(id)) return
    const prev = ids.slice(0, i).reverse().find(x => seq.includes(x))
    seq.splice(prev ? seq.indexOf(prev) + 1 : 0, 0, id)
  })
  return seq
}

/** Applies the user's arrangement to the layout's layers: final position, stacking order, hidden and locked flags. */
export function arrange(p: Poster, a: Arrangement): PlacedElement[] {
  const byId = new Map(p.elements.map(el => [el.id, el]))
  return stackOrder(p.elements.map(el => el.id), a.order).map(id => {
    const el = byId.get(id)!, t = a.transforms[id]
    return {
      ...el,
      x: el.x + (t?.dx ?? 0) * p.W,
      y: el.y + (t?.dy ?? 0) * p.H,
      rotation: el.rotation + (t?.rotation ?? 0),
      scaleX: t?.scaleX ?? 1,
      scaleY: t?.scaleY ?? 1,
      hidden: !!a.hidden[id],
      opacity: a.opacity?.[id] ?? 1,
      blend: (a.blend?.[id] ?? 'source-over') as GlobalCompositeOperation,
      locked: !!a.locked[id],
    }
  })
}
