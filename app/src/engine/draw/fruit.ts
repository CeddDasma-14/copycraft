import { FR, type CitrusColors, type Fruit, type FruitKey } from '../presets'
import { FILTER, circ, ctx, makeCanvas, mix, rng, type Ctx } from './util'

export type FruitMode = 'cut' | 'round'

const isCitrus = (f: Fruit): f is Fruit & CitrusColors => !!(f.rind && f.pith && f.flesh && f.light)

/** A fruit drawn centered on its own canvas (2.5 × radius square). */
export function fruitCanvas(k: FruitKey, mode: FruitMode, r: number): HTMLCanvasElement {
  const Z = Math.ceil(r * 2.5), sp = makeCanvas(Z, Z), p = ctx(sp)
  p.translate(Z / 2, Z / 2)
  fruit(p, k, mode, r)
  return sp
}

/** Soft focus for the oversized corner fruit; falls back to downscaling where canvas filters are missing. */
export function blurCanvas(sp: HTMLCanvasElement, px: number): HTMLCanvasElement {
  const out = makeCanvas(sp.width, sp.height), o = ctx(out)
  if (FILTER) { o.filter = `blur(${px}px)`; o.drawImage(sp, 0, 0); return out }
  const sm = makeCanvas(Math.round(sp.width / 7), Math.round(sp.height / 7)), s2 = ctx(sm)
  s2.imageSmoothingQuality = 'high'; s2.drawImage(sp, 0, 0, sm.width, sm.height)
  o.imageSmoothingQuality = 'high'; o.drawImage(sm, 0, 0, out.width, out.height)
  return out
}

function fruit(p: Ctx, k: FruitKey, mode: FruitMode, r: number) {
  if (k === 'strawberry') return berry(p, r, mode === 'cut')
  if (k === 'grape') return mode === 'cut' ? cluster(p, r) : grape(p, 0, 0, r)
  const f: Fruit = FR[k]
  if (!isCitrus(f)) return
  if (mode === 'cut') {
    p.translate(0, -r * .42); p.save(); p.beginPath(); p.rect(-r * 1.2, 0, r * 2.4, r * 1.3); p.clip(); citrus(p, r, f); p.restore()
    p.fillStyle = 'rgba(255,255,255,.35)'; p.fillRect(-r * .9, -r * .01, r * 1.8, r * .03)
  } else citrus(p, r, f)
}

function citrus(p: Ctx, r: number, f: CitrusColors) {
  const rg = p.createRadialGradient(0, 0, r * .85, 0, 0, r)
  rg.addColorStop(0, f.rind); rg.addColorStop(1, mix(f.rind, '#000000', .18)); p.fillStyle = rg; circ(p, 0, 0, r)
  p.fillStyle = f.pith; circ(p, 0, 0, r * .9)
  const n = 10
  for (let i = 0; i < n; i++) {
    const a0 = i / n * Math.PI * 2 + .045, a1 = (i + 1) / n * Math.PI * 2 - .045, am = (a0 + a1) / 2
    const g = p.createRadialGradient(0, 0, r * .1, 0, 0, r * .84)
    g.addColorStop(0, f.light); g.addColorStop(1, f.flesh); p.fillStyle = g
    p.beginPath(); p.moveTo(Math.cos(am) * r * .1, Math.sin(am) * r * .1); p.arc(0, 0, r * .84, a0, a1); p.closePath(); p.fill()
  }
  const R = rng(3)
  p.strokeStyle = 'rgba(255,255,255,.35)'; p.lineWidth = r * .014; p.lineCap = 'round'; p.beginPath()
  for (let i = 0; i < 160; i++) {
    const a = R() * Math.PI * 2, d = r * (.18 + R() * .6), l = r * (.03 + R() * .06)
    p.moveTo(Math.cos(a) * d, Math.sin(a) * d); p.lineTo(Math.cos(a) * (d + l), Math.sin(a) * (d + l))
  }
  p.stroke()
  p.fillStyle = f.pith; circ(p, 0, 0, r * .08)
  const gl = p.createRadialGradient(-r * .35, -r * .35, 0, -r * .35, -r * .35, r * .9)
  gl.addColorStop(0, 'rgba(255,255,255,.3)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); p.fillStyle = gl; circ(p, 0, 0, r)
}

function berry(p: Ctx, r: number, cut: boolean) {
  const P = new Path2D()
  P.moveTo(0, -.7 * r); P.bezierCurveTo(.95 * r, -1.05 * r, 1.05 * r, 0, 0, r); P.bezierCurveTo(-1.05 * r, 0, -.95 * r, -1.05 * r, 0, -.7 * r)
  if (cut) {
    p.fillStyle = '#d81f3c'; p.fill(P)
    p.save(); p.translate(0, r * .06); p.scale(.78, .8); p.fillStyle = '#ff8a98'; p.fill(P); p.restore()
    p.save(); p.translate(0, r * .12); p.scale(.3, .6); p.fillStyle = '#ffe6ea'; p.fill(P); p.restore()
  } else {
    const g = p.createRadialGradient(-.3 * r, -.3 * r, r * .1, 0, 0, r * 1.1)
    g.addColorStop(0, '#ff6b7c'); g.addColorStop(1, '#b3102b'); p.fillStyle = g; p.fill(P)
    const T = p.getTransform(), R = rng(11)
    p.fillStyle = '#ffe27a'
    for (let i = 0; i < 90; i++) {
      const x = (R() - .5) * 1.9 * r, y = (R() - .5) * 1.9 * r
      if (p.isPointInPath(P, T.a * x + T.c * y + T.e, T.b * x + T.d * y + T.f)) { p.beginPath(); p.ellipse(x, y, r * .025, r * .04, 0, 0, Math.PI * 2); p.fill() }
    }
  }
  p.fillStyle = '#3c9a2f'
  for (let i = 0; i < 6; i++) {
    p.save(); p.translate(0, -.74 * r); p.rotate(Math.PI + i * Math.PI / 5 - Math.PI / 2)
    p.beginPath(); p.ellipse(r * .2, 0, r * .22, r * .07, 0, 0, Math.PI * 2); p.fill(); p.restore()
  }
}

function grape(p: Ctx, x: number, y: number, r: number) {
  const g = p.createRadialGradient(x - .35 * r, y - .35 * r, r * .05, x, y, r)
  g.addColorStop(0, '#b78ae6'); g.addColorStop(1, '#3a1263'); p.fillStyle = g; circ(p, x, y, r)
  p.fillStyle = 'rgba(255,255,255,.35)'; p.beginPath(); p.ellipse(x - .38 * r, y - .4 * r, r * .18, r * .1, -.6, 0, Math.PI * 2); p.fill()
}

function cluster(p: Ctx, r: number) {
  p.strokeStyle = '#6b4a2a'; p.lineWidth = r * .06; p.beginPath(); p.moveTo(0, -.6 * r); p.lineTo(.12 * r, -.95 * r); p.stroke()
  for (const [x, y] of [[-.36, -.4], [0, -.42], [.36, -.4], [-.18, -.05], [.18, -.05], [0, .3]]) grape(p, x * r, y * r, r * .24)
}
