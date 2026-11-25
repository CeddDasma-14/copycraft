import type { PlacedElement } from '../engine/layout'
import { usePoster } from '../store'

/** Lists the poster's layers front to back: select, reorder, hide and lock. */
export function LayersPanel({ placed }: { placed: PlacedElement[] }) {
  const selected = usePoster(s => s.selected), select = usePoster(s => s.select)
  const toggleHidden = usePoster(s => s.toggleHidden), toggleLocked = usePoster(s => s.toggleLocked)
  const moveLayer = usePoster(s => s.moveLayer), resetArrangement = usePoster(s => s.resetArrangement)
  const ids = placed.map(e => e.id)
  const rows = [...placed].reverse()

  return (
    <section className="sec layers">
      <h2>Layers</h2>
      <p className="msg">Click a part on the poster to move, resize or rotate it. Double-click text to retype it.</p>
      <ul>
        {rows.map((el, i) => (
          <li key={el.id} className={[el.id === selected && 'on', el.hidden && 'faded'].filter(Boolean).join(' ') || undefined}>
            <button className="lname" aria-pressed={el.id === selected} onClick={() => select(el.id)}>{el.name}</button>
            <button className="ico" aria-label={`Bring ${el.name} forward`} title="Bring forward" disabled={i === 0} onClick={() => moveLayer(el.id, 1, ids)}>↑</button>
            <button className="ico" aria-label={`Send ${el.name} backward`} title="Send backward" disabled={i === rows.length - 1} onClick={() => moveLayer(el.id, -1, ids)}>↓</button>
            <button className="ico wide" aria-pressed={el.hidden} onClick={() => toggleHidden(el.id)}>{el.hidden ? 'Show' : 'Hide'}</button>
            <button className="ico wide" aria-pressed={el.locked} onClick={() => toggleLocked(el.id)}>{el.locked ? 'Unlock' : 'Lock'}</button>
          </li>
        ))}
      </ul>
      <div className="bar"><button onClick={resetArrangement}>Reset positions and layers</button></div>
    </section>
  )
}
