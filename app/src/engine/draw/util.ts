import { fontSpec } from '../presets'

export type Ctx = CanvasRenderingContext2D

export const hex = (h: string): number[] => {
  h = h.replace('#', '')
  if (h.length === 3) h = [...h].map(c => c + c).join('')
  return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16))
}

export const mix = (a: string, b: string, t: number) => {
  const A = hex(a), B = hex(b)
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`
}

// Seeded random (mulberry32): same seed, same droplets and pulp lines every render.
export const rng = (s: number) => () => {
  s = s + 0x6D2B79F5 | 0
  let t = Math.imul(s ^ s >>> 15, 1 | s)
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
  return ((t ^ t >>> 14) >>> 0) / 4294967296
}

export const fnt = (font: string, px: number) => {
  const [w, f] = fontSpec(font)
  return `${w} ${px}px ${f}, Impact, 'Arial Narrow', sans-serif`
}

export const circ = (c: Ctx, x: number, y: number, r: number) => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill() }

export function rr(c: Ctx, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r)
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath()
}

export function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const cv = document.createElement('canvas')
  cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h))
  return cv
}

export function ctx(cv: HTMLCanvasElement): Ctx {
  const c = cv.getContext('2d')
  if (!c) throw new Error('This browser could not create a 2D canvas')
  return c
}

/**
 * Stretches text to fill the box exactly, or (uniform) scales it evenly to fit, centred or left-aligned.
 * Text is upper-cased unless `upper` is false.
 */
export function fitText(c: Ctx, text: string, x: number, y: number, w: number, h: number, fill: string, font: string,
  uniform = false, upper = true, align: 'center' | 'left' = 'center') {
  const t = upper ? String(text || '').toUpperCase() : String(text || '')
  if (!t.trim()) return
  c.save(); c.font = fnt(font, 100); c.textAlign = 'left'; c.textBaseline = 'alphabetic'
  const m = c.measureText(t), L = m.actualBoundingBoxLeft || 0, asc = m.actualBoundingBoxAscent || 72, des = m.actualBoundingBoxDescent || 0
  const tw = (m.actualBoundingBoxRight + L) || m.width
  let sx = w / tw, sy = h / (asc + des)
  if (uniform) { const s = Math.min(sx, sy); x += align === 'left' ? 0 : (w - tw * s) / 2; y += (h - (asc + des) * s) / 2; sx = sy = s }
  c.translate(x, y); c.scale(sx, sy); c.fillStyle = fill; c.fillText(t, L, asc); c.restore()
}

export const FILTER = (() => {
  try {
    const t = makeCanvas(1, 1).getContext('2d')
    if (!t) return false
    t.filter = 'blur(2px)'
    return t.filter === 'blur(2px)'
  } catch { return false }
})()
