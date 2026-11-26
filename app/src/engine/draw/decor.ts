import type { FruitKey } from '../presets'
import { fruitCanvas } from './fruit'
import { ctx, makeCanvas, mix, rng, type Ctx } from './util'

export type TextureKind = 'none' | 'paper' | 'grain' | 'dots' | 'lines'

/** Surface texture over a w×h area: paper fibres, film grain, halftone dots or fine diagonal lines. */
export function texture(c: Ctx, w: number, h: number, kind: TextureKind, tint: string, u: number, seed = 5) {
  if (kind === 'none') return
  const R = rng(seed), area = w * h / (u * u)
  c.save()
  if (kind === 'paper') {
    for (let i = 0, n = Math.round(area / 1500); i < n; i++) {
      const s = (.5 + R() * 1.4) * u
      c.fillStyle = R() > .5 ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.06)'
      c.fillRect(R() * w, R() * h, s, s)
    }
    c.lineWidth = .9 * u
    for (let i = 0, n = Math.round(area / 9000); i < n; i++) {
      const x = R() * w, y = R() * h
      c.strokeStyle = R() > .5 ? 'rgba(255,255,255,.14)' : 'rgba(0,0,0,.05)'
      c.beginPath(); c.moveTo(x, y)
      c.quadraticCurveTo(x + (R() - .5) * 40 * u, y + (R() - .5) * 40 * u, x + (R() - .5) * 70 * u, y + (R() - .5) * 70 * u)
      c.stroke()
    }
  } else if (kind === 'grain') {
    for (let i = 0, n = Math.round(area / 260); i < n; i++) {
      c.fillStyle = R() > .5 ? 'rgba(255,255,255,.09)' : 'rgba(0,0,0,.08)'
      c.fillRect(R() * w, R() * h, u, u)
    }
  } else if (kind === 'dots') {
    const s = 18 * u
    c.fillStyle = tint; c.globalAlpha = .16
    for (let y = 0, row = 0; y < h + s; y += s * .87, row++) {
      for (let x = row % 2 ? s / 2 : 0; x < w + s; x += s) { c.beginPath(); c.arc(x, y, 3.2 * u, 0, Math.PI * 2); c.fill() }
    }
  } else if (kind === 'lines') {
    c.strokeStyle = tint; c.globalAlpha = .12; c.lineWidth = 1.2 * u
    for (let x = -h; x < w; x += 14 * u) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + h, 0); c.stroke() }
  }
  c.restore()
}

/** Tiles slices of a fruit across an area (the inside of a torn strip). */
export function fruitPattern(c: Ctx, w: number, h: number, k: FruitKey, u: number) {
  const r = 95 * u, fr = fruitCanvas(k, 'round', r), R = rng(21)
  c.fillStyle = mix('#f6a21a', '#000000', .1)
  c.fillRect(0, 0, w, h)
  for (let y = -r * .4, row = 0; y < h + r; y += r * 1.55, row++) {
    for (let x = (row % 2 ? r * .8 : -r * .1); x < w + r; x += r * 1.7) {
      c.save(); c.translate(x + (R() - .5) * r * .3, y + (R() - .5) * r * .3); c.rotate(R() * Math.PI * 2)
      c.drawImage(fr, -fr.width / 2, -fr.height / 2); c.restore()
    }
  }
}

/** A paper strip torn along both long edges, with a white fibrous rim; `fill` paints what shows through. */
export function tornStrip(w: number, h: number, u: number, paper: string, fill: (c: Ctx, w: number, h: number) => void): HTMLCanvasElement {
  const pad = 16 * u, cv = makeCanvas(w, h + pad * 2), c = ctx(cv), R = rng(9)
  const jag = (y0: number, amp: number) => {
    const pts: [number, number][] = []
    for (let x = 0; x <= w; x += (6 + R() * 14) * u) pts.push([x, y0 + (R() - .5) * amp])
    pts.push([w, y0 + (R() - .5) * amp])
    return pts
  }
  const shape = (top: [number, number][], bot: [number, number][]) => {
    c.beginPath(); c.moveTo(top[0][0], top[0][1])
    for (const [x, y] of top) c.lineTo(x, y)
    for (const [x, y] of [...bot].reverse()) c.lineTo(x, y)
    c.closePath()
  }
  const top = jag(pad, 16 * u), bot = jag(pad + h, 16 * u)
  shape(top, bot); c.fillStyle = paper; c.fill()
  const inTop = top.map(([x, y]): [number, number] => [x, y + (5 + R() * 7) * u])
  const inBot = bot.map(([x, y]): [number, number] => [x, y - (5 + R() * 7) * u])
  c.save(); shape(inTop, inBot); c.clip(); fill(c, w, cv.height); c.restore()
  return cv
}

/** A starburst (price badges, stickers). */
export function burstPath(c: Ctx, cx: number, cy: number, rOut: number, rIn: number, points = 18) {
  c.beginPath()
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? rIn : rOut, a = i / (points * 2) * Math.PI * 2 - Math.PI / 2
    c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r)
  }
  c.closePath()
}

/** A round podium (cylinder seen from slightly above) filling a w×h canvas area. */
export function podium(c: Ctx, w: number, h: number, color: string) {
  const ry = h * .18, top = ry, bottom = h - ry
  const side = c.createLinearGradient(0, 0, w, 0)
  side.addColorStop(0, mix(color, '#000000', .35)); side.addColorStop(.45, color); side.addColorStop(1, mix(color, '#000000', .45))
  c.fillStyle = side
  c.beginPath(); c.ellipse(w / 2, bottom, w / 2, ry, 0, 0, Math.PI); c.lineTo(0, top); c.ellipse(w / 2, top, w / 2, ry, 0, Math.PI, 0, true); c.closePath(); c.fill()
  c.fillStyle = mix(color, '#ffffff', .22)
  c.beginPath(); c.ellipse(w / 2, top, w / 2, ry, 0, 0, Math.PI * 2); c.fill()
}

/** A four-point sparkle. */
export function sparkle(c: Ctx, x: number, y: number, s: number) {
  c.beginPath(); c.moveTo(x, y - s)
  c.quadraticCurveTo(x, y, x + s, y); c.quadraticCurveTo(x, y, x, y + s)
  c.quadraticCurveTo(x, y, x - s, y); c.quadraticCurveTo(x, y, x, y - s)
  c.fill()
}
