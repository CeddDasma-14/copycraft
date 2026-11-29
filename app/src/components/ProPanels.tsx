import { useState } from 'react'
import type { PlacedElement } from '../engine/layout'
import { usePoster } from '../store'
import { LayersPanel } from './LayersPanel'
import { SwatchPicker } from './Swatches'

type Tab = 'layers' | 'history' | 'swatches'
const OPEN_KEY = 'psc:advanced'

/** Whether this viewer left the advanced panels open (a per-browser convenience; closed by default). */
function loadOpen(): boolean {
  try { return localStorage.getItem(OPEN_KEY) === '1' } catch { return false }
}

function saveOpen(open: boolean) {
  try { localStorage.setItem(OPEN_KEY, open ? '1' : '0') } catch { /* storage blocked: the panel state just isn't remembered */ }
}

const TABS: { key: Tab; name: string }[] = [{ key: 'layers', name: 'Layers' }, { key: 'history', name: 'History' }, { key: 'swatches', name: 'Swatches' }]

/** Every step so far, oldest first; click one to jump back (or forward) to it. */
function HistoryPanel() {
  const past = usePoster(s => s.past), future = usePoster(s => s.future), jumpTo = usePoster(s => s.jumpTo)
  const now = past.length
  const rows = [
    { label: 'Start', index: 0 },
    ...past.map((p, i) => ({ label: p.label, index: i + 1 })),
    ...future.map((f, j) => ({ label: f.label, index: now + j + 1 })),
  ]
  return (
    <div className="history">
      <p className="msg">Click a step to go back to it. Steps after it stay until you make a new change.</p>
      <ol>
        {rows.map(r => (
          <li key={r.index} className={[r.index === now && 'on', r.index > now && 'ahead'].filter(Boolean).join(' ') || undefined}>
            <button aria-current={r.index === now ? 'step' : undefined} onClick={() => jumpTo(r.index)}>
              <span className="hnum">{r.index}</span>{r.label}
            </button>
          </li>
        ))}
      </ol>
      {past.length >= 100 && <p className="hint">Only the last 100 steps are kept.</p>}
    </div>
  )
}

/** Brand, reference and recent colours in one place; click one to use it anywhere on the poster. */
function SwatchesPanel() {
  const kit = usePoster(s => s.kit), refPalette = usePoster(s => s.refPalette), recent = usePoster(s => s.recentColors)
  const [msg, setMsg] = useState('')
  const groups = [
    { name: 'Brand colours', colors: kit?.palette ?? [], empty: 'Save a brand kit (Design step) to see your brand colours here.' },
    { name: 'From your reference', colors: refPalette, empty: 'Upload a reference (step 1) to see its colours here.' },
    { name: 'Recently used', colors: recent, empty: 'Colours you pick will appear here.' },
  ]
  return (
    <div className="swatch-panel">
      {groups.map(g => (
        <div key={g.name}>
          <label className="sub">{g.name}</label>
          {g.colors.length ? <SwatchPicker colors={g.colors} label={g.name} onMsg={setMsg} /> : <p className="hint">{g.empty}</p>}
        </div>
      ))}
      <p className="msg" role="status">{msg}</p>
    </div>
  )
}

/** Photoshop-style docked panels under the poster: Layers, History and Swatches. Collapsed until asked for, so first-time users see only the basics. */
export function ProPanels({ placed }: { placed: PlacedElement[] }) {
  const [tab, setTab] = useState<Tab>('layers')
  const [open, setOpen] = useState(loadOpen)
  const toggle = () => { setOpen(!open); saveOpen(!open) }
  if (!open) return (
    <section className="sec pro closed">
      <button className="adv" aria-expanded={false} onClick={toggle}>
        <span><strong>Advanced editing</strong><small>Layers, opacity, blend modes, History and Swatches</small></span><span aria-hidden="true">▾</span>
      </button>
    </section>
  )
  return (
    <section className="sec pro">
      <button className="adv" aria-expanded={true} onClick={toggle}>
        <span><strong>Advanced editing</strong></span><span aria-hidden="true">▴</span>
      </button>
      <div className="tabs" role="tablist" aria-label="Panels">
        {TABS.map(t => (
          <button key={t.key} role="tab" aria-selected={tab === t.key} className={tab === t.key ? 'on' : undefined} onClick={() => setTab(t.key)}>{t.name}</button>
        ))}
      </div>
      <div role="tabpanel" hidden={tab !== 'layers'}><LayersPanel placed={placed} /></div>
      <div role="tabpanel" hidden={tab !== 'history'}><HistoryPanel /></div>
      <div role="tabpanel" hidden={tab !== 'swatches'}><SwatchesPanel /></div>
    </section>
  )
}
