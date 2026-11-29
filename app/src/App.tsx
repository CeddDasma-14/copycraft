import { useEffect, useMemo, useRef, useState } from 'react'
import type Konva from 'konva'
import { Controls } from './components/Controls'
import { ProPanels } from './components/ProPanels'
import { PosterStage } from './components/PosterStage'
import { arrange, buildPoster, clearDrawCache, OUTPUT_W, RES } from './engine/layout'
import { loadSavedFonts } from './engine/fonts'
import { restoreSession, startAutosave } from './engine/autosave'
import { exportFiles, saveFiles } from './engine/export'
import { adjustProduct, isNeutral } from './engine/adjust'
import { fontSpec, RATIOS, type Ratio } from './engine/presets'
import { processProduct } from './engine/product'
import { usePoster } from './store'

const UI_FONTS = ['700 28px Inter', '600 26px Inter']

export default function App() {
  const style = usePoster(s => s.style), raw = usePoster(s => s.raw), logo = usePoster(s => s.logo), set = usePoster(s => s.set)
  const arrangement = usePoster(s => s.arrangement), extras = usePoster(s => s.extras), addFonts = usePoster(s => s.addFonts)
  const undo = usePoster(s => s.undo), redo = usePoster(s => s.redo), startFresh = usePoster(s => s.startFresh)
  const canUndo = usePoster(s => s.past.length > 0), canRedo = usePoster(s => s.future.length > 0)
  const [product, setProduct] = useState<HTMLCanvasElement | null>(null)
  const [fontsTick, setFontsTick] = useState(0)
  const [msg, setMsg] = useState('')
  const stageRef = useRef<Konva.Stage | null>(null)

  // Work in progress survives a reload: restore the last session first, then keep saving changes. Starting the
  // autosave only after the restore means the blank start-up state never overwrites the saved work.
  useEffect(() => {
    let stop: (() => void) | null = null, live = true
    restoreSession()
      .then(restored => {
        if (!live) return
        if (restored) { setMsg('Your work from last time is back.'); setTimeout(() => setMsg(''), 6000) }
        stop = startAutosave(setMsg)
      })
      .catch(() => { if (live) stop = startAutosave(setMsg) })
    return () => { live = false; stop?.() }
  }, [])

  // Fonts uploaded earlier are stored in this browser; register them so saved designs render with them.
  useEffect(() => {
    loadSavedFonts().then(names => { if (names.length) { addFonts(names); clearDrawCache(); setFontsTick(t => t + 1) } })
      .catch(() => null)
  }, [addFonts])

  // Canvas text only uses a web font once it has loaded, so load the poster's fonts on demand and redraw when they arrive.
  useEffect(() => {
    let live = true
    const [hw, hf] = fontSpec(style.font), [, bf] = fontSpec(style.bodyFont)
    const wanted = [`${hw} 100px ${hf}`, `400 100px ${bf}`, `600 100px ${bf}`, `700 100px ${bf}`, ...UI_FONTS]
    // document.fonts.check() reports fonts as ready before they download, so always load (instant when cached)
    // and redraw only if new font files actually arrived.
    const loadedCount = () => [...document.fonts].filter(f => f.status === 'loaded').length
    const before = loadedCount()
    Promise.all(wanted.map(f => document.fonts.load(f).catch(() => null)))
      .then(() => { if (live && loadedCount() !== before) { clearDrawCache(); setFontsTick(t => t + 1) } })
    return () => { live = false }
  }, [style.font, style.bodyFont])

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

  // Product colour (colorize, hue, saturation, brightness, contrast) is applied on top of the prepared photo,
  // after the sliders settle; the original photo is never changed.
  const { pColorOn, pColor, pStrength, pHue, pSat, pBright, pContrast } = style
  const [shown, setShown] = useState<HTMLCanvasElement | null>(null)
  useEffect(() => {
    const a = { pColorOn, pColor, pStrength, pHue, pSat, pBright, pContrast }
    if (!product || isNeutral(a)) { setShown(product); return }
    const t = setTimeout(() => {
      try {
        setShown(adjustProduct(product, a))
      } catch (e) {
        setMsg(`Could not recolour the product: ${e instanceof Error ? e.message : String(e)}`)
      }
    }, 60)
    return () => clearTimeout(t)
  }, [product, pColorOn, pColor, pStrength, pHue, pSat, pBright, pContrast])

  // fontsTick is a dependency only to force a redraw after fonts load.
  const poster = useMemo(() => buildPoster(style, shown, logo, RES, extras), [style, shown, logo, extras, fontsTick])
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

  // Quick download of the poster as shown (PNG, current size). The Export step offers JPG/PDF and several sizes.
  const download = async () => {
    try {
      const files = await exportFiles({ style, product: shown, logo, extras, arrangement, ratios: [style.ratio], format: 'png', width: OUTPUT_W })
      await saveFiles(files)
      setMsg(`Saved as ${files[0].name}`)
      setTimeout(() => setMsg(''), 5000)
    } catch (e) {
      setMsg(`Download failed: ${e instanceof Error ? e.message : String(e)}`)
    }
  }

  return (
    <>
      <header>
        <h1><img className="mark" src="/favicon.svg" alt="" width={40} height={40} />CopyCraft</h1>
        <p className="slogan">Your product. Any style. Ready to post.</p>
        <p>Turn design inspiration into original posters, thumbnails, sale graphics and social content in minutes: upload a design you like, add your product photo, pick a layout and fine-tune it.</p>
      </header>
      <main className="wrap">
        <section className="stage">
          {style.sample && !raw && (
            <p className="sample-note">
              <span className="chip">Sample</span>
              <span>An example design to show what CopyCraft makes. Add your product photo, or</span>
              <button onClick={startFresh}>Start fresh</button>
            </p>
          )}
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
          <ProPanels placed={placed} />
        </section>
        <Controls thumbnail={thumbnail} product={shown} />
      </main>
    </>
  )
}
