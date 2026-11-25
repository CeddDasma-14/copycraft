import { create } from 'zustand'
import { defaultArrangement, type Arrangement, type Transform } from './engine/layout'
import { defaultStyle, flavorFields, type FlavorKey, type Style } from './engine/presets'

/** Everything undo/redo restores. The photo is kept by reference, so snapshots stay cheap. */
interface Snapshot { style: Style; arrangement: Arrangement; raw: HTMLImageElement | null }

interface PosterState extends Snapshot {
  selected: string | null
  past: Snapshot[]
  future: Snapshot[]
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
const snap = (s: Snapshot): Snapshot => ({ style: s.style, arrangement: s.arrangement, raw: s.raw })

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
    selected: null,
    past: [],
    future: [],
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
      const i = onPoster.indexOf(id), other = onPoster[i + dir]
      if (i < 0 || !other) return null
      const order = [...a.order], p = order.indexOf(id), q = order.indexOf(other)
      if (p < 0 || q < 0) return null
      order[p] = other; order[q] = id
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
