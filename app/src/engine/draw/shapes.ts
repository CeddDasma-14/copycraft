// Decorations for any product: fruit for food and drinks, or code-drawn shapes in the poster's colours.
// Every place that used to draw "a fruit" asks for a decoration here instead.
import { isFruit, type DecorKey, type ShapeKey } from '../presets'
import { fruitCanvas, type FruitMode } from './fruit'
import { ctx, makeCanvas, mix, rng, type Ctx } from './util'

/** `main` paints floating pieces, `soft` the large corner pieces. */
export interface DecorColors { main: string; soft: string }

/** A decoration drawn centred on its own canvas (2.5 × radius square), like fruitCanvas. */
export function decorCanvas(k: DecorKey, mode: FruitMode, r: number, col: DecorColors): HTMLCanvasElement {
  if (isFruit(k)) return fruitCanvas(k, mode, r)
  const Z = Math.ceil(r * 2.5), cv = makeCanvas(Z, Z), c = ctx(cv)
  c.translate(Z / 2, Z / 2)
  shape(c, k, r, mode === 'round' ? col.soft : col.main)
  return cv
}

/** Tiles a decoration across an area (the inside of the torn strip). */
export function decorPattern(c: Ctx, w: number, h: number, k: DecorKey, u: number, col: DecorColors & { fill: string }) {
  const r = 95 * u, fr = decorCanvas(k, 'round', r, { main: col.main, soft: col.main }), R = rng(21)
  c.fillStyle = isFruit(k) ? mix('#f6a21a', '#000000', .1) : col.fill
  c.fillRect(0, 0, w, h)
  const scale = isFruit(k) ? 1 : .6
  for (let y = -r * .4, row = 0; y < h + r; y += r * 1.55, row++) {
    for (let x = (row % 2 ? r * .8 : -r * .1); x < w + r; x += r * 1.7) {
      c.save(); c.translate(x + (R() - .5) * r * .3, y + (R() - .5) * r * .3); c.rotate(R() * Math.PI * 2); c.scale(scale, scale)
      c.drawImage(fr, -fr.width / 2, -fr.height / 2); c.restore()
    }
  }
}

function shape(c: Ctx, k: ShapeKey, r: number, color: string) {
  const light = mix(color, '#ffffff', .55)
  c.fillStyle = color; c.strokeStyle = color; c.lineCap = 'round'; c.lineJoin = 'round'
  switch (k) {
    case 'circles':
      c.beginPath(); c.arc(0, 0, r * .8, 0, Math.PI * 2); c.fill()
      c.fillStyle = light; c.beginPath(); c.arc(r * .78, -r * .72, r * .28, 0, Math.PI * 2); c.fill()
      return
    case 'rings':
      c.lineWidth = r * .2; c.beginPath(); c.arc(0, 0, r * .72, 0, Math.PI * 2); c.stroke()
      c.strokeStyle = light; c.lineWidth = r * .07; c.beginPath(); c.arc(0, 0, r * .4, 0, Math.PI * 2); c.stroke()
      return
    case 'blobs': {
      const R = rng(Math.round(r) + 5), n = 8, pts = Array.from({ length: n }, (_, i) => {
        const a = i / n * Math.PI * 2, d = r * (.72 + R() * .25)
        return [Math.cos(a) * d, Math.sin(a) * d]
      })
      c.beginPath()
      for (let i = 0; i <= n; i++) {
        const [x, y] = pts[i % n], [nx, ny] = pts[(i + 1) % n], mx = (x + nx) / 2, my = (y + ny) / 2
        if (i === 0) c.moveTo(mx, my); else c.quadraticCurveTo(x, y, mx, my)
      }
      c.closePath(); c.fill()
      return
    }
    case 'stars': {
      const star = (x: number, y: number, s: number) => {
        c.beginPath()
        for (let i = 0; i < 8; i++) {
          const a = i * Math.PI / 4 - Math.PI / 2, d = i % 2 ? s * .2 : s
          c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d)
        }
        c.closePath(); c.fill()
      }
      star(0, 0, r); c.fillStyle = light; star(r * .8, -r * .75, r * .32)
      return
    }
    case 'triangles':
      c.lineWidth = r * .18
      c.beginPath(); c.moveTo(0, -r * .75); c.lineTo(r * .7, r * .5); c.lineTo(-r * .7, r * .5); c.closePath(); c.fill(); c.stroke()
      return
    case 'squiggles':
      c.lineWidth = r * .2; c.beginPath()
      for (let x = -r; x <= r; x += r / 24) c.lineTo(x, Math.sin(x / r * Math.PI * 2) * r * .3)
      c.stroke()
      return
    case 'leaves': {
      c.rotate(-.6)
      c.beginPath(); c.moveTo(0, -r); c.bezierCurveTo(r * .75, -r * .45, r * .6, r * .55, 0, r); c.bezierCurveTo(-r * .6, r * .55, -r * .75, -r * .45, 0, -r); c.fill()
      c.strokeStyle = light; c.lineWidth = r * .06; c.beginPath(); c.moveTo(0, -r * .8); c.lineTo(0, r * 1.05); c.stroke()
      for (const t of [-.4, 0, .4]) { c.beginPath(); c.moveTo(0, t * r); c.lineTo(r * .3, t * r - r * .25); c.moveTo(0, t * r); c.lineTo(-r * .3, t * r - r * .25); c.stroke() }
      return
    }
    case 'flowers':
      for (let i = 0; i < 5; i++) {
        c.save(); c.rotate(i * Math.PI * 2 / 5); c.beginPath(); c.ellipse(0, -r * .5, r * .32, r * .5, 0, 0, Math.PI * 2); c.fill(); c.restore()
      }
      c.fillStyle = light; c.beginPath(); c.arc(0, 0, r * .28, 0, Math.PI * 2); c.fill()
      return
    case 'hearts':
      c.beginPath(); c.moveTo(0, r * .8)
      c.bezierCurveTo(-r * 1.1, 0, -r * .7, -r * .95, 0, -r * .4)
      c.bezierCurveTo(r * .7, -r * .95, r * 1.1, 0, 0, r * .8); c.fill()
      return
    case 'bubbles':
      c.fillStyle = 'rgba(255,255,255,.22)'; c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = r * .07
      c.beginPath(); c.arc(0, 0, r * .8, 0, Math.PI * 2); c.fill(); c.stroke()
      c.beginPath(); c.arc(-r * .3, -r * .3, r * .22, Math.PI * 1.05, Math.PI * 1.6); c.stroke()
      return
  }
}
