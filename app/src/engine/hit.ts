import type { Context } from 'konva/lib/Context'
import type { Shape } from 'konva/lib/Shape'
import { hex } from './draw/util'

const masks = new WeakMap<HTMLCanvasElement, { key: string; cv: HTMLCanvasElement }>()

/**
 * Click maps are kept at about a third of the drawing resolution: still finer than the poster is ever shown,
 * and small enough that redrawing Konva's (CPU-side) hit canvas stays fast.
 */
const MASK_SCALE = .35

/**
 * Konva finds what was clicked by painting each shape in its own colour on a hidden canvas.
 * Images default to their whole rectangle; this paints only the visible pixels instead,
 * so a click on the empty corner of a fruit's canvas reaches the layer underneath.
 */
export function hitVisiblePixels(context: Context, shape: Shape, image: HTMLCanvasElement) {
  const w = shape.width(), h = shape.height()
  let m = masks.get(image)
  if (!m || m.key !== shape.colorKey) {
    const cv = document.createElement('canvas')
    cv.width = Math.max(1, Math.ceil(w * MASK_SCALE)); cv.height = Math.max(1, Math.ceil(h * MASK_SCALE))
    // CPU-backed like Konva's hit canvas, so drawing it there needs no copy back from the GPU.
    const c = cv.getContext('2d', { willReadFrequently: true })
    if (!c) return
    c.drawImage(image, 0, 0, cv.width, cv.height)
    const d = c.getImageData(0, 0, cv.width, cv.height), a = d.data, [r, g, b] = hex(shape.colorKey)
    for (let i = 0; i < a.length; i += 4) {
      if (a[i + 3] > 40) { a[i] = r; a[i + 1] = g; a[i + 2] = b; a[i + 3] = 255 } else a[i + 3] = 0
    }
    c.putImageData(d, 0, 0)
    m = { key: shape.colorKey, cv }
    masks.set(image, m)
  }
  context.drawImage(m.cv, 0, 0, w, h)
}
