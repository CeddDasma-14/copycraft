import type { Style } from '../presets'
import { ctx, hex, makeCanvas } from './util'

export type TextFx = Pick<Style, 'fxOutline' | 'fxOutlineColor' | 'fxShadow' | 'fxShadowColor' | 'fxGlow' | 'fxGlowColor' | 'fxGradient' | 'fxGradColor'>

export const hasFx = (f: TextFx) => f.fxOutline > 0 || f.fxShadow !== 'none' || f.fxGlow > 0 || f.fxGradient

/** How far the effects reach beyond the letters (so the text canvas leaves room for them), in canvas pixels. */
export function fxReach(f: TextFx, u: number): number {
  const shadow = { none: 0, soft: 34, hard: 14, long: 30 }[f.fxShadow]
  return Math.ceil((f.fxOutline + f.fxGlow * 1.6 + shadow) * u)
}

const rgba = (h: string, a: number) => { const [r, g, b] = hex(h); return `rgba(${r},${g},${b},${a})` }

/** The text's shape filled with one colour. */
function tint(src: HTMLCanvasElement, color: string): HTMLCanvasElement {
  const t = makeCanvas(src.width, src.height), c = ctx(t)
  c.drawImage(src, 0, 0)
  c.globalCompositeOperation = 'source-in'; c.fillStyle = color; c.fillRect(0, 0, t.width, t.height)
  return t
}

/**
 * Grows a shape by r pixels in every direction (an even outline, even on stretched letters).
 * A fixed 36 stamps (an outer ring of 24 plus an inner ring of 12) keep it round and quick at any width.
 */
function grow(src: HTMLCanvasElement, r: number): HTMLCanvasElement {
  const o = makeCanvas(src.width, src.height), c = ctx(o)
  for (const [radius, steps] of [[r, 24], [r * .5, 12]] as const) {
    for (let i = 0; i < steps; i++) {
      const a = i / steps * Math.PI * 2
      c.drawImage(src, Math.cos(a) * radius, Math.sin(a) * radius)
    }
  }
  c.drawImage(src, 0, 0)
  return o
}

/**
 * Applies headline effects to text already drawn on `text` (with room around it): gradient fill,
 * then glow and shadow behind, an outline around, and the text on top. Returns a new canvas, same size.
 */
export function applyTextFx(text: HTMLCanvasElement, f: TextFx, u: number, top: number, bottom: number, base: string): HTMLCanvasElement {
  let fill = text
  if (f.fxGradient) {
    fill = makeCanvas(text.width, text.height)
    const c = ctx(fill)
    c.drawImage(text, 0, 0)
    c.globalCompositeOperation = 'source-in'
    const g = c.createLinearGradient(0, top, 0, bottom)
    g.addColorStop(0, base); g.addColorStop(1, f.fxGradColor)
    c.fillStyle = g; c.fillRect(0, 0, fill.width, fill.height)
  }
  const out = makeCanvas(text.width, text.height), c = ctx(out)
  const outline = f.fxOutline > 0 ? grow(tint(text, f.fxOutlineColor), f.fxOutline * u) : null
  const body = outline ?? fill // what the glow and shadow follow

  if (f.fxGlow > 0) {
    const glow = tint(body, f.fxGlowColor)
    c.save(); c.shadowColor = f.fxGlowColor; c.shadowBlur = f.fxGlow * u
    c.drawImage(glow, 0, 0); c.drawImage(glow, 0, 0) // twice, for a stronger halo
    c.restore()
  }
  if (f.fxShadow === 'long') {
    const s = tint(body, f.fxShadowColor), n = Math.round(24 * u)
    for (let i = n; i >= 1; i--) c.drawImage(s, i, i)
  } else if (f.fxShadow !== 'none') {
    // Shadow only: draw the shape far off-canvas and let its shadow fall back into place.
    const far = out.width * 2, soft = f.fxShadow === 'soft'
    c.save()
    c.shadowColor = soft ? rgba(f.fxShadowColor, .5) : f.fxShadowColor
    c.shadowBlur = soft ? 20 * u : 0
    c.shadowOffsetX = far + (soft ? 0 : 10 * u); c.shadowOffsetY = soft ? 10 * u : 10 * u
    c.drawImage(body, -far, 0)
    c.restore()
  }
  if (outline) c.drawImage(outline, 0, 0)
  c.drawImage(fill, 0, 0)
  return out
}
