import { useEffect, useMemo, useState } from 'react'
import { LAYOUTS, type LayoutKey } from '../engine/presets'
import { renderThumb } from '../engine/thumb'
import { usePoster } from '../store'

const KEYS = Object.keys(LAYOUTS) as LayoutKey[]
const THUMB_W = 220

/** Explore: the current style in every layout, Claude's suggestions first. Click one to use it (one undo step). */
export function ExploreLayouts({ product }: { product: HTMLCanvasElement | null }) {
  const style = usePoster(s => s.style), logo = usePoster(s => s.logo), extras = usePoster(s => s.extras)
  const suggested = usePoster(s => s.suggested), set = usePoster(s => s.set)
  const [thumbs, setThumbs] = useState<Partial<Record<LayoutKey, string>>>({})
  const [err, setErr] = useState('')

  // Previews depend on everything except which layout is chosen, so switching layout doesn't redraw them.
  const styleKey = useMemo(() => JSON.stringify({ ...style, layout: '' }), [style])
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const S = JSON.parse(styleKey)
        setThumbs(Object.fromEntries(KEYS.map(k => [k, renderThumb({ ...S, layout: k }, product, logo, THUMB_W, undefined, extras).toDataURL('image/jpeg', .82)])))
        setErr('')
      } catch (e) {
        setErr(`Previews could not be drawn: ${e instanceof Error ? e.message : String(e)}`)
      }
    }, 250)
    return () => clearTimeout(t)
  }, [styleKey, product, logo, extras])

  const order = [...suggested, ...KEYS.filter(k => !suggested.includes(k))]
  const tag = (k: LayoutKey) => (suggested[0] === k ? 'Suggested' : suggested.includes(k) ? 'Also fits' : '')

  return (
    <section className="sec explore">
      <h2>Explore layouts</h2>
      <p className="msg">
        {suggested.length ? 'Claude\'s picks for your reference come first. ' : ''}
        Your colours, fonts and product in every layout. Click one to use it.
      </p>
      <ul className="thumbs">
        {order.map(k => (
          <li key={k}>
            <button className={style.layout === k ? 'on' : undefined} aria-pressed={style.layout === k} onClick={() => set('layout', k)}
              title={LAYOUTS[k].desc}>
              {thumbs[k] ? <img src={thumbs[k]} alt="" /> : <span className="ph" style={{ aspectRatio: style.ratio.replace(':', '/') }} />}
              <span className="tname">{LAYOUTS[k].name}<small>{LAYOUTS[k].use}</small>{tag(k) && <em>{tag(k)}</em>}</span>
            </button>
          </li>
        ))}
      </ul>
      {err && <p className="msg" role="status">{err}</p>}
    </section>
  )
}
