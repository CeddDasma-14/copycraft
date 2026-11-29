import { fitText, fnt, mix } from './draw/util'
import { texture } from './draw/decor'
import { rotPt, type Builder } from './parts'
import type { LayoutKey } from './presets'

/**
 * Product height for a share of the poster height, capped by the width so tall (9:16) posters don't get an
 * over-wide product. At 4:5 the cap equals the height share, so those posters are unchanged.
 */
const productHeight = (b: Builder, share: number) => Math.min(b.H * share, b.W * share * 1.25) * b.S.scale / 100

// Each layout places the shared parts (parts.ts) back to front. Positions are fractions of the poster size,
// so every layout works at 4:5, 1:1 and 9:16. Layer ids are stable per layout so moves and text edits stick.

/** Type behind: the original soda poster (plan §8). Kept pixel-identical to Stage 1. */
function hero(b: Builder) {
  const { S, W, H, u } = b
  b.background()
  b.accentsBehind(W * .5, H * .5, Math.min(W, H) * .42)
  const lh = Math.min(H * .37, W * .62), gap = H * .03, top = H * .48 - (lh * 2 + gap) / 2
  b.headline('headline-1', 'Headline line 1', 'h1', { x: W * .11, y: top, w: W * .78, h: lh })
  b.headline('headline-2', 'Headline line 2', 'h2', { x: W * .11, y: top + lh + gap, w: W * .78, h: lh })
  const pH = Math.min(H * .62, W * 1.2) * S.scale / 100, cx = W * .5, cy = H * .5
  if (S.mint) {
    b.mint('mint-1', 'Mint (top)', cx + pH * .22, cy - pH * .36, 150 * u, -.5)
    b.mint('mint-2', 'Mint (bottom)', cx - pH * .2, cy + pH * .33, 135 * u, 2.7)
  }
  b.product(cx, cy, pH, S.tilt)
  if (S.showSlices && S.slice !== 'none') {
    b.piece('slice-1', 'Slice (left)', S.slice, 'cut', W * .16, H * .52, 118 * u, .5, false)
    b.piece('slice-2', 'Slice (right)', S.slice, 'cut', W * .86, H * .37, 112 * u, -.5, false)
  }
  b.badge(W * .85, H * .7, 92 * u)
  b.mark(W * .95, H * .965)
  b.bodyLine('tagline', 'Tagline', 'tagline', S.tagline, 26, mix(S.head, '#000000', .35), 'center', W * .5, H * .965)
  if (S.showCorners && S.corner !== 'none') {
    b.piece('corner-1', 'Corner fruit (top)', S.corner, 'round', W * .93, H * .02, 230 * u, .3, S.blurCorners)
    b.piece('corner-2', 'Corner fruit (bottom)', S.corner, 'round', W * .05, H * .95, 250 * u, -.2, S.blurCorners)
  }
  b.accentsFront()
}

/** Torn strip: upright product, a torn paper strip across the middle revealing fruit, small title on top. */
function strip(b: Builder) {
  const { S, W, H, u } = b
  b.background()
  b.accentsBehind(W * .5, H * .55, W * .42)
  b.bodyLine('kicker', 'Kicker', 'h1', S.h1, 30, S.head, 'center', W * .5, H * .085, W * .8, 700)
  b.headline('headline-2', 'Title', 'h2', { x: W * .14, y: H * .105, w: W * .72, h: H * .1 }, 'fit')
  const pH = productHeight(b, .64)
  b.product(W * .5, H * .56, pH, S.tilt)
  b.strip(W * .5, H * .57, W * 1.08, H * .17, -3)
  b.badge(W * .82, H * .84, 82 * u)
  b.bodyLine('tagline', 'Tagline', 'tagline', S.tagline, 26, mix(S.head, '#000000', .3), 'center', W * .5, H * .955, W * .6)
  b.mark(W * .95, H * .965)
  b.accentsFront()
}

/** Split panel: colour panel on the left carrying the words; product on the right. */
function split(b: Builder) {
  const { S, W, H, u } = b
  b.background()
  b.part('panel', 'Colour panel', `${S.badge}|${S.texture}|${S.badgeText}`, W * .46, H, (c, w, h) => {
    c.fillStyle = S.badge; c.fillRect(0, 0, w, h); texture(c, w, h, S.texture, S.badgeText, u, 7)
  }, W * .23, H * .5)
  b.accentsBehind(W * .73, H * .52, W * .3)
  b.headline('headline-1', 'Headline line 1', 'h1', { x: W * .06, y: H * .17, w: W * .34, h: H * .13 }, 'fit', 'left', S.badgeText)
  b.headline('headline-2', 'Headline line 2', 'h2', { x: W * .06, y: H * .315, w: W * .34, h: H * .13 }, 'fit', 'left', S.badgeText)
  b.part('rule', 'Rule', S.badgeText, W * .12, 5 * u, c => { c.fillStyle = S.badgeText; c.fillRect(0, 0, W, H) }, W * .12, H * .49)
  b.bodyLine('tagline', 'Tagline', 'tagline', S.tagline, 28, S.badgeText, 'left', W * .06, H * .56, W * .36)
  const pH = productHeight(b, .7)
  if (S.mint) b.mint('mint-1', 'Mint', W * .86, H * .3, 140 * u, -.4)
  b.product(W * .73, H * .52, pH, S.tilt)
  if (S.showSlices && S.slice !== 'none') {
    b.piece('slice-1', 'Slice (left)', S.slice, 'cut', W * .55, H * .82, 100 * u, .4, false)
    b.piece('slice-2', 'Slice (right)', S.slice, 'cut', W * .93, H * .66, 90 * u, -.5, false)
  }
  b.badge(W * .2, H * .8, 88 * u, S.bg2, S.badge)
  b.mark(W * .95, H * .965)
  if (S.showCorners && S.corner !== 'none') b.piece('corner-1', 'Corner fruit', S.corner, 'round', W * .96, H * .03, 200 * u, .3, S.blurCorners)
  b.accentsFront()
}

/** Stage: product standing on a podium in front of a large circle, title on top. */
function stage(b: Builder) {
  const { S, W, H, u } = b
  b.background()
  const R = W * .39
  b.part('circle', 'Backdrop circle', `${S.bg}|${S.head}`, R * 2, R * 2, (c, w, h) => {
    c.fillStyle = mix(S.bg, S.head, .14); c.beginPath(); c.arc(w / 2, h / 2, R * .98, 0, Math.PI * 2); c.fill()
    c.strokeStyle = S.head; c.globalAlpha = .55; c.lineWidth = 5 * u; c.beginPath(); c.arc(w / 2, h / 2, R * .98, 0, Math.PI * 2); c.stroke()
  }, W * .5, H * .5)
  b.accentsBehind(W * .5, H * .5, R)
  b.bodyLine('kicker', 'Kicker', 'h1', S.h1, 30, S.head, 'center', W * .5, H * .075, W * .8, 700)
  b.headline('headline-2', 'Title', 'h2', { x: W * .12, y: H * .095, w: W * .76, h: H * .1 }, 'fit')
  const podY = H * .84, podW = W * .64, podH = H * .12, topY = podY - podH / 2 + podH * .18
  b.podium(W * .5, podY, podW, podH)
  const pH = productHeight(b, .5)
  b.product(W * .5, topY - pH / 2 + pH * .02, pH, S.tilt)
  if (S.showSlices && S.slice !== 'none') {
    b.piece('slice-1', 'Slice (left)', S.slice, 'cut', W * .16, H * .62, 96 * u, .5, false)
    b.piece('slice-2', 'Slice (right)', S.slice, 'cut', W * .86, H * .42, 90 * u, -.5, false)
  }
  b.badge(W * .83, H * .66, 80 * u)
  b.bodyLine('tagline', 'Tagline', 'tagline', S.tagline, 26, mix(S.head, '#000000', .3), 'center', W * .5, H * .965, W * .6)
  b.mark(W * .95, H * .965)
  b.accentsFront()
}

/** Framed card: an elegant bordered card, serif-friendly title, product centred, minimal decoration. */
function frame(b: Builder) {
  const { S, W, H, u } = b
  b.background()
  const cw = W * .88, ch = H * .9
  b.part('card', 'Card', `${S.bg2}|${S.head}|${S.texture}`, cw, ch, (c, w, h) => {
    c.fillStyle = S.bg2; c.fillRect(0, 0, w, h); texture(c, w, h, S.texture, S.head, u, 11)
    c.strokeStyle = S.head; c.lineWidth = 3 * u; c.strokeRect(22 * u, 22 * u, w - 44 * u, h - 44 * u)
    c.lineWidth = 1.2 * u; c.strokeRect(34 * u, 34 * u, w - 68 * u, h - 68 * u)
  }, W * .5, H * .5, 0, { color: 'rgba(0,0,0,.16)', blur: 30 * u, x: 0, y: 12 * u })
  b.accentsBehind(W * .5, H * .56, W * .3)
  b.bodyLine('kicker', 'Kicker', 'h1', S.h1, 24, S.head, 'center', W * .5, H * .14, W * .66, 600)
  b.headline('headline-2', 'Title', 'h2', { x: W * .17, y: H * .155, w: W * .66, h: H * .095 }, 'fit')
  b.part('rule', 'Rule', S.head, W * .16, 3 * u, c => { c.fillStyle = S.head; c.fillRect(0, 0, W, H) }, W * .5, H * .275)
  const pH = productHeight(b, .48)
  b.product(W * .5, H * .56, pH, S.tilt)
  if (S.showSlices && S.slice !== 'none') {
    b.piece('slice-1', 'Slice (left)', S.slice, 'cut', W * .24, H * .76, 76 * u, .4, false)
    b.piece('slice-2', 'Slice (right)', S.slice, 'cut', W * .76, H * .76, 76 * u, -.4, false)
  }
  b.badge(W * .76, H * .38, 66 * u)
  b.bodyLine('tagline', 'Tagline', 'tagline', S.tagline, 24, mix(S.head, '#000000', .25), 'center', W * .5, H * .875, W * .66)
  b.mark(W * .88, H * .925)
  b.accentsFront()
}

/** Diagonal band: a bold tilted band carrying the headline, product overlapping it, starburst-friendly price. */
function diagonal(b: Builder) {
  const { S, W, H, u } = b
  const ang = -12, bx = W * .5, by = H * .33
  b.background()
  b.accentsBehind(W * .62, H * .62, W * .34)
  b.part('band', 'Colour band', `${S.head}|${S.texture}|${S.bg}`, W * 1.8, H * .28, (c, w, h) => {
    c.fillStyle = S.head; c.fillRect(0, 0, w, h); texture(c, w, h, S.texture, S.bg, u, 13)
  }, bx, by, ang)
  // Line 1 runs along the band; line 2 sits at the band's left end, clear of the product on the right.
  const [x1, y1] = rotPt(bx, by, -W * .04, -H * .045, ang), [x2, y2] = rotPt(bx, by, -W * .2, H * .078, ang)
  b.headline('headline-1', 'Headline line 1', 'h1', { x: x1 - W * .38, y: y1 - H * .065, w: W * .76, h: H * .13 }, 'fit', 'center', S.bg, ang)
  b.headline('headline-2', 'Headline line 2', 'h2', { x: x2 - W * .22, y: y2 - H * .03, w: W * .44, h: H * .06 }, 'fit', 'center', S.bg2 === '#ffffff' ? S.bg : S.bg2, ang)
  const pH = productHeight(b, .56)
  if (S.mint) b.mint('mint-1', 'Mint', W * .86, H * .5, 140 * u, -.6)
  b.product(W * .67, H * .66, pH, S.tilt)
  if (S.showSlices && S.slice !== 'none') {
    b.piece('slice-1', 'Slice (left)', S.slice, 'cut', W * .2, H * .62, 104 * u, .5, false)
    b.piece('slice-2', 'Slice (right)', S.slice, 'cut', W * .9, H * .86, 92 * u, -.5, false)
  }
  b.badge(W * .22, H * .84, 92 * u)
  b.bodyLine('tagline', 'Tagline', 'tagline', S.tagline, 26, mix(S.head, '#000000', .35), 'center', W * .5, H * .965, W * .6)
  b.mark(W * .95, H * .965)
  b.accentsFront()
}

/** Minimal: lots of space, small title top-left with a thin rule, product off-centre. */
function minimal(b: Builder) {
  const { S, W, H, u } = b
  b.background()
  b.accentsBehind(W * .6, H * .58, W * .32)
  b.bodyLine('kicker', 'Kicker', 'h1', S.h1, 26, S.head, 'left', W * .08, H * .09, W * .6, 600)
  b.headline('headline-2', 'Title', 'h2', { x: W * .08, y: H * .105, w: W * .58, h: H * .085 }, 'fit', 'left')
  b.part('rule', 'Rule', S.head, W * .14, 4 * u, c => { c.fillStyle = S.head; c.fillRect(0, 0, W, H) }, W * .15, H * .225)
  const pH = productHeight(b, .56)
  b.product(W * .6, H * .6, pH, S.tilt)
  b.bodyLine('tagline', 'Tagline', 'tagline', S.tagline, 24, mix(S.head, '#000000', .3), 'left', W * .08, H * .935, W * .5)
  b.badge(W * .85, H * .87, 64 * u)
  b.mark(W * .92, H * .095)
  b.accentsFront()
}

/** Bold stack: two big stretched headline lines across the top, large product below. */
function stack(b: Builder) {
  const { S, W, H, u } = b
  b.background()
  b.part('halftone', 'Halftone', `${S.head}`, W, H * .46, (c, w, h) => {
    c.fillStyle = S.head; c.globalAlpha = .16
    const s = 20 * u
    for (let y = s / 2; y < h; y += s) for (let x = s / 2; x < w; x += s) {
      const k = 1 - y / h
      c.beginPath(); c.arc(x, y, 5 * u * k, 0, Math.PI * 2); c.fill()
    }
  }, W * .5, H * .23)
  b.accentsBehind(W * .5, H * .68, W * .34)
  b.headline('headline-1', 'Headline line 1', 'h1', { x: W * .07, y: H * .04, w: W * .86, h: H * .17 })
  b.headline('headline-2', 'Headline line 2', 'h2', { x: W * .07, y: H * .225, w: W * .86, h: H * .17 }, 'stretch', 'center', S.badge)
  const pH = productHeight(b, .54)
  if (S.mint) {
    b.mint('mint-1', 'Mint (top)', W * .7, H * .5, 140 * u, -.5)
    b.mint('mint-2', 'Mint (bottom)', W * .32, H * .86, 130 * u, 2.7)
  }
  b.product(W * .5, H * .68, pH, S.tilt)
  if (S.showSlices && S.slice !== 'none') {
    b.piece('slice-1', 'Slice (left)', S.slice, 'cut', W * .17, H * .7, 104 * u, .5, false)
    b.piece('slice-2', 'Slice (right)', S.slice, 'cut', W * .84, H * .58, 96 * u, -.5, false)
  }
  b.badge(W * .8, H * .86, 96 * u)
  b.bodyLine('tagline', 'Tagline', 'tagline', S.tagline, 26, mix(S.head, '#000000', .35), 'center', W * .5, H * .965, W * .6)
  b.mark(W * .95, H * .965)
  b.accentsFront()
}

/** Thumbnail (YouTube style, best at 16:9): huge headline left, big product right in a spotlight, arrow pointing at it. */
function thumb(b: Builder) {
  const { S, W, H } = b, m = Math.min(W, H)
  b.background()
  const R = Math.min(W * .3, H * .48)
  b.part('spot', 'Spotlight', `${S.bg2}|${S.head}`, R * 2.3, R * 2.3, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
    g.addColorStop(0, mix(S.bg2, '#ffffff', .2)); g.addColorStop(.6, mix(S.bg2, S.bg, .5)); g.addColorStop(1, 'rgba(0,0,0,0)')
    c.fillStyle = g; c.fillRect(0, 0, w, h)
  }, W * .72, H * .52)
  b.accentsBehind(W * .72, H * .52, R)
  b.headline('headline-1', 'Headline line 1', 'h1', { x: W * .05, y: H * .08, w: W * .52, h: H * .4 }, 'fit', 'left')
  b.headline('headline-2', 'Headline line 2', 'h2', { x: W * .05, y: H * .5, w: W * .48, h: H * .28 }, 'fit', 'left', S.badge)
  const pH = Math.min(H * .9, W * .52) * S.scale / 100
  b.product(W * .72, H * .54, pH, S.tilt)
  b.arrow(W * .42, H * .9, W * .58, H * .7, S.badge)
  b.badge(W * .9, H * .2, m * .11)
  b.mark(W * .97, H * .96)
  b.accentsFront()
}

/** Sale banner: colour band with the headline (e.g. SALE), discount starburst, new and crossed-out old price, dates strip. */
function sale(b: Builder) {
  const { S, W, H, u } = b, m = Math.min(W, H)
  b.background()
  b.part('band', 'Top band', `${S.head}|${S.texture}|${S.bg}`, W, H * .22, (c, w, h) => {
    c.fillStyle = S.head; c.fillRect(0, 0, w, h); texture(c, w, h, S.texture, S.bg, u, 17)
  }, W * .5, H * .11)
  b.headline('headline-1', 'Headline line 1', 'h1', { x: W * .08, y: H * .025, w: W * .84, h: H * .17 }, 'fit', 'center', S.bg)
  b.headline('headline-2', 'Headline line 2', 'h2', { x: W * .1, y: H * .245, w: W * .8, h: H * .075 }, 'fit')
  b.accentsBehind(W * .66, H * .58, m * .3)
  const pH = productHeight(b, .5)
  if (S.showSlices && S.slice !== 'none') b.piece('slice-1', 'Slice', S.slice, 'cut', W * .88, H * .44, 90 * u, -.5, false)
  b.product(W * .66, H * .6, pH, S.tilt)
  b.discountBurst(W * .27, H * .48, m * .2)
  b.badge(W * .27, H * .76, m * .1)
  b.oldPrice(W * .27, H * .865, 34 * u, mix(S.head, '#000000', .35))
  b.part('dates-band', 'Dates strip', `${S.badge}`, W, H * .07, c => { c.fillStyle = S.badge; c.fillRect(0, 0, W, H) }, W * .5, H * .965)
  b.bodyLine('dates', 'Dates', 'dates', S.dates, 28, S.badgeText, 'center', W * .5, H * .975, W * .8, 700)
  b.mark(W * .95, H * .9)
  b.accentsFront()
}

/** Quote card: big quotation marks, the wrapped quote, the author, a small product in the corner. */
function quote(b: Builder) {
  const { S, W, H, u } = b, m = Math.min(W, H)
  b.background()
  b.accentsBehind(W * .5, H * .45, m * .4)
  b.part('quote-mark', 'Quote mark', `${S.head}|${S.font}|${m}`, m * .4, m * .34, (c, w, h) => {
    c.globalAlpha = .22; fitText(c, '“', 0, 0, w, h * 1.6, S.head, S.font, true, false, 'left')
  }, W * .2, H * .15)
  b.paragraph('quote', 'Quote', 'quote', S.quote, { x: W * .1, y: H * .2, w: W * .8, h: H * .44 }, p => fnt(S.font, p), 130 * u, S.head)
  b.bodyLine('author', 'Quote author', 'author', S.author ? `— ${S.author}` : '', 30, mix(S.head, '#000000', .3), 'center', W * .5, H * .71, W * .7, 600)
  const pH = Math.min(H * .28, W * .34) * S.scale / 100
  b.product(W * .8, H * .84, pH, S.tilt)
  b.mark(W * .14, H * .94)
  b.accentsFront()
}

/** Centre spotlight: large product centred in a soft glow, price beside it, bold headline across the bottom. */
function spotlight(b: Builder) {
  const { S, W, H, u } = b
  b.background()
  const R = Math.min(W * .46, H * .34)
  b.part('glow', 'Spotlight', `${S.bg}|${S.bg2}`, R * 2.2, R * 2.2, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
    g.addColorStop(0, mix(S.bg, S.bg2 === '#ffffff' ? '#ffffff' : S.bg2, .55)); g.addColorStop(1, 'rgba(0,0,0,0)')
    c.fillStyle = g; c.fillRect(0, 0, w, h)
  }, W * .5, H * .38)
  b.accentsBehind(W * .5, H * .38, R)
  const pH = productHeight(b, .52)
  if (S.mint) b.mint('mint-1', 'Mint', W * .5 + pH * .3, H * .38 - pH * .32, 130 * u, -.5)
  b.product(W * .5, H * .38, pH, S.tilt)
  if (S.showSlices && S.slice !== 'none') {
    b.piece('slice-1', 'Slice (left)', S.slice, 'cut', W * .2, H * .5, 96 * u, .5, false)
    b.piece('slice-2', 'Slice (right)', S.slice, 'cut', W * .84, H * .24, 88 * u, -.5, false)
  }
  b.badge(W * .8, H * .56, 86 * u)
  b.headline('headline-1', 'Headline line 1', 'h1', { x: W * .07, y: H * .68, w: W * .86, h: H * .14 })
  b.headline('headline-2', 'Headline line 2', 'h2', { x: W * .16, y: H * .835, w: W * .68, h: H * .07 }, 'fit', 'center', S.badge)
  b.bodyLine('tagline', 'Tagline', 'tagline', S.tagline, 24, mix(S.head, '#000000', .3), 'center', W * .5, H * .955, W * .6)
  b.mark(W * .93, H * .06)
  b.accentsFront()
}

/** Swoosh: small kicker and huge headline on top, a sweeping colour swoosh behind a big centred product. */
function swoosh(b: Builder) {
  const { S, W, H, u } = b
  b.background()
  const sw = W * 1.5, sh = H * .42
  b.part('swoosh', 'Colour swoosh', `${S.badge}|${S.texture}|${S.bg}`, sw, sh, (c, w, h) => {
    c.fillStyle = S.badge; c.beginPath(); c.roundRect(0, 0, w, h, h / 2); c.fill(); texture(c, w, h, S.texture, S.bg, u, 19)
  }, W * .55, H * .64, -24)
  b.accentsBehind(W * .5, H * .6, W * .36)
  b.headline('headline-1', 'Headline line 1', 'h1', { x: W * .2, y: H * .05, w: W * .6, h: H * .07 }, 'fit', 'center', S.badge)
  b.headline('headline-2', 'Headline line 2', 'h2', { x: W * .08, y: H * .125, w: W * .84, h: H * .15 }, 'fit')
  b.bodyLine('tagline', 'Tagline', 'tagline', S.tagline, 26, S.head, 'center', W * .5, H * .315, W * .8, 600)
  const pH = productHeight(b, .5)
  b.product(W * .5, H * .62, pH, S.tilt)
  if (S.showSlices && S.slice !== 'none') b.piece('slice-1', 'Slice', S.slice, 'cut', W * .14, H * .5, 92 * u, .5, false)
  b.badge(W * .8, H * .87, 84 * u, S.head, S.bg)
  b.mark(W * .1, H * .955)
  b.accentsFront()
}

export const LAYOUT_FNS: Record<LayoutKey, (b: Builder) => void> = { hero, strip, split, stage, frame, diagonal, minimal, stack, thumb, sale, quote, spotlight, swoosh }
