import { useEffect, useState, type ChangeEvent } from 'react'
import { getPaletteSync } from 'colorthief'
import { forgetKey, loadKey, looksLikeKey, saveKey } from '../engine/apiKey'
import { readImageFile } from '../engine/product'
import { analyzeReference } from '../engine/analyze'
import { recommend } from '../engine/recommend'
import { RECIPE_TITLE, type Style } from '../engine/presets'
import { paletteToRecipe, sanitizeRecipe } from '../engine/recipe'
import { usePoster } from '../store'
import { ImageThumb, SwatchPicker } from './Swatches'

const errText = (e: unknown) => (e instanceof Error ? e.message : String(e))

/** Section 1: copy a reference poster's colours (Color Thief, free) or its whole style (Claude, optional). */
export function ReferencePanel({ onExplore }: { onExplore: () => void }) {
  const recipeTitle = usePoster(s => s.style.recipeTitle), recipe = usePoster(s => s.style.recipe)
  const patchStyle = usePoster(s => s.patchStyle), setSuggested = usePoster(s => s.setSuggested), setRefPalette = usePoster(s => s.setRefPalette), setReference = usePoster(s => s.setReference)
  // The reference picture lives in the store so it survives a page reload (autosave).
  const ref = usePoster(s => s.refImage), setRef = usePoster(s => s.setRefImage)
  const [palette, setPalette] = useState<{ hex: string; share: number }[]>([])
  // After a reload the picture comes back without its swatches: read them again (quick, no AI).
  useEffect(() => {
    if (!ref || palette.length) return
    try {
      setPalette((getPaletteSync(ref, { colorCount: 8 }) ?? []).map(c => ({ hex: c.hex().toLowerCase(), share: c.proportion })).sort((a, b) => b.share - a.share))
    } catch { /* swatches are a convenience; the restored design does not need them */ }
  }, [ref, palette.length])
  const [key, setKey] = useState(loadKey)
  const [keyInput, setKeyInput] = useState('')
  const [remember, setRemember] = useState(false)
  const [busy, setBusy] = useState(false)
  const [picked, setPicked] = useState(false)
  const [msg, setMsg] = useState('')

  const onUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    try {
      const im = await readImageFile(f)
      const colors = getPaletteSync(im, { colorCount: 8 }) ?? []
      setRef(im); setPicked(false)
      const pal = colors.map(c => ({ hex: c.hex().toLowerCase(), share: c.proportion })).sort((a, b) => b.share - a.share)
      setPalette(pal)
      setRefPalette(pal.map(p => p.hex))
      // Read the composition too (free, in the browser): step 3 turns it into three design options.
      try {
        setReference({ analysis: analyzeReference(im), colors: pal.length ? paletteToRecipe(pal).style : {}, source: 'pixels' })
        setMsg('Reference read: its colours and how it is arranged. Next, add your product photo; step 3 then shows three designs made from this reference.')
      } catch (err) {
        setReference(null)
        setMsg(`Colours found, but the layout could not be read (${errText(err)}). You can still pick a layout yourself in step 3.`)
      }
    } catch (err) {
      setMsg(errText(err))
    }
  }

  const useColors = () => {
    try {
      patchStyle(paletteToRecipe(palette).style, 'Reference colours')
      setMsg('Colours applied. Step 3 shows designs that also follow the layout of your reference. Undo puts the old colours back.')
      setPicked(true)
    } catch (err) {
      setMsg(errText(err))
    }
  }

  const useKey = () => {
    const k = keyInput.trim()
    if (!looksLikeKey(k)) { setMsg('That does not look like an Anthropic API key (it starts with "sk-ant-").'); return }
    saveKey(k, remember)
    setKey(k); setKeyInput('')
    setMsg(remember ? 'Key saved on this device.' : 'Key ready for this visit only.')
  }

  const forget = () => { forgetKey(); setKey(''); setMsg('Key removed from this browser.') }

  const extract = async () => {
    if (!ref || !key || busy) return
    setBusy(true)
    setMsg('Reading the style… this takes a few seconds.')
    try {
      const { extractStyle } = await import('../engine/extract')
      const r = sanitizeRecipe(await extractStyle(key, ref, usePoster.getState().style.brand))
      setSuggested(r.layouts ?? [])
      // Claude's composition reading replaces the pixel analysis for the design options in step 3 (more accurate).
      // The poster gets the same layout step 3 marks as Recommended, so the two always agree; Claude's own pick
      // only leads when it matches the composition it described (see recommend()).
      let layoutPatch: Partial<Style> = {}
      if (r.composition) {
        const c = r.composition, base = usePoster.getState().reference?.analysis ?? analyzeReference(ref)
        const textLed = !!c.headline && (!c.product || c.headline.w * c.headline.h > c.product.w * c.product.h * .8)
        const colors = Object.fromEntries((['bg', 'bg2', 'head', 'badge', 'badgeText', 'canTop', 'canBot'] as const).filter(k => r.style[k]).map(k => [k, r.style[k]]))
        const analysis = { ...base, ...c, textLed }, st = usePoster.getState()
        const best = recommend(analysis, colors, { ...st.style, ...r.style }, null, r.layouts?.[0])[0]
        if (best) layoutPatch = best.patch
        setReference({ analysis, colors, source: 'claude', preferred: r.layouts?.[0] })
      }
      patchStyle({ ...r.style, ...layoutPatch }, 'Claude style: ' + (r.title ?? 'reference'))
      setMsg(`Applied "${r.title ?? 'style from your reference'}". Step 3 now shows three designs based on Claude's reading. Undo puts the old look back.`)
    } catch (err) {
      setMsg(errText(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="sec">
      <h2>Reference style</h2>
      <p className="msg">
        Upload a poster you like. Its colours are copied instantly and for free. Claude can also read its whole style
        (optional, uses your own API key).
      </p>
      <div className="bar top">
        {ref && <ImageThumb im={ref} label="Your reference" w={70} h={88} />}
        <label className="file">{ref ? 'Change reference' : 'Upload reference'}<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={onUpload} /></label>
      </div>

      {palette.length > 0 && (
        <>
          <label className="sub">Colours in your reference</label>
          <SwatchPicker colors={palette.map(p => p.hex)} label="Reference colour" onMsg={setMsg} />
          <div className="bar"><button className="pri" onClick={useColors}>Use these colours</button></div>
        </>
      )}

      {ref && (
        <div className="claude">
          <label className="sub">Read the whole style with Claude (optional)</label>
          <p className="privacy-note"><strong>Privacy:</strong> Extract style sends a smaller copy of your reference image to Anthropic (Claude), using your own API key. Your product photo and designs never leave this browser.</p>
          {key ? (
            <>
              <div className="bar top">
                <button className="pri" onClick={extract} disabled={busy}>{busy ? 'Reading the style…' : 'Extract style'}</button>
                <button onClick={forget} disabled={busy}>Forget key</button>
              </div>
              <p className="hint">Uses Claude Opus 5.5 on your Anthropic account, about 2–5 US cents per press.</p>
            </>
          ) : (
            <>
              <label htmlFor="api-key">Your Anthropic API key</label>
              <input type="password" id="api-key" autoComplete="off" spellCheck={false} placeholder="sk-ant-…" value={keyInput}
                onChange={e => setKeyInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') useKey() }} />
              <label className="chk"><input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} /> Remember on this device</label>
              <div className="bar top"><button onClick={useKey} disabled={!keyInput.trim()}>Use this key</button></div>
              <p className="hint">Your key stays in this browser and is sent only to Anthropic. Create one at console.anthropic.com.</p>
            </>
          )}
        </div>
      )}

      <p className="msg" role="status">{msg}</p>
      {picked && <div className="bar top"><button className="pri" onClick={onExplore}>See design options →</button></div>}
      {/* The sample's own recipe is not shown: it would look like a reference is already loaded. */}
      {(ref || recipeTitle !== RECIPE_TITLE) && recipe.length > 0 && <>
        <strong className="rtitle">{recipeTitle}</strong>
        <ul className="recipe">{recipe.map(t => <li key={t}>{t}</li>)}</ul>
      </>}
    </section>
  )
}
