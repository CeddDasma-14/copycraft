import { useEffect, useMemo, useRef, useState } from 'react'
import type Konva from 'konva'
import { Controls } from './components/Controls'
import { LayersPanel } from './components/LayersPanel'
import { PosterStage } from './components/PosterStage'
import { arrange, buildPoster } from './engine/layout'
import { FONTS, RATIOS, type Ratio } from './engine/presets'
import { processProduct } from './engine/product'
import { usePoster } from './store'

const UI_FONTS = ['700 28px Inter', '600 26px Inter']

export default function App() {
  const style = usePoster(s => s.style), raw = usePoster(s => s.raw), set = usePoster(s => s.set)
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
    const bump = () => { if (live) setFontsTick(t => t + 1) }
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
  const poster = useMemo(() => buildPoster(style, product), [style, product, fontsTick])
  const placed = useMemo(() => arrange(poster, arrangement), [poster, arrangement])

  const download = async () => {
    const ui = stageRef.current?.findOne('.ui')
    try {
      const stage = stageRef.current
      if (!stage) throw new Error('The poster is not ready yet')
      ui?.visible(false) // keep the selection handles out of the file
      const blob = await stage.toBlob({ pixelRatio: poster.W / stage.width(), mimeType: 'image/png' }) as Blob
      const name = `${style.brand.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'poster'}-${style.flavor}.png`
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob); a.download = name; a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 1000)
      setMsg(`Saved as ${name}`)
    } catch (e) {
      setMsg(`Download failed: ${e instanceof Error ? e.message : String(e)}`)
    } finally {
      ui?.visible(true)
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
        <Controls />
      </main>
    </>
  )
}
