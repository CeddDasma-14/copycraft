import { create } from 'zustand'
import { defaultArrangement, type Arrangement, type Transform } from './engine/layout'
import { defaultStyle, flavorFields, type FlavorKey, type Style } from './engine/presets'

interface PosterState {
  style: Style
  arrangement: Arrangement
  raw: HTMLImageElement | null
  selected: string | null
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
}

const flip = (m: Record<string, boolean>, id: string) => ({ ...m, [id]: !m[id] })

export const usePoster = create<PosterState>(set => ({
  style: defaultStyle(),
  arrangement: defaultArrangement(),
  raw: null,
  selected: null,
  set: (k, v) => set(({ style }) => {
    const next = { ...style, [k]: v }
    // Headline line 2 follows the brand name until the user types their own.
    if (k === 'brand' && style.h2.toUpperCase() === style.brand.toUpperCase()) next.h2 = v as string
    return { style: next }
  }),
  applyFlavor: k => set(({ style }) => ({ style: { ...style, ...flavorFields(k) } })),
  reset: () => set(({ style }) => ({ style: defaultStyle(style.ratio) })),
  setRaw: raw => set({ raw }),
  select: selected => set({ selected }),
  setTransform: (id, t) => set(({ arrangement: a }) => ({ arrangement: { ...a, transforms: { ...a.transforms, [id]: t } } })),
  toggleHidden: id => set(({ arrangement: a }) => ({ arrangement: { ...a, hidden: flip(a.hidden, id) } })),
  toggleLocked: id => set(({ arrangement: a, selected }) => ({
    arrangement: { ...a, locked: flip(a.locked, id) },
    selected: !a.locked[id] && selected === id ? null : selected,
  })),
  moveLayer: (id, dir, onPoster) => set(({ arrangement: a }) => {
    const i = onPoster.indexOf(id), other = onPoster[i + dir]
    if (i < 0 || !other) return {}
    const order = [...a.order], p = order.indexOf(id), q = order.indexOf(other)
    if (p < 0 || q < 0) return {}
    order[p] = other; order[q] = id
    return { arrangement: { ...a, order } }
  }),
  resetArrangement: () => set({ arrangement: defaultArrangement(), selected: null }),
}))
