import { ctx, makeCanvas, type Ctx } from './util'

/** A mint sprig (3 leaves) drawn centered on its own canvas. The drop shadow is applied by the layer. */
export function mintCanvas(L: number): HTMLCanvasElement {
  const Z = Math.ceil(L * 2.2), cv = makeCanvas(Z, Z), c = ctx(cv)
  c.translate(Z / 2, Z / 2)
  for (const [a, s] of [[-.5, 1], [.15, .85], [.75, .7]]) leaf(c, L * s, a)
  return cv
}

function leaf(c: Ctx, L: number, a: number) {
  c.save(); c.rotate(a)
  const g = c.createLinearGradient(0, -L * .3, 0, L * .3)
  g.addColorStop(0, '#6fd05a'); g.addColorStop(1, '#2e7a28'); c.fillStyle = g
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(L * .45, -L * .36, L, 0); c.quadraticCurveTo(L * .45, L * .36, 0, 0); c.fill()
  c.strokeStyle = 'rgba(220,255,200,.5)'; c.lineWidth = L * .02; c.beginPath(); c.moveTo(0, 0); c.lineTo(L * .95, 0)
  for (let i = 1; i < 5; i++) {
    const px = L * i / 5.5
    c.moveTo(px, 0); c.lineTo(px + L * .1, -L * .1); c.moveTo(px, 0); c.lineTo(px + L * .1, L * .1)
  }
  c.stroke(); c.restore()
}
