import { useState } from 'react'
import { exportFiles, saveFiles, type ExportFormat } from '../engine/export'
import { dims, OUTPUT_W } from '../engine/layout'
import { RATIOS, type Ratio } from '../engine/presets'
import { usePoster } from '../store'

const FORMATS: Record<ExportFormat, { name: string; note: string }> = {
  png: { name: 'PNG', note: 'Best quality, for social media and the web' },
  jpg: { name: 'JPG', note: 'Smaller files, quick to send' },
  pdf: { name: 'PDF', note: 'For printing; one page per size' },
}

/** Download the poster as PNG, JPG or PDF, in one or several sizes at once. */
export function ExportPanel({ product }: { product: HTMLCanvasElement | null }) {
  const style = usePoster(s => s.style), logo = usePoster(s => s.logo), extras = usePoster(s => s.extras)
  const arrangement = usePoster(s => s.arrangement)
  const [format, setFormat] = useState<ExportFormat>('png')
  const [ratios, setRatios] = useState<Ratio[]>([style.ratio])
  const [large, setLarge] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const width = large ? OUTPUT_W * 2 : OUTPUT_W
  const files = format === 'pdf' ? 1 : ratios.length

  const toggle = (r: Ratio) => setRatios(rs => (rs.includes(r) ? rs.filter(x => x !== r) : (Object.keys(RATIOS) as Ratio[]).filter(x => x === r || rs.includes(x))))

  const run = async () => {
    if (!ratios.length) { setMsg('Choose at least one size.'); return }
    setBusy(true)
    setMsg('Preparing your files…')
    try {
      const out = await exportFiles({ style, product, logo, extras, arrangement, ratios, format, width })
      await saveFiles(out)
      setMsg(out.length > 1 ? `Saved ${out.length} files: ${out.map(f => f.name).join(', ')}. If your browser asks, allow multiple downloads.` : `Saved ${out[0].name}.`)
    } catch (e) {
      setMsg(`Export failed: ${e instanceof Error ? e.message : String(e)}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="sec export">
      <h2>Export</h2>
      <label className="sub">Format</label>
      <div className="seg" role="radiogroup" aria-label="Format">
        {(Object.keys(FORMATS) as ExportFormat[]).map(f => (
          <button key={f} role="radio" aria-checked={format === f} className={format === f ? 'on' : undefined} onClick={() => setFormat(f)}>{FORMATS[f].name}</button>
        ))}
      </div>
      <p className="hint">{FORMATS[format].note}.</p>

      <label className="sub">Sizes</label>
      {(Object.keys(RATIOS) as Ratio[]).map(r => {
        const [w, h] = dims(r, width / OUTPUT_W)
        return (
          <label key={r} className="chk">
            <input type="checkbox" checked={ratios.includes(r)} onChange={() => toggle(r)} /> {RATIOS[r]} <span className="val">· {w}×{h}</span>
          </label>
        )
      })}
      <label className="chk"><input type="checkbox" checked={large} onChange={e => setLarge(e.target.checked)} /> Large (2160 px wide, for print)</label>

      <div className="bar">
        <button className="pri" onClick={run} disabled={busy || !ratios.length}>
          {busy ? 'Preparing…' : `Download ${files} ${files === 1 ? 'file' : 'files'}`}
        </button>
      </div>
      <p className="msg" role="status">{msg}</p>
    </section>
  )
}
