import { useEffect, useMemo, useRef, useState } from 'react'
import type Konva from 'konva'
import { Controls } from './components/Controls'
import { LayersPanel } from './components/LayersPanel'
import { PosterStage } from './components/PosterStage'
import { arrange, buildPoster, clearDrawCache, OUTPUT_W } from './engine/layout'
import { FONTS, RATIOS, type Ratio } from './engine/presets'
import { processProduct } from './engine/product'
import { usePoster } from './store'

const UI_FONTS = ['700 28px Inter', '600 26px Inter']

export default function App() {
  const style = usePoster(s => s.style), raw = usePoster(s => s.raw), logo = usePoster(s => s.logo), set = usePoster(s => s.set)
  const arrangement = usePoster(s => s.arrangement)
  const undo = usePoster(s => s.undo), redo = usePoster(s => s.redo)
  const canUndo = usePoster(s => s.past.length > 0), canRedo = usePoster(s => s.future.length > 0)
  const [product, setProduct] = useState<HTMLCanvasElement | null>(null)
  const [fontsTick, setFontsTick] = useState(0)
  const [msg, setMsg] = useState('')
  const stageRef = useRef<Konva.Stage | null>(null)

  // Canvas text only uses a web font once it has loaded, so redraw when fonts arrive.
  useEffect(() => {
    let live = true
    const bump = () => { if (live) { clearDrawCache(); setFontsTick(t => t + 1) } }
    const loads = [...Object.values(FONTS).map(([w, f]) => `${w} 100px ${f}`), ...UI_FONTS]
      .map(f => document.fonts.load(f).catch(() => null))
    Promise.all(loads).then(bump)
    document.fonts.ready.then(bump).catch(() => null)
    return () => { live = false }
  }, [])

  // Ctrl/Cmd+Z undo; Ctrl/Cmd+Shift+Z or Ctrl+Y redo. Text boxes keep the browser's own typing undo.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return
      if ((e.target as HTMLElement | null)?.matches?.('input[type=text], textarea, [contenteditable]')) return
      const k = e.key.toLowerCase()
      if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo() }
      else if ((k === 'z' && e.shiftKey) || k === 'y') { e.preventDefault(); redo() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [undo, redo])

  // Background removal is a heavy pixel pass, so wait for the slider to settle.
  useEffect(() => {
    if (!raw) { setProduct(null); return }
    const t = setTimeout(() => {
      try {
        setProduct(processProduct(raw, style.rmbg, style.tol))
      } catch (e) {
        setMsg(`Could not prepare the product photo: ${e instanceof Error ? e.message : String(e)}`)
      }
    }, 120)
    return () => clearTimeout(t)
  }, [raw, style.rmbg, style.tol])

  // fontsTick is a dependency only to force a redraw after fonts load.
  const poster = useMemo(() => buildPoster(style, product, logo), [style, product, logo, fontsTick])
  const placed = useMemo(() => arrange(poster, arrangement), [poster, arrangement])

  /** Renders the poster to an image file at the given width, without the selection handles. */
  const render = async (width: number, mimeType: string, quality?: number) => {
    const stage = stageRef.current
    if (!stage) throw new Error('The poster is not ready yet')
    const ui = stage.findOne('.ui')
    ui?.visible(false)
    try {
      return await stage.toBlob({ pixelRatio: width / stage.width(), mimeType, quality }) as Blob
    } finally {
      ui?.visible(true)
    }
  }
  const thumbnail = () => render(240, 'image/jpeg', .8)

  const download = async () => {
    try {
      const blob = await render(OUTPUT_W, 'image/png')
      const name = `${style.brand.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'poster'}-${style.flavor}.png`
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob); a.download = name; a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 1000)
      setMsg(`Saved as ${name}`)
    } catch (e) {
      setMsg(`Download failed: ${e instanceof Error ? e.message : String(e)}`)
    }
  }

  return (
    <>
      <header>
        <h1>Poster Style Copier</h1>
        <p>Copy a reference poster's style onto your own product. The style from your Sprite reference is already loaded. Add your product photo, then change the flavor, colors and text.</p>
      </header>
      <main className="wrap">
        <section className="stage">
          <PosterStage poster={poster} placed={placed} stageRef={stageRef} />
          <div className="bar">
            <button onClick={undo} disabled={!canUndo} title="Undo (Ctrl+Z)">Undo</button>
            <button onClick={redo} disabled={!canRedo} title="Redo (Ctrl+Shift+Z)">Redo</button>
            <button className="pri" onClick={download}>Download PNG</button>
            <select aria-label="Poster size" value={style.ratio} onChange={e => set('ratio', e.target.value as Ratio)}>
              {Object.entries(RATIOS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}
            </select>
          </div>
          <p className="msg" role="status">{[msg, ...poster.errors].filter(Boolean).join(' · ')}</p>
          <LayersPanel placed={placed} />
        </section>
        <Controls thumbnail={thumbnail} />
      </main>
    </>
  )
}
