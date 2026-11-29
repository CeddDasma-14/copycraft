import { create } from 'zustand'
import { defaultArrangement, type Arrangement, type Extra, type Transform } from './engine/layout'
import { defaultStyle, FL, FRESH, flavorFields, LAYOUTS, PRODUCT_TYPES, THEMES, type FlavorKey, type LayoutKey, type ProductType, type Style, type ThemeKey } from './engine/presets'
import type { RefAnalysis } from './engine/analyze'
import type { BrandKit } from './engine/storage'

/** What was read from the reference: by the free pixel analysis, or by Claude (more accurate, with its layout pick). */
export interface Reference {
  analysis: RefAnalysis; colors: Partial<Style>; id: number; source: 'pixels' | 'claude'; preferred?: LayoutKey
  /** The recommended design was already applied automatically (kept across reloads so it is not applied again). */
  applied?: boolean
}

/** Everything undo/redo restores. Images are kept by reference, so snapshots stay cheap. */
export interface Snapshot { style: Style; arrangement: Arrangement; raw: HTMLImageElement | null; logo: HTMLImageElement | null; extras: Extra[] }

/** A history entry: the poster before a change, and a plain-language name for that change (History panel). */
export type Step = Snapshot & { label: string }

interface PosterState extends Snapshot {
  selected: string | null
  past: Step[]
  future: Step[]
  /** The saved design currently open, if any (not part of undo). */
  current: { id: string; name: string } | null
  kit: BrandKit | null
  /** Colours recently picked anywhere, newest first (Swatches panel; not part of undo). */
  recentColors: string[]
  /** The current reference's palette (Swatches panel; not part of undo). */
  refPalette: string[]
  setRefPalette: (c: string[]) => void
  /** What was read from the reference (composition and colours); drives the design options in step 3. Not an undo step. */
  reference: Reference | null
  /** The reference picture itself (for its thumbnail and Claude's Extract style). Not an undo step. */
  refImage: HTMLImageElement | null
  setRefImage: (im: HTMLImageElement | null) => void
  markReferenceApplied: () => void
  /** Puts back the work saved automatically before a reload: no undo step, empty history. */
  restoreSession: (d: Snapshot, extra: { reference: Reference | null; refPalette: string[]; refImage: HTMLImageElement | null; current: { id: string; name: string } | null }) => void
  setReference: (r: Omit<Reference, 'id'> | null) => void
  setLogo: (im: HTMLImageElement | null) => void
  /** Replaces the product photo with its AI cut-out and turns off the simple white removal (one undo step). */
  /** Sets a cut-out photo; `original` is the full photo it came from (default: the current photo's original). */
  setCutout: (im: HTMLImageElement, label?: string, original?: HTMLImageElement) => void
  /** Adds an image layer to the poster (one undo step) and selects it. */
  addExtra: (im: HTMLImageElement) => void
  removeExtra: (id: string) => void
  /** Layouts Claude recommended for the current reference, best first (not part of undo). */
  suggested: LayoutKey[]
  setSuggested: (l: LayoutKey[]) => void
  /** Names of uploaded fonts, so font menus refresh when one is added (not part of undo). */
  fontNames: string[]
  addFonts: (names: string[]) => void
  /** Applies several style settings at once (e.g. a style recipe) as one undo step. */
  patchStyle: (patch: Partial<Style>, label?: string) => void
  startFresh: () => void
  /** Applies brand kit fields (and its logo) as one undo step. */
  applyKit: (patch: Partial<Style>, logo: HTMLImageElement | null) => void
  /** Replaces the whole poster with a saved design, as one undo step. */
  openDesign: (d: Snapshot, current: { id: string; name: string }) => void
  setCurrent: (c: { id: string; name: string } | null) => void
  setKit: (k: BrandKit | null) => void
  set: <K extends keyof Style>(k: K, v: Style[K]) => void
  applyFlavor: (k: FlavorKey) => void
  /** A general colour theme: colours only, text stays. */
  applyTheme: (k: ThemeKey) => void
  /** What the product is; picks decorations that suit it. */
  setProductType: (k: ProductType) => void
  reset: () => void
  setRaw: (im: HTMLImageElement | null) => void
  select: (id: string | null) => void
  setTransform: (id: string, t: Transform) => void
  toggleHidden: (id: string) => void
  toggleLocked: (id: string) => void
  /** A layer's opacity (0–1) and/or blend mode, as one undo step per control. */
  setLayerProps: (id: string, p: { opacity?: number; blend?: string }, name?: string) => void
  /** Swaps a layer with its neighbour among the layers currently on the poster (dir 1 = forward). */
  moveLayer: (id: string, dir: 1 | -1, onPoster: string[]) => void
  resetArrangement: () => void
  undo: () => void
  redo: () => void
  /** Jumps to a point in history: 0 = the oldest kept state, past.length = now. */
  jumpTo: (index: number) => void
}

const HISTORY_LIMIT = 100
const MERGE_MS = 1000

const flip = (m: Record<string, boolean>, id: string) => ({ ...m, [id]: !m[id] })
const snap = (s: Snapshot): Snapshot => ({ style: s.style, arrangement: s.arrangement, raw: s.raw, logo: s.logo, extras: s.extras })
const isHex = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)

/** Plain names for settings, used in the History panel. Anything not listed is named from its key. */
const NAMES: Partial<Record<keyof Style, string>> = {
  h1: 'Headline line 1', h2: 'Headline line 2', bg: 'Background colour', bg2: 'Background 2 colour', head: 'Headline colour', badge: 'Badge colour',
  badgeText: 'Badge text colour', canTop: 'Can top colour', canBot: 'Can bottom colour', font: 'Headline font', bodyFont: 'Small text font',
  tilt: 'Product tilt', scale: 'Product size', ratio: 'Poster size', price: 'Price', cur: 'Currency', tagline: 'Tagline', mark: 'Corner mark',
  brand: 'Brand name', flavorName: 'Flavor label', slice: 'Floating slices', corner: 'Corner fruit', texture: 'Texture', bgStyle: 'Background style',
  productShadow: 'Product shadow', badgeShape: 'Badge shape', accents: 'Accents', headCase: 'Headline letters', rmbg: 'White removal', tol: 'Removal strength',
  pColorOn: 'Colorize', pColor: 'Product colour', pStrength: 'Colour strength', pHue: 'Hue shift', pSat: 'Saturation', pBright: 'Brightness', pContrast: 'Contrast',
  fxOutline: 'Outline', fxOutlineColor: 'Outline colour', fxShadow: 'Text shadow', fxShadowColor: 'Shadow colour', fxGlow: 'Glow', fxGlowColor: 'Glow colour',
  fxGradient: 'Gradient', fxGradColor: 'Gradient colour', discount: 'Discount', oldPrice: 'Old price', dates: 'Dates', quote: 'Quote', author: 'Quote author',
}
const nameOf = (k: keyof Style) => NAMES[k] ?? String(k).replace(/([A-Z])/g, ' $1').replace(/^./, c => c.toUpperCase())

/**
 * Each cut-out remembers the photo it came from. Browsers drop the colour of fully transparent pixels, so the
 * Background studio paints from the original to bring erased parts back with their real colours.
 */
const originals = new WeakMap<HTMLImageElement, HTMLImageElement>()
export const originalOf = (im: HTMLImageElement) => originals.get(im) ?? im
/** Re-links a restored cut-out to its original photo (after a reload). */
export const rememberOriginal = (cut: HTMLImageElement, original: HTMLImageElement) => { originals.set(cut, original) }

export const usePoster = create<PosterState>(set => {
  let lastKey: string | null = null, lastAt = 0

  /**
   * Applies a change and saves the state before it (with a name) for undo and the History panel.
   * Repeated changes to the same thing within a second (typing, dragging a slider) merge into one step;
   * a null key never merges. Returning null from `next` means nothing changed.
   */
  const change = (key: string | null, next: (s: PosterState) => Partial<Snapshot> | null, label: string) => set(s => {
    const patch = next(s)
    if (!patch) return {}
    // A new layout has different layers, so moves made on the old one no longer apply.
    if (patch.style && patch.style.layout !== s.style.layout && !patch.arrangement) patch.arrangement = defaultArrangement()
    const now = Date.now(), merge = key !== null && key === lastKey && now - lastAt < MERGE_MS && s.past.length > 0
    lastKey = key; lastAt = now
    return { ...patch, past: merge ? s.past : [...s.past, { ...snap(s), label }].slice(-HISTORY_LIMIT), future: [] }
  })
  const arrangementChange = (key: string | null, f: (a: Arrangement) => Arrangement | null, label: string) =>
    change(key, ({ arrangement }) => { const a = f(arrangement); return a && { arrangement: a } }, label)

  return {
    style: defaultStyle(),
    arrangement: defaultArrangement(),
    raw: null,
    logo: null,
    extras: [],
    fontNames: [],
    suggested: [],
    recentColors: [],
    refPalette: [],
    setRefPalette: refPalette => set({ refPalette }),
    reference: null,
    refImage: null,
    setRefImage: refImage => set({ refImage }),
    markReferenceApplied: () => set(({ reference }) => ({ reference: reference && { ...reference, applied: true } })),
    restoreSession: (d, extra) => set({ ...d, ...extra, past: [], future: [], selected: null }),
    setReference: r => set({ reference: r && { ...r, id: Date.now() } }),
    setSuggested: suggested => set({ suggested }),
    selected: null,
    past: [],
    future: [],
    current: null,
    kit: null,
    setLogo: logo => change(null, s => (s.logo === logo ? null : { logo, style: { ...s.style, markLogo: !!logo } }), logo ? 'Logo' : 'Remove logo'),
    setCutout: (raw, label = 'Remove background (AI)', original) => change(null, s => {
      if (original) originals.set(raw, original); else if (s.raw) originals.set(raw, originalOf(s.raw))
      return { raw, style: { ...s.style, rmbg: false } }
    }, label),
    addExtra: image => {
      const id = `extra-${crypto.randomUUID().slice(0, 8)}`
      change(null, s => ({ extras: [...s.extras, { id, image, w: .3 }] }), 'Add image')
      set({ selected: id })
    },
    removeExtra: id => {
      change(null, s => (s.extras.some(e => e.id === id) ? { extras: s.extras.filter(e => e.id !== id) } : null), 'Remove image')
      set(({ selected }) => ({ selected: selected === id ? null : selected }))
    },
    addFonts: names => set(({ fontNames }) => ({ fontNames: [...new Set([...fontNames, ...names])] })),
    patchStyle: (patch, label = 'Style change') => change(null, ({ style }) => ({ style: { ...style, ...patch } }), label),
    startFresh: () => usePoster.getState().patchStyle(FRESH, 'Start fresh'),
    applyKit: (patch, logo) => change(null, ({ style }) => {
      const next = { ...style, ...patch }
      if (patch.brand && style.h2.toUpperCase() === style.brand.toUpperCase()) next.h2 = patch.brand
      return { style: next, logo }
    }, 'Apply brand kit'),
    openDesign: (d, current) => {
      change(null, () => d, current.name ? `Open "${current.name}"` : 'Open design')
      set({ current, selected: null })
    },
    setCurrent: current => set({ current }),
    setKit: kit => set({ kit }),
    set: (k, v) => {
      change(`style:${k}`, ({ style }) => {
        if (style[k] === v) return null
        const next = { ...style, [k]: v }
        // Headline line 2 follows the brand name until the user types their own.
        if (k === 'brand' && style.h2.toUpperCase() === style.brand.toUpperCase()) next.h2 = v as string
        return { style: next }
      }, k === 'layout' ? `Layout: ${LAYOUTS[v as LayoutKey]?.name ?? v}` : nameOf(k))
      if (isHex(v)) set(({ recentColors }) => ({ recentColors: [v.toLowerCase(), ...recentColors.filter(c => c !== v.toLowerCase())].slice(0, 12) }))
    },
    applyFlavor: k => change(null, ({ style }) => ({ style: { ...style, ...flavorFields(k), theme: '' } }), `Flavor: ${FL[k].n}`),
    applyTheme: k => change(null, ({ style }) => {
      const { n: _n, ...colors } = THEMES[k]
      return { style: { ...style, ...colors, theme: k } }
    }, `Theme: ${THEMES[k].n}`),
    setProductType: k => change(null, ({ style }) => {
      const t = PRODUCT_TYPES[k]
      // Food keeps its flavour's fruit; everything else gets decorations that suit it and no water droplets.
      const decor = k === 'food' ? { slice: FL[style.flavor].slice, corner: FL[style.flavor].corner, mint: true } : { slice: t.slice, corner: t.corner, mint: false, droplets: false }
      return { style: { ...style, ...decor, productType: k } }
    }, `Product type: ${PRODUCT_TYPES[k].n}`),
    reset: () => change(null, ({ style }) => ({ style: defaultStyle(style.ratio) }), 'Reset to reference style'),
    // Water droplets suit the sample can, not most photos (a sneaker covered in condensation looks wrong), so a
    // new photo switches them off in the same undo step; they can be switched back on.
    setRaw: raw => change(null, s => (s.raw === raw ? null : raw && !s.raw && s.style.droplets ? { raw, style: { ...s.style, droplets: false } } : { raw }), raw ? 'Product photo' : 'Use sample can'),
    select: selected => set({ selected }),
    setTransform: (id, t) => arrangementChange(`move:${id}`, a => ({ ...a, transforms: { ...a.transforms, [id]: t } }), `Move / resize ${id}`),
    toggleHidden: id => arrangementChange(null, a => ({ ...a, hidden: flip(a.hidden, id) }), `Hide / show ${id}`),
    toggleLocked: id => {
      arrangementChange(null, a => ({ ...a, locked: flip(a.locked, id) }), `Lock / unlock ${id}`)
      set(({ arrangement, selected }) => ({ selected: arrangement.locked[id] && selected === id ? null : selected }))
    },
    setLayerProps: (id, p, name = id) => arrangementChange(`layer:${id}:${p.opacity !== undefined ? 'opacity' : 'blend'}`, a => ({
      ...a,
      opacity: p.opacity !== undefined ? { ...a.opacity, [id]: Math.min(1, Math.max(0, p.opacity)) } : a.opacity,
      blend: p.blend !== undefined ? { ...a.blend, [id]: p.blend } : a.blend,
    }), p.opacity !== undefined ? `Opacity: ${name}` : `Blend mode: ${name}`),
    moveLayer: (id, dir, onPoster) => arrangementChange(null, a => {
      // onPoster is the current stacking order, so swapping within it records the whole order the user sees.
      const i = onPoster.indexOf(id), j = i + dir
      if (i < 0 || j < 0 || j >= onPoster.length) return null
      const order = [...onPoster]
      order[i] = onPoster[j]; order[j] = id
      return { ...a, order }
    }, `Reorder ${id}`),
    resetArrangement: () => {
      arrangementChange(null, () => defaultArrangement(), 'Reset positions and layers')
      set({ selected: null })
    },
    undo: () => set(s => {
      const prev = s.past[s.past.length - 1]
      if (!prev) return {}
      lastKey = null
      const { label, ...state } = prev
      return { ...state, past: s.past.slice(0, -1), future: [{ ...snap(s), label }, ...s.future] }
    }),
    redo: () => set(s => {
      const next = s.future[0]
      if (!next) return {}
      lastKey = null
      const { label, ...state } = next
      return { ...state, past: [...s.past, { ...snap(s), label }], future: s.future.slice(1) }
    }),
    jumpTo: index => {
      const st = () => usePoster.getState()
      while (st().past.length > index && st().past.length > 0) st().undo()
      while (st().past.length < index && st().future.length > 0) st().redo()
    },
  }
})

// Lets the local browser tests reach the live store; Vite drops this from production builds.
if (import.meta.env.DEV) Object.assign(window, { __poster: usePoster, __originalOf: originalOf })
