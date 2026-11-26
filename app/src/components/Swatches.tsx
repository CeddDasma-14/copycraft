import { useEffect, useRef, useState } from 'react'
import { usePoster } from '../store'

const COLOR_ROLES = [
  ['bg', 'Background'], ['head', 'Headline'], ['badge', 'Price badge'], ['badgeText', 'Badge text'], ['canTop', 'Can top'], ['canBot', 'Can bottom'],
] as const

/** Clickable colour squares: pick one, then use it for any colour on the poster (one undo step) or copy its code. */
export function SwatchPicker({ colors, label, onMsg }: { colors: string[]; label: string; onMsg: (m: string) => void }) {
  const set = usePoster(s => s.set)
  const [picked, setPicked] = useState<string | null>(null)

  const copy = async (c: string) => {
    try {
      await navigator.clipboard.writeText(c)
      onMsg(`Copied ${c}.`)
    } catch {
      onMsg(`Could not copy. The colour code is ${c}.`)
    }
  }

  return (
    <>
      <div className="swatches" role="group" aria-label={`${label}. Click one to use it.`}>
        {colors.map(c => (
          <button key={c} className={c === picked ? 'on' : undefined} style={{ background: c }} title={c}
            aria-label={`${label}: ${c}`} aria-expanded={c === picked} onClick={() => setPicked(c === picked ? null : c)} />
        ))}
      </div>
      {picked ? (
        <div className="use-color">
          <span>Use <code>{picked}</code> for:</span>
          {COLOR_ROLES.map(([k, name]) => (
            <button key={k} onClick={() => { set(k, picked); onMsg(`${name} set to ${picked}.`) }}>{name}</button>
          ))}
          <button onClick={() => copy(picked)}>Copy code</button>
        </div>
      ) : (
        <p className="hint">Click a colour to use it on this poster.</p>
      )}
    </>
  )
}

/** Draws an image into a small canvas (its file address is released after loading, so an <img> can't show it). */
export function ImageThumb({ im, label, w = 112, h = 88 }: { im: HTMLImageElement; label: string; w?: number; h?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const cv = ref.current, c = cv?.getContext('2d')
    if (!cv || !c) return
    const s = Math.min(cv.width / im.naturalWidth, cv.height / im.naturalHeight)
    c.clearRect(0, 0, cv.width, cv.height)
    c.drawImage(im, (cv.width - im.naturalWidth * s) / 2, (cv.height - im.naturalHeight * s) / 2, im.naturalWidth * s, im.naturalHeight * s)
  }, [im])
  return <canvas ref={ref} className="logo-thumb" width={w} height={h} role="img" aria-label={label} />
}
