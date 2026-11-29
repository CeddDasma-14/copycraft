// Recommends three meaningfully different designs for a reference: one that follows its composition, one that
// spotlights the product, and one creative variation. Layout profiles are measured from the engine itself, so they
// always match what the layouts really draw.
import type { RefAnalysis, Spot } from './analyze'
import { buildPoster } from './layout'
import { defaultStyle, LAYOUTS, type LayoutKey, type Ratio, type Style } from './presets'

export type OptionKind = 'like' | 'product' | 'different'

export interface DesignOption {
  kind: OptionKind
  title: string
  layout: LayoutKey
  reason: string
  /** Style changes for this option (reference colours plus composition tweaks). */
  patch: Partial<Style>
  recommended: boolean
}

interface Profile { product: Spot | null; headline: Spot | null }

/** Options are taken from different families so they never look like one template recoloured. */
const FAMILY: Record<LayoutKey, string> = {
  hero: 'behind', strip: 'band', split: 'side', stage: 'podium', frame: 'card', diagonal: 'diagonal', minimal: 'minimal',
  stack: 'top-type', thumb: 'side', sale: 'promo', quote: 'text', spotlight: 'bottom-type', swoosh: 'top-type',
}
/** How much each layout is built on slanted shapes, and how much empty space it leaves (judged by eye). */
const DIAGONAL: Partial<Record<LayoutKey, number>> = { diagonal: 1, swoosh: .25, thumb: .3, strip: .2 }
/** Layouts that add content the reference may not have (a discount burst, a quote), so only offered as the closest match. */
const ONLY_IF_CLOSEST = new Set<LayoutKey>(['sale', 'quote'])
const SPACE: Partial<Record<LayoutKey, number>> = { minimal: .7, quote: .65, frame: .5, stage: .4, spotlight: .4, split: .3 }
/** Layouts whose product slot is narrow, so wide products (shoes, pizza boxes) fit them badly. */
const NARROW = new Set<LayoutKey>(['split', 'diagonal', 'minimal', 'strip'])
/** Layouts where the product sits behind or among very large type. */
const BEHIND = new Set<LayoutKey>(['hero'])
/** Layouts built to feature the product, used for the Product spotlight option. */
const FEATURE = new Set<LayoutKey>(['spotlight', 'stage', 'swoosh', 'stack', 'hero'])

const KEYS = Object.keys(LAYOUTS) as LayoutKey[]
const profiles = new Map<string, Profile>()

/** Centre and size of the union of the named elements, as fractions of the poster. */
function spotOf(els: ReturnType<typeof buildPoster>['elements'], W: number, H: number, ids: string[]): Spot | null {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
  for (const e of els) {
    if (!ids.includes(e.id)) continue
    const w = e.width ?? e.image.width, h = e.height ?? e.image.height, l = e.x - e.offsetX, t = e.y - e.offsetY
    x0 = Math.min(x0, l); y0 = Math.min(y0, t); x1 = Math.max(x1, l + w); y1 = Math.max(y1, t + h)
  }
  if (x0 === Infinity) return null
  return { x: (x0 + x1) / 2 / W, y: (y0 + y1) / 2 / H, w: (x1 - x0) / W, h: (y1 - y0) / H }
}

/** Where a layout puts the product and the headline at this size (measured once, then cached). */
export function layoutProfile(layout: LayoutKey, ratio: Ratio): Profile {
  const key = `${layout}|${ratio}`, hit = profiles.get(key)
  if (hit) return hit
  const p = buildPoster({ ...defaultStyle(ratio), layout }, null, null, .25)
  const prof = { product: spotOf(p.elements, p.W, p.H, ['product']), headline: spotOf(p.elements, p.W, p.H, ['headline-1', 'headline-2', 'quote']) }
  profiles.set(key, prof)
  return prof
}

/** Width / height of the visible (non-transparent) part of the product photo; 0.56 (a can) when there is none. */
export function productAspect(p: HTMLCanvasElement | null): number {
  if (!p) return .56
  try {
    const s = 64 / Math.max(p.width, p.height), w = Math.max(1, Math.round(p.width * s)), h = Math.max(1, Math.round(p.height * s))
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h
    const c = cv.getContext('2d', { willReadFrequently: true })
    if (!c) return p.width / p.height
    c.drawImage(p, 0, 0, w, h)
    const d = c.getImageData(0, 0, w, h).data
    let x0 = w, x1 = -1, y0 = h, y1 = -1
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
    return x1 < 0 ? p.width / p.height : (x1 - x0 + 1) / (y1 - y0 + 1)
  } catch {
    return p.width / p.height
  }
}


/** How far a layout's composition is from the reference (lower is closer). */
export function distance(ref: RefAnalysis, layout: LayoutKey, ratio: Ratio, aspect: number): number {
  const p = layoutProfile(layout, ratio)
  let d = 0
  // A product that seems to fill the whole frame (full-bleed photos, textured backgrounds) can't be placed reliably,
  // so its position counts less and the headline decides more.
  const full = !!ref.product && ref.product.w * ref.product.h > .6, pw = full ? .3 : 1
  if (ref.product && p.product) d += pw * (2 * Math.abs(ref.product.x - p.product.x) + 1.5 * Math.abs(ref.product.y - p.product.y) + Math.abs(ref.product.h - p.product.h))
  else if (!ref.product) d += p.product && p.product.h > .3 ? 1.5 : 0 // text-only reference: small or no product
  if (ref.headline && p.headline) d += (full ? 1.6 : 1) * 1.5 * Math.abs(ref.headline.y - p.headline.y) + Math.abs(ref.headline.x - p.headline.x) + .8 * Math.abs(ref.headline.w * ref.headline.h - p.headline.w * p.headline.h)
  const refBehind = ref.behind
  if (refBehind !== BEHIND.has(layout)) d += .8
  d += 1.2 * Math.abs(ref.diagonal - (DIAGONAL[layout] ?? 0))
  d += .6 * Math.abs(ref.space - (SPACE[layout] ?? .25))
  if (aspect > 1.25 && NARROW.has(layout)) d += .6
  if (layout === 'thumb') d += ratio === '16:9' ? -.5 : 3
  if (layout === 'quote' && ref.product) d += 2
  if (layout === 'sale') d += .3 // adds a discount burst most references don't have
  return d
}

const where = (s: Spot) => {
  const v = s.y < .36 ? 'top' : s.y > .64 ? 'bottom' : 'middle', h = s.x < .4 ? 'left' : s.x > .6 ? 'right' : 'centre'
  return v === 'middle' ? (h === 'centre' ? 'in the centre' : `on the ${h}`) : h === 'centre' ? `at the ${v}` : `at the ${v} ${h}`
}

/**
 * Three options from different composition families. `colors` is the reference's colour recipe (applied to all
 * three); `current` is the style they start from. `preferred` (Claude's layout pick) becomes "Like your reference".
 */
export function recommend(ref: RefAnalysis, colors: Partial<Style>, current: Style, product: HTMLCanvasElement | null, preferred?: LayoutKey): DesignOption[] {
  const aspect = productAspect(product), ratio = current.ratio
  const scored = KEYS.map(k => ({ k, d: distance(ref, k, ratio, aspect) })).sort((a, b) => a.d - b.d)
  const used = new Set<string>()
  const take = (ok: (k: LayoutKey) => boolean) => {
    const free = (k: LayoutKey) => !used.has(FAMILY[k]) && (used.size === 0 || !ONLY_IF_CLOSEST.has(k))
    const hit = scored.find(s => free(s.k) && ok(s.k)) ?? scored.find(s => free(s.k))!
    used.add(FAMILY[hit.k])
    return hit.k
  }
  // Claude's layout pick leads only when it agrees with the composition it described; its description is the
  // more reliable part (a huge headline can tempt it into "Type behind" for a headline-on-top poster).
  const prefD = preferred && scored.find(s => s.k === preferred)?.d
  const trusted = prefD !== undefined && prefD <= scored[0].d + 1 ? preferred : undefined
  const like = take(k => !trusted || k === trusted)
  // Product spotlight: a layout that gives the product a large share of the design.
  const spot = take(k => FEATURE.has(k))
  // Creative variation: the headline or product somewhere clearly different from the first option.
  const a = layoutProfile(like, ratio)
  const different = take(k => {
    const b = layoutProfile(k, ratio)
    return !!(a.headline && b.headline && a.product && b.product) &&
      (Math.abs(a.headline.y - b.headline.y) > .2 || Math.abs(a.product.x - b.product.x) > .15)
  })

  const base: Partial<Style> = { ...colors, bgStyle: ref.bgStyle }
  const likeTilt = ref.diagonal > .4 ? -14 : current.tilt
  const parts = [ref.headline && `headline ${where(ref.headline)}`, ref.product && `product ${where(ref.product)}`].filter(Boolean).join(', ')
  return [
    { kind: 'like', title: 'Like your reference', layout: like, recommended: true,
      reason: (trusted === like ? "Claude's pick. " : '') + (parts ? `Follows your reference: ${parts}.` : 'Closest to how your reference is arranged.'),
      patch: { ...base, layout: like, tilt: likeTilt } },
    { kind: 'product', title: 'Product spotlight', layout: spot, recommended: false,
      reason: 'Your product large and front and centre, in the reference\'s colours.',
      patch: { ...base, layout: spot, tilt: 0, scale: Math.max(current.scale, 108) } },
    { kind: 'different', title: 'Something different', layout: different, recommended: false,
      reason: `Same colours and mood, arranged another way. Good for ${LAYOUTS[different].use.toLowerCase()}.`,
      patch: { ...base, layout: different } },
  ]
}
