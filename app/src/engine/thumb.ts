import { arrange, buildPoster, OUTPUT_W, type Arrangement, type Extra } from './layout'
import type { Style } from './presets'
import { ctx, makeCanvas } from './draw/util'

/**
 * Draws a small preview of a poster without Konva (used by Explore). Built at a low resolution,
 * so it is quick; shadows behave like Konva's (offsets ignore rotation).
 */
export function renderThumb(S: Style, product: HTMLCanvasElement | null, logo: HTMLImageElement | null,
  width: number, arrangement?: Arrangement, extras: Extra[] = []): HTMLCanvasElement {
  const p = buildPoster(S, product, logo, width / OUTPUT_W, extras)
  const cv = makeCanvas(p.W, p.H), c = ctx(cv)
  const placed = arrangement ? arrange(p, arrangement) : arrange(p, { transforms: {}, order: [], hidden: {}, locked: {} })
  for (const el of placed) {
    if (el.hidden) continue
    c.save()
    c.globalAlpha = el.opacity; c.globalCompositeOperation = el.blend
    c.translate(el.x, el.y); c.rotate(el.rotation * Math.PI / 180); c.scale(el.scaleX, el.scaleY)
    if (el.shadow) { c.shadowColor = el.shadow.color; c.shadowBlur = el.shadow.blur; c.shadowOffsetX = el.shadow.x; c.shadowOffsetY = el.shadow.y }
    c.drawImage(el.image, -el.offsetX, -el.offsetY, el.width ?? el.image.width, el.height ?? el.image.height)
    c.restore()
  }
  return cv
}
