import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import type { PlacedElement } from '../engine/layout'
import { BLENDS } from '../engine/presets'
import { readImageFile } from '../engine/product'
import { usePoster } from '../store'

/** A small preview of one layer (redrawn only when the layer's picture changes). */
function LayerThumb({ image }: { image: HTMLCanvasElement }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const cv = ref.current, c = cv?.getContext('2d')
    if (!cv || !c) return
    const s = Math.min(cv.width / image.width, cv.height / image.height)
    c.clearRect(0, 0, cv.width, cv.height)
    c.drawImage(image, (cv.width - image.width * s) / 2, (cv.height - image.height * s) / 2, image.width * s, image.height * s)
  }, [image])
  return <canvas ref={ref} className="lthumb" width={64} height={48} aria-hidden="true" />
}

/** Opacity and blend mode for the selected layer. */
function LayerProps({ el }: { el: PlacedElement }) {
  const setLayerProps = usePoster(s => s.setLayerProps)
  return (
    <div className="lprops" aria-label={`Settings for ${el.name}`}>
      <strong>{el.name}</strong>
      <div className="row">
        <div>
          <label htmlFor="layer-opacity">Opacity <span className="val">({Math.round(el.opacity * 100)}%)</span></label>
          <input type="range" id="layer-opacity" min={0} max={100} value={Math.round(el.opacity * 100)}
            onChange={e => setLayerProps(el.id, { opacity: +e.target.value / 100 }, el.name)} />
        </div>
        <div>
          <label htmlFor="layer-blend">Blend mode</label>
          <select id="layer-blend" value={el.blend} onChange={e => setLayerProps(el.id, { blend: e.target.value }, el.name)}>
            {Object.entries(BLENDS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}
          </select>
        </div>
      </div>
    </div>
  )
}

/** Lists the poster's layers front to back with previews: select, reorder, hide, lock, opacity and blend mode. */
export function LayersPanel({ placed }: { placed: PlacedElement[] }) {
  const selected = usePoster(s => s.selected), select = usePoster(s => s.select)
  const toggleHidden = usePoster(s => s.toggleHidden), toggleLocked = usePoster(s => s.toggleLocked)
  const moveLayer = usePoster(s => s.moveLayer), resetArrangement = usePoster(s => s.resetArrangement)
  const addExtra = usePoster(s => s.addExtra), removeExtra = usePoster(s => s.removeExtra)
  const [msg, setMsg] = useState('')

  const onAdd = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    try {
      addExtra(await readImageFile(f))
      setMsg('Image added in the middle. Drag it into place and resize it with the corner handles.')
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Could not open that image.')
    }
  }
  const ids = placed.map(e => e.id)
  const rows = [...placed].reverse()
  const sel = placed.find(e => e.id === selected)

  return (
    <div className="layers">
      <p className="msg">Click a part on the poster (or a row here) to select it. Double-click text to retype it.</p>
      <div className="bar top">
        <label className="file">Add image<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={onAdd} /></label>
      </div>
      {msg && <p className="msg" role="status">{msg}</p>}
      {sel ? <LayerProps el={sel} /> : <p className="hint">Select a layer to change its opacity and blend mode.</p>}
      <ul>
        {rows.map((el, i) => (
          <li key={el.id} className={[el.id === selected && 'on', el.hidden && 'faded'].filter(Boolean).join(' ') || undefined}>
            <LayerThumb image={el.image} />
            <button className="lname" aria-pressed={el.id === selected} onClick={() => select(el.id)}>{el.name}</button>
            <button className="ico" aria-label={`Bring ${el.name} forward`} title="Bring forward" disabled={i === 0} onClick={() => moveLayer(el.id, 1, ids)}>↑</button>
            <button className="ico" aria-label={`Send ${el.name} backward`} title="Send backward" disabled={i === rows.length - 1} onClick={() => moveLayer(el.id, -1, ids)}>↓</button>
            <button className="ico wide" aria-pressed={el.hidden} onClick={() => toggleHidden(el.id)}>{el.hidden ? 'Show' : 'Hide'}</button>
            <button className="ico wide" aria-pressed={el.locked} onClick={() => toggleLocked(el.id)}>{el.locked ? 'Unlock' : 'Lock'}</button>
            {el.id.startsWith('extra-') && <button className="ico wide" aria-label={`Remove ${el.name}`} onClick={() => removeExtra(el.id)}>Remove</button>}
          </li>
        ))}
      </ul>
      <div className="bar"><button onClick={resetArrangement}>Reset positions and layers</button></div>
    </div>
  )
}
