import { bodyFont, type Style } from '../presets'
import { circ, ctx, fitText, makeCanvas, mix, rng, rr, type Ctx } from './util'

/** The product layer: uploaded cut-out (or the sample can) with condensation droplets on top. */
export function productCanvas(S: Style, product: HTMLCanvasElement | null, pH: number, W: number): HTMLCanvasElement {
  let h = pH, w = product ? h * product.width / product.height : h * .56
  if (w > W * .62) { h *= W * .62 / w; w = W * .62 }
  const L = makeCanvas(Math.ceil(w) + 8, Math.ceil(h) + 8), c = ctx(L)
  c.translate(L.width / 2, L.height / 2)
  if (product) c.drawImage(product, -w / 2, -h / 2, w, h); else if (S.sample) can(c, w, h, S); else placeholder(c, w, h, S)
  if (S.droplets) { c.globalCompositeOperation = 'source-atop'; drops(c, w, h, W / 1080) }
  return L
}

/** A dashed "your product here" box, shown after Start fresh until a photo is added. */
function placeholder(c: Ctx, w: number, h: number, S: Style) {
  rr(c, -w / 2 + 4, -h / 2 + 4, w - 8, h - 8, w * .08)
  c.fillStyle = mix(S.bg, '#ffffff', .6); c.fill()
  c.setLineDash([w * .06, w * .04]); c.lineWidth = Math.max(2, w * .016); c.strokeStyle = mix(S.head, '#ffffff', .35); c.stroke(); c.setLineDash([])
  c.fillStyle = mix(S.head, '#ffffff', .4); c.textAlign = 'center'; c.textBaseline = 'middle'
  c.font = bodyFont(S.bodyFont, w * .13, 700)
  c.fillText('YOUR', 0, -w * .09); c.fillText('PRODUCT', 0, w * .09)
}

function can(c: Ctx, w: number, h: number, S: Style) {
  const t = -h / 2, b = h / 2, P = new Path2D()
  P.moveTo(-.43 * w, t + .03 * h); P.lineTo(.43 * w, t + .03 * h); P.lineTo(.5 * w, t + .1 * h); P.lineTo(.5 * w, b - .07 * h)
  P.lineTo(.44 * w, b - .012 * h); P.lineTo(-.44 * w, b - .012 * h); P.lineTo(-.5 * w, b - .07 * h); P.lineTo(-.5 * w, t + .1 * h); P.closePath()
  const sil = c.createLinearGradient(-w / 2, 0, w / 2, 0)
  for (const [k, o] of [['#7d838a', 0], ['#e9ecef', .3], ['#ffffff', .38], ['#aeb4ba', .6], ['#5f656b', 1]] as const) sil.addColorStop(o, k)
  c.fillStyle = sil; c.fill(P); c.save(); c.clip(P)
  const g = c.createLinearGradient(0, t, 0, b)
  g.addColorStop(0, S.canTop); g.addColorStop(.35, S.canTop); g.addColorStop(.78, S.canBot); g.addColorStop(1, S.canBot)
  c.fillStyle = g; c.fillRect(-w / 2, t + .1 * h, w, h * .83)
  c.save(); c.translate(0, h * .02); c.rotate(-.14)
  const lw = w * .95, lh = h * .2
  rr(c, -lw / 2, -lh / 2, lw, lh, lh * .28); c.fillStyle = '#ffffff'; c.fill(); c.lineWidth = w * .025; c.strokeStyle = mix(S.canTop, '#000000', .2); c.stroke()
  fitText(c, S.brand, -lw * .42, -lh * .36, lw * .84, lh * .72, S.canTop, S.font, true); c.restore()
  c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.font = `700 ${w * .075}px Inter, sans-serif`; c.fillText(String(S.flavorName).toUpperCase(), 0, h * .25)
  const sh = c.createLinearGradient(-w / 2, 0, w / 2, 0)
  for (const [k, o] of [['rgba(0,0,0,.45)', 0], ['rgba(0,0,0,0)', .18], ['rgba(255,255,255,.38)', .3], ['rgba(255,255,255,0)', .42], ['rgba(0,0,0,0)', .68], ['rgba(0,0,0,.5)', 1]] as const) sh.addColorStop(o, k)
  c.fillStyle = sh; c.fillRect(-w / 2, t, w, h); c.restore()
  c.fillStyle = sil; c.beginPath(); c.ellipse(0, t + .03 * h, .43 * w, .028 * h, 0, 0, Math.PI * 2); c.fill()
  c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(0, t + .034 * h, .35 * w, .019 * h, 0, 0, Math.PI * 2); c.fill()
}

function drops(c: Ctx, w: number, h: number, u: number) {
  // Droplet count follows the can's area at 1080 px scale, so it stays the same at any drawing resolution.
  const r = rng(7), n = Math.round(w * h / 900 / (u * u))
  for (let i = 0; i < n; i++) {
    const x = (r() - .5) * w, y = (r() - .5) * h, s = (.6 + Math.pow(r(), 3) * 5.5) * u * 1.4
    c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.ellipse(x, y, s, s * 1.1, 0, 0, Math.PI * 2); c.fill()
    c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(x + s * .15, y + s * .35, s * .9, s * .6, 0, 0, Math.PI); c.fill()
    c.fillStyle = 'rgba(255,255,255,.9)'; circ(c, x - s * .35, y - s * .4, s * .28)
  }
}
