import { create } from 'zustand'
import { defaultArrangement, type Arrangement, type Extra, type Transform } from './engine/layout'
import { defaultStyle, flavorFields, type FlavorKey, type LayoutKey, type Style } from './engine/presets'
import type { BrandKit } from './engine/storage'

/** Everything undo/redo restores. Images are kept by reference, so snapshots stay cheap. */
export interface Snapshot { style: Style; arrangement: Arrangement; raw: HTMLImageElement | null; logo: HTMLImageElement | null; extras: Extra[] }

interface PosterState extends Snapshot {
  selected: string | null
  past: Snapshot[]
  future: Snapshot[]
  /** The saved design currently open, if any (not part of undo). */
  current: { id: string; name: string } | null
  kit: BrandKit | null
  setLogo: (im: HTMLImageElement | null) => void
  /** Replaces the product photo with its AI cut-out and turns off the simple white removal (one undo step). */
  setCutout: (im: HTMLImageElement) => void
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
  patchStyle: (patch: Partial<Style>) => void
  /** Applies brand kit fields (and its logo) as one undo step. */
  applyKit: (patch: Partial<Style>, logo: HTMLImageElement | null) => void
  /** Replaces the whole poster with a saved design, as one undo step. */
  openDesign: (d: Snapshot, current: { id: string; name: string }) => void
  setCurrent: (c: { id: string; name: string } | null) => void
  setKit: (k: BrandKit | null) => void
  set: <K extends keyof Style>(k: K, v: Style[K]) => void
  applyFlavor: (k: FlavorKey) => void
  reset: () => void
  setRaw: (im: HTMLImageElement | null) => void
  select: (id: string | null) => void
  setTransform: (id: string, t: Transform) => void
  toggleHidden: (id: string) => void
  toggleLocked: (id: string) => void
  /** Swaps a layer with its neighbour among the layers currently on the poster (dir 1 = forward). */
  moveLayer: (id: string, dir: 1 | -1, onPoster: string[]) => void
  resetArrangement: () => void
  undo: () => void
  redo: () => void
}

const HISTORY_LIMIT = 100
const MERGE_MS = 1000

const flip = (m: Record<string, boolean>, id: string) => ({ ...m, [id]: !m[id] })
const snap = (s: Snapshot): Snapshot => ({ style: s.style, arrangement: s.arrangement, raw: s.raw, logo: s.logo, extras: s.extras })

export const usePoster = create<PosterState>(set => {
  let lastKey: string | null = null, lastAt = 0

  /**
   * Applies a change and saves the state before it for undo.
   * Repeated changes to the same thing within a second (typing, dragging a slider) merge into one undo step;
   * a null key never merges. Returning null from `next` means nothing changed.
   */
  const change = (key: string | null, next: (s: PosterState) => Partial<Snapshot> | null) => set(s => {
    const patch = next(s)
    if (!patch) return {}
    // A new layout has different layers, so moves made on the old one no longer apply.
    if (patch.style && patch.style.layout !== s.style.layout && !patch.arrangement) patch.arrangement = defaultArrangement()
    const now = Date.now(), merge = key !== null && key === lastKey && now - lastAt < MERGE_MS
    lastKey = key; lastAt = now
    return { ...patch, past: merge ? s.past : [...s.past, snap(s)].slice(-HISTORY_LIMIT), future: [] }
  })
  const arrangementChange = (key: string | null, f: (a: Arrangement) => Arrangement | null) =>
    change(key, ({ arrangement }) => { const a = f(arrangement); return a && { arrangement: a } })

  return {
    style: defaultStyle(),
    arrangement: defaultArrangement(),
    raw: null,
    logo: null,
    extras: [],
    fontNames: [],
    suggested: [],
    setSuggested: suggested => set({ suggested }),
    selected: null,
    past: [],
    future: [],
    current: null,
    kit: null,
    setLogo: logo => change(null, s => (s.logo === logo ? null : { logo, style: { ...s.style, markLogo: !!logo } })),
    setCutout: raw => change(null, s => ({ raw, style: { ...s.style, rmbg: false } })),
    addExtra: image => {
      const id = `extra-${crypto.randomUUID().slice(0, 8)}`
      change(null, s => ({ extras: [...s.extras, { id, image, w: .3 }] }))
      set({ selected: id })
    },
    removeExtra: id => {
      change(null, s => (s.extras.some(e => e.id === id) ? { extras: s.extras.filter(e => e.id !== id) } : null))
      set(({ selected }) => ({ selected: selected === id ? null : selected }))
    },
    addFonts: names => set(({ fontNames }) => ({ fontNames: [...new Set([...fontNames, ...names])] })),
    patchStyle: patch => change(null, ({ style }) => ({ style: { ...style, ...patch } })),
    applyKit: (patch, logo) => change(null, ({ style }) => {
      const next = { ...style, ...patch }
      if (patch.brand && style.h2.toUpperCase() === style.brand.toUpperCase()) next.h2 = patch.brand
      return { style: next, logo }
    }),
    openDesign: (d, current) => {
      change(null, () => d)
      set({ current, selected: null })
    },
    setCurrent: current => set({ current }),
    setKit: kit => set({ kit }),
    set: (k, v) => change(`style:${k}`, ({ style }) => {
      if (style[k] === v) return null
      const next = { ...style, [k]: v }
      // Headline line 2 follows the brand name until the user types their own.
      if (k === 'brand' && style.h2.toUpperCase() === style.brand.toUpperCase()) next.h2 = v as string
      return { style: next }
    }),
    applyFlavor: k => change(null, ({ style }) => ({ style: { ...style, ...flavorFields(k) } })),
    reset: () => change(null, ({ style }) => ({ style: defaultStyle(style.ratio) })),
    setRaw: raw => change(null, s => (s.raw === raw ? null : { raw })),
    select: selected => set({ selected }),
    setTransform: (id, t) => arrangementChange(`move:${id}`, a => ({ ...a, transforms: { ...a.transforms, [id]: t } })),
    toggleHidden: id => arrangementChange(null, a => ({ ...a, hidden: flip(a.hidden, id) })),
    toggleLocked: id => {
      arrangementChange(null, a => ({ ...a, locked: flip(a.locked, id) }))
      set(({ arrangement, selected }) => ({ selected: arrangement.locked[id] && selected === id ? null : selected }))
    },
    moveLayer: (id, dir, onPoster) => arrangementChange(null, a => {
      // onPoster is the current stacking order, so swapping within it records the whole order the user sees.
      const i = onPoster.indexOf(id), j = i + dir
      if (i < 0 || j < 0 || j >= onPoster.length) return null
      const order = [...onPoster]
      order[i] = onPoster[j]; order[j] = id
      return { ...a, order }
    }),
    resetArrangement: () => {
      arrangementChange(null, () => defaultArrangement())
      set({ selected: null })
    },
    undo: () => set(s => {
      const prev = s.past[s.past.length - 1]
      if (!prev) return {}
      lastKey = null
      return { ...prev, past: s.past.slice(0, -1), future: [snap(s), ...s.future] }
    }),
    redo: () => set(s => {
      const next = s.future[0]
      if (!next) return {}
      lastKey = null
      return { ...next, past: [...s.past, snap(s)], future: s.future.slice(1) }
    }),
  }
})

// Lets the local browser tests reach the live store; Vite drops this from production builds.
if (import.meta.env.DEV) Object.assign(window, { __poster: usePoster })
