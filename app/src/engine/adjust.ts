import { ctx, hex, makeCanvas } from './draw/util'
import type { Style } from './presets'

/** The product-photo colour settings (all neutral = photo unchanged). */
export type ProductAdjust = Pick<Style, 'pColorOn' | 'pColor' | 'pStrength' | 'pHue' | 'pSat' | 'pBright' | 'pContrast'>

export const NEUTRAL_ADJUST: ProductAdjust = { pColorOn: false, pColor: '#d6334a', pStrength: 85, pHue: 0, pSat: 0, pBright: 0, pContrast: 0 }

export const isNeutral = (a: ProductAdjust) => !a.pColorOn && !a.pHue && !a.pSat && !a.pBright && !a.pContrast

/** 3×3 colour matrix for a hue rotation (degrees) followed by a saturation factor (same maths as CSS filters). */
function hueSatMatrix(deg: number, s: number): number[] {
  const t = deg * Math.PI / 180, c = Math.cos(t), n = Math.sin(t)
  const H = [
    .213 + c * .787 - n * .213, .715 - c * .715 - n * .715, .072 - c * .072 + n * .928,
    .213 - c * .213 + n * .143, .715 + c * .285 + n * .140, .072 - c * .072 - n * .283,
    .213 - c * .213 - n * .787, .715 - c * .715 + n * .715, .072 + c * .928 + n * .072,
  ]
  const S = [
    .213 + .787 * s, .715 - .715 * s, .072 - .072 * s,
    .213 - .213 * s, .715 + .285 * s, .072 - .072 * s,
    .213 - .213 * s, .715 - .715 * s, .072 + .928 * s,
  ]
  const M: number[] = []
  for (let r = 0; r < 3; r++) for (let col = 0; col < 3; col++) M.push(S[r * 3] * H[col] + S[r * 3 + 1] * H[3 + col] + S[r * 3 + 2] * H[6 + col])
  return M
}

/**
 * Recolours the product photo. Colorize maps the product's own light-to-dark range onto the chosen colour
 * (deep shade → colour → light tint), so even a white product takes the colour while keeping its shading.
 * Hue, saturation, brightness and contrast then apply on top. Transparent pixels are left alone.
 */
export function adjustProduct(src: HTMLCanvasElement, a: ProductAdjust): HTMLCanvasElement {
  const w = src.width, h = src.height, out = makeCanvas(w, h), c = ctx(out)
  c.drawImage(src, 0, 0)
  const img = c.getImageData(0, 0, w, h), d = img.data
  const lum = (i: number) => (.2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2]) / 255

  // The product's own brightness range (2nd–98th percentile of visible pixels), used to spread the colour.
  let lo = 0, hi = 1
  if (a.pColorOn) {
    const hist = new Uint32Array(256)
    let count = 0
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { hist[Math.round(lum(i) * 255)]++; count++ }
    let acc = 0, l = -1, u = 255
    for (let v = 0; v < 256; v++) {
      acc += hist[v]
      if (l < 0 && acc >= count * .02) l = v
      if (acc >= count * .98) { u = v; break }
    }
    lo = Math.max(0, l) / 255; hi = Math.max(lo + .05, u / 255)
  }

  const [cr, cg, cb] = hex(a.pColor).map(v => v / 255), k = a.pStrength / 100
  const M = hueSatMatrix(a.pHue, 1 + a.pSat / 100), br = 1 + a.pBright / 100, ct = 1 + a.pContrast / 100
  const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue
    let r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255
    if (a.pColorOn) {
      const t = clamp((lum(i) - lo) / (hi - lo))
      let tr: number, tg: number, tb: number
      if (t < .5) { const f = .22 + .78 * (t * 2); tr = cr * f; tg = cg * f; tb = cb * f }
      else { const f = (t - .5) * 2 * .88; tr = cr + (1 - cr) * f; tg = cg + (1 - cg) * f; tb = cb + (1 - cb) * f }
      r += (tr - r) * k; g += (tg - g) * k; b += (tb - b) * k
    }
    const nr = M[0] * r + M[1] * g + M[2] * b, ng = M[3] * r + M[4] * g + M[5] * b, nb = M[6] * r + M[7] * g + M[8] * b
    d[i] = clamp((nr * br - .5) * ct + .5) * 255
    d[i + 1] = clamp((ng * br - .5) * ct + .5) * 255
    d[i + 2] = clamp((nb * br - .5) * ct + .5) * 255
  }
  c.putImageData(img, 0, 0)
  return out
}
