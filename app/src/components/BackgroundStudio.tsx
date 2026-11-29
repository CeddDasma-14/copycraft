import { useCallback, useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { processProduct } from '../engine/product'
import { originalOf, usePoster } from '../store'

type Tool = 'keep' | 'erase' | 'pan'
type Backdrop = 'checks' | 'white' | 'dark' | 'poster'

/** Longest side of the working copy; the poster never needs more (photos are drawn at most 2400 px). */
const MAX = 2048
const HISTORY = 20
const TOOLS: { key: Tool; name: string; keyHint: string }[] = [
  { key: 'keep', name: 'Keep brush', keyHint: 'K' }, { key: 'erase', name: 'Erase brush', keyHint: 'E' }, { key: 'pan', name: 'Hand', keyHint: 'H' },
]
const BACKDROPS: Record<Backdrop, string> = { checks: 'Checks', white: 'White', dark: 'Dark', poster: 'Poster colour' }

interface Work { src: HTMLCanvasElement; mask: HTMLCanvasElement; start: Uint8Array; undo: Uint8Array[]; redo: Uint8Array[] }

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
  const drag = useRef<{ last: { x: number; y: number }; panning: boolean; startPan: { x: number; y: number }; at: { x: number; y: number } } | null>(null)
  const bump = () => setVer(v => v + 1)
  // The parent passes a new function each render; read the latest one so the key handler is set up only once.
  const close = useRef(onClose)
  close.current = onClose

  // Working copy: the original photo plus a mask taken from the current cut-out (or simple removal, or nothing).
  useEffect(() => {
    if (!raw) return
    try {
      const original = originalOf(raw), w = original.naturalWidth, h = original.naturalHeight, s = Math.min(1, MAX / Math.max(w, h))
      const src = canvas(Math.round(w * s), Math.round(h * s)), mask = canvas(src.width, src.height)
      ctx2d(src).drawImage(original, 0, 0, src.width, src.height)
      maskFrom(mask, raw !== original ? raw : rmbg ? processProduct(original, true, tol, false) : null)
      const start = readMask(mask)
      work.current = { src, mask, start, undo: [], redo: [] }
      bump()
    } catch (e) {
      setMsg(`The photo could not be opened here: ${e instanceof Error ? e.message : String(e)}`)
    }
  }, [raw, rmbg, tol])

  const snapshot = () => {
    const w = work.current
    if (!w) return
    w.undo.push(readMask(w.mask)); if (w.undo.length > HISTORY) w.undo.shift()
    w.redo = []
  }
  const step = (back: boolean) => {
    const w = work.current
    if (!w) return
    const from = back ? w.undo : w.redo, to = back ? w.redo : w.undo
    const s = from.pop()
    if (!s) return
    to.push(readMask(w.mask)); writeMask(w.mask, s); bump()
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
    const p = pointer.current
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
  const stamp = (x: number, y: number, r: number) => {
    const w = work.current
    if (!w) return
    const c = ctx2d(w.mask)
    c.globalCompositeOperation = tool === 'keep' ? 'source-over' : 'destination-out'
    const inner = r * (1 - soft / 100), g = c.createRadialGradient(x, y, Math.max(0, inner), x, y, r)
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)')
    c.fillStyle = soft ? g : '#fff'; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill()
    c.globalCompositeOperation = 'source-over'
  }
  const line = (a: { x: number; y: number }, b: { x: number; y: number }, r: number) => {
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / Math.max(1, r * .25)))
    for (let i = 1; i <= n; i++) stamp(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n, r)
  }

  const down = (e: RPointerEvent<HTMLCanvasElement>) => {
    const p = toImage(e)
    if (!p || busy) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const panning = tool === 'pan' || e.button === 1
    drag.current = { last: p, panning, startPan: pan, at: p.screen }
    if (!panning) { snapshot(); stamp(p.x, p.y, size / 2 / p.scale); bump() }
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
  const up = () => { drag.current = null }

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
  const startOver = () => { const w = work.current; if (w) { snapshot(); writeMask(w.mask, w.start); bump() } }

  const apply = async () => {
    const w = work.current
    if (!w || !raw || busy) return
    setBusy(true)
    try {
      const out = canvas(w.src.width, w.src.height), c = ctx2d(out)
      c.drawImage(w.src, 0, 0); c.globalCompositeOperation = 'destination-in'; c.drawImage(w.mask, 0, 0)
      const im = new Image(); im.src = out.toDataURL('image/png'); await im.decode()
      setCutout(im, 'Edit background')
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
      if (k === 'escape') close.current()
      else if (mod && k === 'z') step(!e.shiftKey)
      else if (mod && k === 'y') step(false)
      else if (mod) used = false
      else if (k === 'k') setTool('keep')
      else if (k === 'e') setTool('erase')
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
            <label htmlFor="brush-size">Brush size <span className="val">({size}px)</span></label>
            <input type="range" id="brush-size" min={4} max={200} value={size} onChange={e => setSize(+e.target.value)} />
            <label htmlFor="brush-soft">Softness <span className="val">({soft}%)</span></label>
            <input type="range" id="brush-soft" min={0} max={100} value={soft} onChange={e => setSoft(+e.target.value)} />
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
            <p className="hint">Keys: K keep, E erase, H hand, [ ] brush size, Ctrl+Z undo. Esc closes without changes.</p>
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
