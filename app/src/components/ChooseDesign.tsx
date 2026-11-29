import { useEffect, useMemo, useRef, useState } from 'react'
import { LAYOUTS } from '../engine/presets'
import { recommend, type DesignOption } from '../engine/recommend'
import { renderThumb } from '../engine/thumb'
import { usePoster } from '../store'
import { ExploreLayouts } from './ExploreLayouts'

const PREVIEW_W = 280
const ids = new WeakMap<object, number>()
let nextId = 1
const idOf = (o: object) => { let i = ids.get(o); if (!i) { i = nextId++; ids.set(o, i) } return i }

/**
 * Step 3: three designs made from the reference (like it, product spotlight, something different), an Auto button,
 * and every layout for people who want to browse. Once a reference and a product photo are both in, the
 * recommended design is applied automatically (one undo step), so the sample layout is only a fallback.
 */
export function ChooseDesign({ product, onDone }: { product: HTMLCanvasElement | null; onDone: () => void }) {
  const reference = usePoster(s => s.reference), raw = usePoster(s => s.raw), style = usePoster(s => s.style)
  const logo = usePoster(s => s.logo), extras = usePoster(s => s.extras), patchStyle = usePoster(s => s.patchStyle)
  const [all, setAll] = useState(false)
  const [previews, setPreviews] = useState<string[]>([])
  const [msg, setMsg] = useState('')

  // Options follow the reference, the product's shape and the poster size, not edits made afterwards.
  const { options, error } = useMemo(() => {
    if (!reference) return { options: [] as DesignOption[], error: '' }
    try {
      return { options: recommend(reference.analysis, reference.colors, usePoster.getState().style, product, reference.preferred), error: '' }
    } catch (e) {
      return { options: [] as DesignOption[], error: `Design options could not be made: ${e instanceof Error ? e.message : String(e)}` }
    }
  }, [reference, product, style.ratio])

  // Previews show each option with the current text, fonts and product (redrawn when those change).
  const styleKey = useMemo(() => JSON.stringify({ ...style, layout: '' }), [style])
  useEffect(() => {
    if (!options.length) { setPreviews([]); return }
    const t = setTimeout(() => {
      try {
        const S = JSON.parse(styleKey)
        setPreviews(options.map(o => renderThumb({ ...S, ...o.patch }, product, logo, PREVIEW_W, undefined, extras).toDataURL('image/jpeg', .85)))
      } catch (e) {
        setMsg(`Previews could not be drawn: ${e instanceof Error ? e.message : String(e)}`)
      }
    }, 200)
    return () => clearTimeout(t)
  }, [options, styleKey, product, logo, extras])

  // Auto: apply the recommended design once per reference + product pair. The short wait lets the cut-out
  // product arrive first, since its shape can change the recommendation.
  const applied = useRef('')
  useEffect(() => {
    if (!reference || !raw || !options.length || reference.applied) return
    const key = `${reference.id}|${idOf(raw)}`
    if (applied.current === key) return
    const t = setTimeout(() => {
      try {
        applied.current = key
        usePoster.getState().markReferenceApplied()
        patchStyle(options[0].patch, `Auto design: ${options[0].title}`)
        setMsg('The recommended design was applied to your poster. Pick another one below, or press Undo.')
      } catch (e) {
        setMsg(`The design could not be applied: ${e instanceof Error ? e.message : String(e)}`)
      }
    }, 500)
    return () => clearTimeout(t)
  }, [reference, raw, options, patchStyle])

  const use = (o: DesignOption) => {
    try {
      patchStyle(o.patch, `Design: ${o.title}`)
      setMsg(`"${o.title}" is on your poster. Fine-tune it in Design, or press Undo.`)
    } catch (e) {
      setMsg(`The design could not be applied: ${e instanceof Error ? e.message : String(e)}`)
    }
  }
  const auto = () => { if (options[0]) { use(options[0]); onDone() } }

  if (!reference) return (
    <>
      <section className="sec choose">
        <h2>Choose a design</h2>
        <p className="msg">Upload a reference in step 1 and CopyCraft suggests three designs made from it. Meanwhile, every layout is below.</p>
      </section>
      <ExploreLayouts product={product} />
    </>
  )

  return (
    <>
      <section className="sec choose">
        <h2>Choose a design</h2>
        <p className="msg">Three designs made from your reference{raw ? ' and your product' : ''}{reference.source === 'claude' ? ', as read by Claude' : ''}. Pick one, or let CopyCraft choose.</p>
        <ul className="options">
          {options.map((o, i) => {
            const inUse = style.layout === o.layout
            return (
              <li key={o.kind} className={inUse ? 'on' : undefined}>
                {previews[i] ? <img src={previews[i]} alt={`Preview: ${o.title}`} /> : <span className="ph" style={{ aspectRatio: style.ratio.replace(':', '/') }} />}
                <div className="otext">
                  <strong>{o.title}</strong>
                  {o.recommended && <span className="chip">Recommended</span>}
                  <small>Layout: {LAYOUTS[o.layout].name}</small>
                  <p>{o.reason}</p>
                  <button className={inUse ? undefined : 'pri'} aria-pressed={inUse} onClick={() => use(o)}>{inUse ? 'In use' : 'Use this design'}</button>
                </div>
              </li>
            )
          })}
        </ul>
        <div className="bar">
          <button onClick={auto} disabled={!options.length}>Auto: pick for me →</button>
          <button aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Hide all layouts' : `See all ${Object.keys(LAYOUTS).length} layouts`}</button>
        </div>
        <p className="msg" role="status">{error || msg}</p>
      </section>
      {all && <ExploreLayouts product={product} />}
    </>
  )
}
