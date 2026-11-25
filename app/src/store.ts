import { create } from 'zustand'
import { defaultStyle, flavorFields, type FlavorKey, type Style } from './engine/presets'

interface PosterState {
  style: Style
  raw: HTMLImageElement | null
  set: <K extends keyof Style>(k: K, v: Style[K]) => void
  applyFlavor: (k: FlavorKey) => void
  reset: () => void
  setRaw: (im: HTMLImageElement | null) => void
}

export const usePoster = create<PosterState>(set => ({
  style: defaultStyle(),
  raw: null,
  set: (k, v) => set(({ style }) => {
    const next = { ...style, [k]: v }
    // Headline line 2 follows the brand name until the user types their own.
    if (k === 'brand' && style.h2.toUpperCase() === style.brand.toUpperCase()) next.h2 = v as string
    return { style: next }
  }),
  applyFlavor: k => set(({ style }) => ({ style: { ...style, ...flavorFields(k) } })),
  reset: () => set(({ style }) => ({ style: defaultStyle(style.ratio) })),
  setRaw: raw => set({ raw }),
}))
