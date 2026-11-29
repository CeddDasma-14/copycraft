import { useCallback, useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { autoFill, removedShare, repairGap } from '../engine/autofill'
import { processProduct } from '../engine/product'
import type { SmartPoint } from '../engine/segment'
import { originalOf, usePoster } from '../store'

type Tool = 'smart' | 'keep' | 'erase' | 'clone' | 'fill' | 'shape' | 'pan'
type Backdrop = 'checks' | 'white' | 'dark' | 'poster'
type Pt = { x: number; y: number }

/** Longest side of the working copy; the poster never needs more (photos are drawn at most 2400 px). */
const MAX = 2048
const HISTORY = 20
const TOOLS: { key: Tool; name: string; keyHint: string }[] = [
  { key: 'smart', name: 'Select', keyHint: 'W' },
  { key: 'keep', name: 'Keep', keyHint: 'K' }, { key: 'erase', name: 'Erase', keyHint: 'E' },
  { key: 'clone', name: 'Clone', keyHint: 'S' }, { key: 'fill', name: 'Fill', keyHint: 'F' }, { key: 'shape', name: 'Shape', keyHint: 'L' }, { key: 'pan', name: 'Hand', keyHint: 'H' },
]
const BACKDROPS: Record<Backdrop, string> = { checks: 'Checks', white: 'White', dark: 'Dark', poster: 'Poster colour' }

/**
 * One undo step: the whole mask (1 byte per pixel) and, for clone strokes, only the photo pixels the stroke
 * touched, so twenty steps stay small even for large photos.
 */
interface Step { mask: Uint8Array; region?: { x: number; y: number; data: ImageData } }
/** `sel` is the Fill tool's painted selection, shown in blue until it is filled. */
interface Work { src: HTMLCanvasElement; orig: HTMLCanvasElement; mask: HTMLCanvasElement; sel: HTMLCanvasElement; start: Uint8Array; undo: Step[]; redo: Step[] }

const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
const ctx2d = (c: HTMLCanvasElement) => {
  const x = c.getContext('2d', { willReadFrequently: true })
  if (!x) throw new Error('This browser cannot draw on a canvas.')
  return x
}
/** The mask is white where the product is kept; only its alpha matters. Saved as one byte per pixel for undo. */
const readMask = (m: HTMLCanvasElement) => {
  const d = ctx2d(m).getImageData(0, 0, m.width, m.height).data, out = new Uint8Array(m.width * m.height)
  for (let i = 0; i < out.length; i++) out[i] = d[i * 4 + 3]
  return out
}
const writeMask = (m: HTMLCanvasElement, a: Uint8Array) => {
  const c = ctx2d(m), img = c.createImageData(m.width, m.height)
  for (let i = 0; i < a.length; i++) { const o = i * 4; img.data[o] = img.data[o + 1] = img.data[o + 2] = 255; img.data[o + 3] = a[i] }
  c.putImageData(img, 0, 0)
}
/** Turns any picture into a mask: white, with the picture's transparency. */
const maskFrom = (m: HTMLCanvasElement, pic: CanvasImageSource | null) => {
  const c = ctx2d(m)
  c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, m.width, m.height)
  if (!pic) { c.fillStyle = '#fff'; c.fillRect(0, 0, m.width, m.height); return }
  c.drawImage(pic, 0, 0, m.width, m.height)
  c.globalCompositeOperation = 'source-in'; c.fillStyle = '#fff'; c.fillRect(0, 0, m.width, m.height)
  c.globalCompositeOperation = 'source-over'
}

/**
 * Background studio: a focused pop-up for cutting the product out. AI removal does the first pass; the Keep and
 * Erase brushes fix what it missed, painting from the original photo so erased parts come back in their real
 * colours. Apply is one undo step on the poster.
 */
export function BackgroundStudio({ onClose }: { onClose: () => void }) {
  const raw = usePoster(s => s.raw), rmbg = usePoster(s => s.style.rmbg), tol = usePoster(s => s.style.tol)
  const posterBg = usePoster(s => s.style.bg), setCutout = usePoster(s => s.setCutout)
  const view = useRef<HTMLCanvasElement>(null), dialog = useRef<HTMLDivElement>(null)
  const work = useRef<Work | null>(null)
  const [tool, setTool] = useState<Tool>('erase')
  const [size, setSize] = useState(40)
  const [soft, setSoft] = useState(30)
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [backdrop, setBackdrop] = useState<Backdrop>('checks')
  const [showRemoved, setShowRemoved] = useState(false)
  const [ver, setVer] = useState(0)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('Paint with Keep to bring parts back, Erase to remove them. Zoom in for fine edges.')
  const pointer = useRef<{ x: number; y: number } | null>(null)
  const drag = useRef<{ last: Pt; panning: boolean; startPan: Pt; at: Pt } | null>(null)
  // Clone: where to copy from, and the fixed offset to it once painting starts (Photoshop's "Aligned").
  const cloneFrom = useRef<Pt | null>(null), cloneOffset = useRef<Pt | null>(null)
  const [picking, setPicking] = useState(false)
  // Smart select (SlimSAM): the photo is read once per visit; clicks add points to keep or leave out.
  const smartKey = useRef<number | null>(null), smartPoints = useRef<SmartPoint[]>([])
  const [smartState, setSmartState] = useState<'idle' | 'reading' | 'ready'>('idle')
  const [hasSelection, setHasSelection] = useState(false)
  // Shape (polygonal lasso): corner points in photo pixels; 3 or more make a shape to keep or remove.
  const shapePts = useRef<Pt[]>([])
  const [shapeN, setShapeN] = useState(0)
  // A clone stroke reads from a copy taken when it starts, so it never re-copies its own paint.
  const stroke = useRef<{ src: HTMLCanvasElement; mask: HTMLCanvasElement; step: Step; box: { x0: number; y0: number; x1: number; y1: number } } | null>(null)
  const bump = () => setVer(v => v + 1)
  // The parent passes a new function each render; read the latest one so the key handler is set up only once.
  const close = useRef(onClose)
  close.current = onClose

  // Working copy: the original photo plus a mask taken from the current cut-out (or simple removal, or nothing).
  useEffect(() => {
    if (!raw) return
    try {
      const original = originalOf(raw), w = original.naturalWidth, h = original.naturalHeight, s = Math.min(1, MAX / Math.max(w, h))
      const src = canvas(Math.round(w * s), Math.round(h * s)), mask = canvas(src.width, src.height), orig = canvas(src.width, src.height)
      ctx2d(src).drawImage(original, 0, 0, src.width, src.height)
      ctx2d(orig).drawImage(src, 0, 0)
      maskFrom(mask, raw !== original ? raw : rmbg ? processProduct(original, true, tol, false) : null)
      const start = readMask(mask)
      work.current = { src, orig, mask, sel: canvas(src.width, src.height), start, undo: [], redo: [] }
      bump()
    } catch (e) {
      setMsg(`The photo could not be opened here: ${e instanceof Error ? e.message : String(e)}`)
    }
  }, [raw, rmbg, tol])

  const snapshot = (): Step | null => {
    const w = work.current
    if (!w) return null
    const s: Step = { mask: readMask(w.mask) }
    w.undo.push(s); if (w.undo.length > HISTORY) w.undo.shift()
    w.redo = []
    return s
  }
  const step = (back: boolean) => {
    const w = work.current
    if (!w) return
    const from = back ? w.undo : w.redo, to = back ? w.redo : w.undo
    const s = from.pop()
    if (!s) return
    const now: Step = { mask: readMask(w.mask) }
    if (s.region) {
      const { x, y, data } = s.region, c = ctx2d(w.src)
      now.region = { x, y, data: c.getImageData(x, y, data.width, data.height) }
      c.putImageData(data, x, y)
    }
    to.push(now); writeMask(w.mask, s.mask); bump()
  }

  // Where the photo sits on screen: fitted, then zoomed and panned.
  const layout = useCallback(() => {
    const cv = view.current, w = work.current
    if (!cv || !w) return null
    const fit = Math.min(cv.width / w.src.width, cv.height / w.src.height) * .92, s = fit * zoom
    const dpr = window.devicePixelRatio || 1
    return { s, ox: (cv.width - w.src.width * s) / 2 + pan.x * dpr, oy: (cv.height - w.src.height * s) / 2 + pan.y * dpr, dpr }
  }, [zoom, pan])

  const draw = useCallback(() => {
    const cv = view.current, w = work.current, L = layout()
    if (!cv || !w || !L) return
    const c = ctx2d(cv), { s, ox, oy, dpr } = L
    c.setTransform(1, 0, 0, 1, 0, 0)
    if (backdrop === 'checks') {
      const t = 12 * dpr
      for (let y = 0; y < cv.height; y += t) for (let x = 0; x < cv.width; x += t) { c.fillStyle = ((x + y) / t) % 2 ? '#d6d6d6' : '#f2f2f2'; c.fillRect(x, y, t, t) }
    } else { c.fillStyle = backdrop === 'white' ? '#ffffff' : backdrop === 'dark' ? '#1b1d1b' : posterBg; c.fillRect(0, 0, cv.width, cv.height) }
    const cut = canvas(w.src.width, w.src.height), k = ctx2d(cut)
    k.drawImage(w.src, 0, 0); k.globalCompositeOperation = 'destination-in'; k.drawImage(w.mask, 0, 0)
    c.imageSmoothingQuality = 'high'
    if (showRemoved) {
      // Removed areas: the photo faintly, tinted red, so mistakes stand out.
      const red = canvas(w.src.width, w.src.height), r = ctx2d(red)
      r.drawImage(w.src, 0, 0); r.globalCompositeOperation = 'source-atop'; r.fillStyle = 'rgba(230,40,40,.55)'; r.fillRect(0, 0, red.width, red.height)
      r.globalCompositeOperation = 'destination-out'; r.drawImage(w.mask, 0, 0)
      c.globalAlpha = .8; c.drawImage(red, ox, oy, w.src.width * s, w.src.height * s); c.globalAlpha = 1
    }
    c.drawImage(cut, ox, oy, w.src.width * s, w.src.height * s)
    if (tool === 'fill' || tool === 'smart') {
      const blue = canvas(w.src.width, w.src.height), b = ctx2d(blue)
      b.drawImage(w.sel, 0, 0); b.globalCompositeOperation = 'source-in'; b.fillStyle = 'rgba(40,120,255,.55)'; b.fillRect(0, 0, blue.width, blue.height)
      c.drawImage(blue, ox, oy, w.src.width * s, w.src.height * s)
    }
    if (tool === 'smart') for (const q of smartPoints.current) {
      c.beginPath(); c.arc(ox + q.x * s, oy + q.y * s, 6 * dpr, 0, Math.PI * 2)
      c.fillStyle = q.keep ? '#2fbf5a' : '#e23b3b'; c.fill(); c.lineWidth = 2 * dpr; c.strokeStyle = '#fff'; c.stroke()
    }
    const p = pointer.current
    if (tool === 'shape' && shapePts.current.length) {
      const pts = shapePts.current.map(q => [ox + q.x * s, oy + q.y * s] as const)
      if (pts.length >= 3) {
        c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath()
        c.fillStyle = 'rgba(40,120,255,.35)'; c.fill()
      }
      c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
      c.lineWidth = 2 * dpr; c.strokeStyle = '#2878ff'; c.stroke()
      if (p) { const [lx, ly] = pts[pts.length - 1]; c.setLineDash([5 * dpr, 4 * dpr]); c.beginPath(); c.moveTo(lx, ly); c.lineTo(p.x * dpr, p.y * dpr); c.stroke(); c.setLineDash([]) }
      for (const [x, y] of pts) { c.beginPath(); c.arc(x, y, 5 * dpr, 0, Math.PI * 2); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#2878ff'; c.stroke() }
    }
    // Clone source crosshair: at the picked spot until painting starts, then following the brush at the offset.
    const from = tool === 'clone' ? cloneOffset.current && p
      ? { x: (p.x * dpr - ox) / s + cloneOffset.current.x, y: (p.y * dpr - oy) / s + cloneOffset.current.y } : cloneFrom.current : null
    if (from) {
      const X = ox + from.x * s, Y = oy + from.y * s, R = 9 * dpr
      for (const [col, wd] of [['#000', 4], ['#fff', 2]] as const) {
        c.strokeStyle = col; c.lineWidth = wd * dpr; c.beginPath()
        c.moveTo(X - R, Y); c.lineTo(X + R, Y); c.moveTo(X, Y - R); c.lineTo(X, Y + R); c.arc(X, Y, R * .55, 0, Math.PI * 2); c.stroke()
      }
    }
    if (p && tool !== 'pan') {
      c.lineWidth = 1.5 * dpr; c.strokeStyle = '#000'; c.beginPath(); c.arc(p.x * dpr, p.y * dpr, size / 2 * dpr, 0, Math.PI * 2); c.stroke()
      c.strokeStyle = '#fff'; c.setLineDash([4 * dpr, 4 * dpr]); c.stroke(); c.setLineDash([])
    }
  }, [layout, backdrop, posterBg, showRemoved, tool, size])

  // Keep the canvas sized to its box (sharp on high-density screens) and redraw on any change.
  useEffect(() => {
    const cv = view.current
    if (!cv) return
    const fit = () => { const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, Math.round(r.width * dpr)); cv.height = Math.max(1, Math.round(r.height * dpr)); draw() }
    fit()
    const ro = new ResizeObserver(fit); ro.observe(cv)
    return () => ro.disconnect()
  }, [draw])
  useEffect(() => { draw() }, [draw, ver])

  const toImage = (e: { clientX: number; clientY: number }) => {
    const cv = view.current, L = layout()
    if (!cv || !L) return null
    const r = cv.getBoundingClientRect()
    return { x: ((e.clientX - r.left) * L.dpr - L.ox) / L.s, y: ((e.clientY - r.top) * L.dpr - L.oy) / L.s, screen: { x: e.clientX - r.left, y: e.clientY - r.top }, scale: L.s / L.dpr }
  }
  /** A soft round brush tip of radius r (opaque centre fading to transparent by the Softness setting). */
  const tip = (c: CanvasRenderingContext2D, x: number, y: number, r: number) => {
    const g = c.createRadialGradient(x, y, Math.max(0, r * (1 - soft / 100)), x, y, r)
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)')
    c.fillStyle = soft ? g : '#fff'; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill()
  }
  /** Clone: copy photo and cut-out from (x, y) + offset onto (x, y), through the brush tip. */
  const cloneStamp = (x: number, y: number, r: number) => {
    const w = work.current, s = stroke.current, o = cloneOffset.current
    if (!w || !s || !o) return
    const R = Math.ceil(r), sx = Math.round(x + o.x) - R, sy = Math.round(y + o.y) - R, tx = Math.round(x) - R, ty = Math.round(y) - R
    for (const [from, to] of [[s.src, w.src], [s.mask, w.mask]] as const) {
      const piece = canvas(R * 2, R * 2), p = ctx2d(piece)
      p.drawImage(from, sx, sy, R * 2, R * 2, 0, 0, R * 2, R * 2)
      p.globalCompositeOperation = 'destination-in'; tip(p, R, R, r)
      ctx2d(to).drawImage(piece, tx, ty)
    }
    const b = s.box
    b.x0 = Math.min(b.x0, tx); b.y0 = Math.min(b.y0, ty); b.x1 = Math.max(b.x1, tx + R * 2); b.y1 = Math.max(b.y1, ty + R * 2)
  }
  const stamp = (x: number, y: number, r: number) => {
    if (tool === 'clone') return cloneStamp(x, y, r)
    if (tool === 'fill') { const w = work.current; if (w) tip(ctx2d(w.sel), x, y, r); return }
    const w = work.current
    if (!w) return
    const c = ctx2d(w.mask)
    c.globalCompositeOperation = tool === 'keep' ? 'source-over' : 'destination-out'
    tip(c, x, y, r)
    c.globalCompositeOperation = 'source-over'
  }
  const line = (a: Pt, b: Pt, r: number) => {
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / Math.max(1, r * .25)))
    for (let i = 1; i <= n; i++) stamp(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n, r)
  }

  const down = (e: RPointerEvent<HTMLCanvasElement>) => {
    const p = toImage(e)
    if (!p || busy) return
    if (tool === 'smart') { smartClick(p, !e.altKey); return }
    if (tool === 'shape') { shapePts.current = [...shapePts.current, { x: p.x, y: p.y }]; setShapeN(shapePts.current.length); draw(); return }
    // Clone source: Alt+click, or "Pick source" then a tap (phones have no Alt key).
    if (tool === 'clone' && (e.altKey || picking)) {
      cloneFrom.current = { x: p.x, y: p.y }; cloneOffset.current = null; setPicking(false)
      setMsg('Source set. Now paint where the copy should go; the crosshair shows what is being copied.')
      draw(); return
    }
    if (tool === 'clone' && !cloneFrom.current) { setMsg('Clone: first Alt+click (or press Pick source, then tap) the spot to copy from.'); return }
    e.currentTarget.setPointerCapture(e.pointerId)
    const panning = tool === 'pan' || e.button === 1
    drag.current = { last: p, panning, startPan: pan, at: p.screen }
    if (panning) return
    const st = snapshot()
    const w = work.current
    if (tool === 'clone' && w && st) {
      // Aligned: the offset is fixed by the first stroke after picking a source and then kept.
      const from = cloneFrom.current!
      if (!cloneOffset.current) cloneOffset.current = { x: from.x - p.x, y: from.y - p.y }
      const copy = (c: HTMLCanvasElement) => { const k = canvas(c.width, c.height); ctx2d(k).drawImage(c, 0, 0); return k }
      stroke.current = { src: copy(w.src), mask: copy(w.mask), step: st, box: { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity } }
    }
    stamp(p.x, p.y, size / 2 / p.scale); bump()
  }
  const move = (e: RPointerEvent<HTMLCanvasElement>) => {
    const p = toImage(e)
    if (!p) return
    pointer.current = p.screen
    const d = drag.current
    if (!d) { draw(); return }
    if (d.panning) setPan({ x: d.startPan.x + p.screen.x - d.at.x, y: d.startPan.y + p.screen.y - d.at.y })
    else { line(d.last, p, size / 2 / p.scale); d.last = p; bump() }
  }
  /** Fill: replace the blue selection with the best-matching patch of the product (one undo step). */
  /** Reads the photo for smart select (downloads the model the first time). */
  const readForSmart = async () => {
    const w = work.current
    if (!w || smartState !== 'idle') return
    setSmartState('reading'); setMsg('Getting smart select ready…')
    try {
      const { readPhoto } = await import('../engine/segment')
      smartKey.current = await readPhoto(w.src, p => setMsg(p.phase === 'download' ? `Downloading the smart-select model (first time only)… ${Math.round(p.progress)}%` : 'Reading your photo…'))
      setSmartState('ready'); setMsg('Click the part you want (Alt+click to leave a part out), then Keep or Remove it.')
    } catch (e) {
      setSmartState('idle'); setMsg(e instanceof Error ? e.message : 'Smart select could not start.')
    }
  }
  // Picking the Select tool starts reading the photo, so the first click is quick.
  useEffect(() => { if (tool === 'smart') readForSmart() }, [tool])
  const smartClick = async (p: Pt, keep: boolean) => {
    const w = work.current
    if (!w || smartKey.current === null) { setMsg('Smart select is still getting ready…'); return }
    smartPoints.current = [...smartPoints.current, { x: p.x, y: p.y, keep }]
    draw()
    try {
      const { selectAt } = await import('../engine/segment')
      const m = await selectAt(smartKey.current, smartPoints.current)
      const c = ctx2d(w.sel), img = c.createImageData(m.width, m.height)
      for (let i = 0; i < m.data.length; i++) { img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = 255; img.data[i * 4 + 3] = m.data[i] }
      c.clearRect(0, 0, w.sel.width, w.sel.height); c.putImageData(img, 0, 0)
      setHasSelection(true); bump()
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Smart select failed.')
    }
  }
  const clearShape = () => { shapePts.current = []; setShapeN(0); bump() }
  /** Keep (fill with product) or remove the drawn shape; straight, slightly smoothed edges; one studio undo step. */
  const useShape = (keep: boolean) => {
    const w = work.current, pts = shapePts.current
    if (!w || pts.length < 3) return
    snapshot()
    const c = ctx2d(w.mask)
    c.globalCompositeOperation = keep ? 'source-over' : 'destination-out'
    c.beginPath(); pts.forEach((q, i) => (i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y))); c.closePath()
    c.fillStyle = '#fff'; c.fill(); c.globalCompositeOperation = 'source-over'
    setMsg(keep ? 'Shape added to the product. Draw another, or Apply.' : 'Shape removed. Draw another, or Apply.')
    clearShape()
  }
  const clearSmart = () => { const w = work.current; smartPoints.current = []; if (w) ctx2d(w.sel).clearRect(0, 0, w.sel.width, w.sel.height); setHasSelection(false); bump() }
  /** Keep (add to the product) or remove the smart selection, with slightly softened edges; one studio undo step. */
  const useSmart = (keep: boolean) => {
    const w = work.current
    if (!w || !hasSelection) return
    snapshot()
    const c = ctx2d(w.mask)
    c.globalCompositeOperation = keep ? 'source-over' : 'destination-out'
    c.filter = 'blur(0.6px)'; c.drawImage(w.sel, 0, 0); c.filter = 'none'
    c.globalCompositeOperation = 'source-over'
    setMsg(keep ? 'Added to the product. Click another part, or Apply.' : 'Removed. Click another part, or Apply.')
    clearSmart()
  }

  const fillSelection = () => {
    const w = work.current, st = w?.undo.at(-1)
    if (!w || !st) return
    try {
      const W = w.src.width, H = w.src.height, sc = ctx2d(w.sel), hd = sc.getImageData(0, 0, W, H).data, hole = new Uint8Array(W * H)
      let x0 = W, y0 = H, x1 = -1, y1 = -1
      for (let i = 0; i < hole.length; i++) { hole[i] = hd[i * 4 + 3]; if (hole[i] > 40) { const x = i % W, y = (i - x) / W; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y) } }
      sc.clearRect(0, 0, W, H)
      if (x1 < 0) return
      const c = ctx2d(w.src), img = c.getImageData(0, 0, W, H), mask = readMask(w.mask)
      const before = c.getImageData(x0, y0, x1 - x0 + 1, y1 - y0 + 1)
      // A gap left by background removal still has its real pixels in the photo: restore those. Otherwise (a mark
      // on the product itself) copy in a matching patch.
      const gap = removedShare(mask, hole) > .25
      const r = gap ? repairGap(img.data, mask, hole, W, H) : autoFill(img.data, mask, hole, W, H)
      if (!r.ok) { w.undo.pop(); setMsg(r.reason ?? 'Could not fill that area.'); return }
      c.putImageData(img, 0, 0); writeMask(w.mask, mask)
      st.region = { x: x0, y: y0, data: before }
      setMsg(gap ? 'Restored the real product from your photo, stopping at its outline. Tidy any extra bit with Erase.' : 'Filled from a matching part of the product. Not right? Ctrl+Z, then paint a slightly different area.')
    } catch (e) {
      setMsg(`Could not fill that area: ${e instanceof Error ? e.message : String(e)}`)
    } finally {
      bump()
    }
  }
  const up = () => {
    const wasFill = !!drag.current && !drag.current.panning && tool === 'fill'
    drag.current = null
    if (wasFill) return fillSelection()
    // A clone stroke's undo step keeps only the photo pixels it changed (from the copy taken at its start).
    const s = stroke.current, w = work.current
    stroke.current = null
    if (!s || !w || s.box.x1 < s.box.x0) return
    const x = Math.max(0, s.box.x0), y = Math.max(0, s.box.y0), x1 = Math.min(w.src.width, s.box.x1), y1 = Math.min(w.src.height, s.box.y1)
    if (x1 > x && y1 > y) s.step.region = { x, y, data: ctx2d(s.src).getImageData(x, y, x1 - x, y1 - y) }
  }

  const aiPass = async () => {
    if (!raw || busy) return
    setBusy(true); setMsg('Getting the AI model ready…')
    try {
      const { removeBackground } = await import('../engine/cutout')
      const img = await removeBackground(originalOf(raw), p => {
        if (p.phase === 'download') setMsg(`Downloading the AI model (first time only)… ${Math.round(p.progress)}%`)
        else if (p.phase === 'working') setMsg('Cutting out your product…')
      })
      const w = work.current
      if (w) { snapshot(); maskFrom(w.mask, img); bump() }
      setMsg('AI pass done. Check the edges with "Show removed areas", then touch up with the brushes.')
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'The background could not be removed.')
    } finally {
      setBusy(false)
    }
  }
  const startOver = () => {
    const w = work.current
    if (!w) return
    const st = snapshot()
    if (st) st.region = { x: 0, y: 0, data: ctx2d(w.src).getImageData(0, 0, w.src.width, w.src.height) }
    ctx2d(w.src).drawImage(w.orig, 0, 0); writeMask(w.mask, w.start); bump()
  }

  const apply = async () => {
    const w = work.current
    if (!w || !raw || busy) return
    setBusy(true)
    try {
      const out = canvas(w.src.width, w.src.height), c = ctx2d(out)
      c.drawImage(w.src, 0, 0); c.globalCompositeOperation = 'destination-in'; c.drawImage(w.mask, 0, 0)
      const im = new Image(); im.src = out.toDataURL('image/png'); await im.decode()
      // The full photo, clone edits included, becomes this cut-out's original for the next visit.
      const full = new Image(); full.src = w.src.toDataURL('image/png'); await full.decode()
      setCutout(im, 'Edit background', full)
      onClose()
    } catch (e) {
      setMsg(`Could not apply: ${e instanceof Error ? e.message : String(e)}`)
      setBusy(false)
    }
  }

  // Keys work inside the studio only, and its undo never reaches the poster's undo.
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    dialog.current?.focus()
    const scroll = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement | null)?.matches?.('input, select')) { if (e.key === 'Escape') { e.stopPropagation(); close.current() } return }
      const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey
      let used = true
      if (k === 'escape' && shapePts.current.length) clearShape() // Esc first cancels a shape in progress
      else if (k === 'backspace' && shapePts.current.length) { shapePts.current = shapePts.current.slice(0, -1); setShapeN(shapePts.current.length); bump() }
      else if (k === 'enter' && shapePts.current.length >= 3) useShape(true)
      else if (k === 'escape') close.current()
      else if (mod && k === 'z') step(!e.shiftKey)
      else if (mod && k === 'y') step(false)
      else if (mod) used = false
      else if (k === 'k') setTool('keep')
      else if (k === 'e') setTool('erase')
      else if (k === 's') setTool('clone')
      else if (k === 'f') setTool('fill')
      else if (k === 'w') setTool('smart')
      else if (k === 'l') setTool('shape')
      else if (k === 'h') setTool('pan')
      else if (k === '[') setSize(s => Math.max(4, s - 6))
      else if (k === ']') setSize(s => Math.min(200, s + 6))
      else used = false
      if (used) { e.preventDefault(); e.stopPropagation() }
    }
    window.addEventListener('keydown', onKey, true)
    return () => { window.removeEventListener('keydown', onKey, true); document.body.style.overflow = scroll; prev?.focus?.() }
    // Set up once: step() and close only read refs.
  }, [])

  const w = work.current
  return (
    <div className="studio-back" role="presentation" onPointerDown={e => { if (e.target === e.currentTarget && !busy) onClose() }}>
      <div className="studio" role="dialog" aria-modal="true" aria-labelledby="studio-title" tabIndex={-1} ref={dialog}>
        <header className="studio-head">
          <h2 id="studio-title">Background studio</h2>
          <div className="bar top">
            <button onClick={onClose} disabled={busy}>Cancel</button>
            <button className="pri" onClick={apply} disabled={busy || !w}>Apply</button>
          </div>
        </header>
        <div className="studio-body">
          <div className="studio-tools">
            <button className="pri" onClick={aiPass} disabled={busy}>{busy ? 'Working…' : 'Remove background (AI)'}</button>
            <div className="seg tools" role="group" aria-label="Tool">
              {TOOLS.map(t => <button key={t.key} className={tool === t.key ? 'on' : undefined} aria-pressed={tool === t.key} title={`${t.name} (${t.keyHint})`} onClick={() => setTool(t.key)}>{t.name}</button>)}
            </div>
            {tool === 'clone' && (
              <div className="clone-box">
                <p className="hint">Copies texture and colour from one spot to another. Alt+click the spot to copy from (on a phone: Pick source, then tap), then paint.</p>
                <button className={picking ? 'pri' : undefined} aria-pressed={picking} onClick={() => setPicking(!picking)}>{picking ? 'Tap the photo…' : 'Pick source'}</button>
              </div>
            )}
            {tool === 'smart' && (
              <div className="clone-box">
                <p className="hint">AI smart select: click a part (the cap, the whole product…) and it is selected for you. Click more spots to add, Alt+click to leave a part out.</p>
                <div className="bar top">
                  <button className="pri" onClick={() => useSmart(true)} disabled={!hasSelection}>Keep selection</button>
                  <button onClick={() => useSmart(false)} disabled={!hasSelection}>Remove selection</button>
                  <button onClick={clearSmart} disabled={!hasSelection}>Clear</button>
                </div>
              </div>
            )}
            {tool === 'shape' && (
              <div className="clone-box">
                <p className="hint">Click the corners of the area, like the cap's straight sides. With 3 or more points, keep it as product or cut it out. Backspace removes the last point; Esc cancels.</p>
                <div className="bar top">
                  <button className="pri" onClick={() => useShape(true)} disabled={shapeN < 3}>Keep shape</button>
                  <button onClick={() => useShape(false)} disabled={shapeN < 3}>Remove shape</button>
                  <button onClick={clearShape} disabled={!shapeN}>Cancel shape</button>
                </div>
              </div>
            )}
            {tool === 'fill' && (
              <div className="clone-box">
                <p className="hint">Paint over a gap or blemish (it shows in blue). A gap left by background removal is restored from your photo, up to the product's outline; a mark on the product is filled from a matching part of it.</p>
              </div>
            )}
            {tool !== 'smart' && tool !== 'shape' && tool !== 'pan' && <>
              <label htmlFor="brush-size">Brush size <span className="val">({size}px)</span></label>
              <input type="range" id="brush-size" min={4} max={200} value={size} onChange={e => setSize(+e.target.value)} />
              <label htmlFor="brush-soft">Softness <span className="val">({soft}%)</span></label>
              <input type="range" id="brush-soft" min={0} max={100} value={soft} onChange={e => setSoft(+e.target.value)} />
            </>}
            <div className="bar">
              <button onClick={() => setZoom(z => Math.max(.5, +(z / 1.4).toFixed(2)))} aria-label="Zoom out">−</button>
              <span className="val">{Math.round(zoom * 100)}%</span>
              <button onClick={() => setZoom(z => Math.min(8, +(z * 1.4).toFixed(2)))} aria-label="Zoom in">+</button>
              <button onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }) }}>Fit</button>
            </div>
            <div className="bar">
              <button onClick={() => step(true)} disabled={!w?.undo.length}>Undo</button>
              <button onClick={() => step(false)} disabled={!w?.redo.length}>Redo</button>
              <button onClick={startOver}>Start over</button>
            </div>
            <label className="chk"><input type="checkbox" checked={showRemoved} onChange={e => setShowRemoved(e.target.checked)} /> Show removed areas (red)</label>
            <label htmlFor="studio-bg">Preview on</label>
            <select id="studio-bg" value={backdrop} onChange={e => setBackdrop(e.target.value as Backdrop)}>
              {Object.entries(BACKDROPS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}
            </select>
            <p className="hint">Keys: W select, K keep, E erase, S clone (Alt+click = source), F fill, L shape, H hand, [ ] brush size, Ctrl+Z undo. Esc closes without changes.</p>
          </div>
          <div className="studio-canvas">
            <canvas ref={view} className={tool === 'pan' ? 'pan' : undefined} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
              onPointerLeave={() => { pointer.current = null; draw() }}
              onWheel={e => { setZoom(z => Math.min(8, Math.max(.5, +(z * (e.deltaY < 0 ? 1.15 : 1 / 1.15)).toFixed(2)))) }}
              aria-label="Photo: paint to keep or erase parts" />
          </div>
        </div>
        <p className="msg studio-msg" role="status">{msg}</p>
      </div>
    </div>
  )
}
