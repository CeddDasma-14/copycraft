import { useState, type ChangeEvent } from 'react'
import { FL, FONTS, FR, RECIPE, RECIPE_TITLE, type FlavorKey, type FontKey, type FruitKey, type Style } from '../engine/presets'
import { readImageFile } from '../engine/product'
import { usePoster } from '../store'
import { BrandKitPanel } from './BrandKitPanel'
import { SavedDesigns } from './SavedDesigns'

type KeysOf<V> = { [K in keyof Style]: Style[K] extends V ? K : never }[keyof Style]

function Text({ k, label }: { k: KeysOf<string>; label: string }) {
  const v = usePoster(s => s.style[k]), set = usePoster(s => s.set)
  return <div><label htmlFor={k}>{label}</label><input type="text" id={k} value={v} onChange={e => set(k, e.target.value)} /></div>
}

function Color({ k, label }: { k: KeysOf<string>; label: string }) {
  const v = usePoster(s => s.style[k]), set = usePoster(s => s.set)
  return <div><label htmlFor={k}>{label}</label><input type="color" id={k} list="brand-colors" value={v} onChange={e => set(k, e.target.value)} /></div>
}

function Check({ k, label }: { k: KeysOf<boolean>; label: string }) {
  const v = usePoster(s => s.style[k]), set = usePoster(s => s.set)
  return <label className="chk"><input type="checkbox" checked={v} onChange={e => set(k, e.target.checked)} /> {label}</label>
}

function Range({ k, label, min, max, unit, disabled }: { k: KeysOf<number>; label: string; min: number; max: number; unit?: string; disabled?: boolean }) {
  const v = usePoster(s => s.style[k]), set = usePoster(s => s.set)
  return (
    <>
      <label htmlFor={k} className={disabled ? 'off' : undefined}>{label}{unit && <> <span className="val">({v}{unit})</span></>}</label>
      <input type="range" id={k} min={min} max={max} value={v} disabled={disabled} onChange={e => set(k, +e.target.value)} />
    </>
  )
}

function Pick<O extends Record<string, unknown>>({ k, label, options, name }: { k: KeysOf<string>; label: string; options: O; name: (key: keyof O & string) => string }) {
  const v = usePoster(s => s.style[k]), set = usePoster(s => s.set)
  return (
    <div>
      <label htmlFor={k}>{label}</label>
      <select id={k} value={v} onChange={e => set(k, e.target.value as never)}>
        {Object.keys(options).map(o => <option key={o} value={o}>{name(o)}</option>)}
      </select>
    </div>
  )
}

const fruitName = (k: string) => FR[k as FruitKey].n

export function Controls({ thumbnail }: { thumbnail: () => Promise<Blob> }) {
  const flavor = usePoster(s => s.style.flavor), applyFlavor = usePoster(s => s.applyFlavor)
  const palette = usePoster(s => s.kit?.palette)
  const raw = usePoster(s => s.raw), setRaw = usePoster(s => s.setRaw), reset = usePoster(s => s.reset)
  const rmbg = usePoster(s => s.style.rmbg)
  const [msg, setMsg] = useState('')

  const onProduct = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    try {
      setRaw(await readImageFile(f))
      setMsg('')
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Could not open that image.')
    }
  }

  return (
    <div className="ctl">
      <section className="sec">
        <h2>1. Reference style</h2>
        <strong className="rtitle">{RECIPE_TITLE}</strong>
        <ul className="recipe">{RECIPE.map(t => <li key={t}>{t}</li>)}</ul>
      </section>

      <section className="sec">
        <h2>2. Your product</h2>
        <div className="bar top">
          <label className="file">Upload product photo<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={onProduct} /></label>
          {raw && <button onClick={() => setRaw(null)}>Use sample can</button>}
        </div>
        <p className="msg" role="status">{msg || 'Best with a cut-out PNG. For a photo on a white background, turn on removal.'}</p>
        <Check k="rmbg" label="Remove white background" />
        <Range k="tol" label="Removal strength" min={5} max={80} disabled={!rmbg} />
        <div className="row"><Text k="brand" label="Brand name" /><Text k="flavorName" label="Flavor label (on can)" /></div>
      </section>

      <section className="sec">
        <h2>3. Flavor and colors</h2>
        <label htmlFor="flavor">Flavor preset</label>
        <select id="flavor" value={flavor} onChange={e => applyFlavor(e.target.value as FlavorKey)}>
          {Object.keys(FL).map(k => <option key={k} value={k}>{FL[k as FlavorKey].n}</option>)}
        </select>
        <div className="row">
          <Pick k="slice" label="Floating slices" options={FR} name={fruitName} />
          <Pick k="corner" label="Corner fruit" options={FR} name={fruitName} />
        </div>
        <datalist id="brand-colors">{palette?.map(c => <option key={c} value={c} />)}</datalist>
        <div className="colors">
          <Color k="bg" label="Background" /><Color k="head" label="Headline" /><Color k="badge" label="Price badge" />
          <Color k="canTop" label="Can top" /><Color k="canBot" label="Can bottom" /><Color k="badgeText" label="Badge text" />
        </div>
      </section>

      <section className="sec">
        <h2>4. Text</h2>
        <div className="row"><Text k="h1" label="Headline line 1" /><Text k="h2" label="Headline line 2" /></div>
        <Pick k="font" label="Headline font" options={FONTS} name={(k: FontKey) => k} />
        <div className="row"><Text k="cur" label="Currency" /><Text k="price" label="Price" /></div>
        <div className="row"><Text k="tagline" label="Tagline" /><Text k="mark" label="Corner mark" /></div>
      </section>

      <section className="sec">
        <h2>5. Layout and effects</h2>
        <Range k="tilt" label="Product tilt" min={-30} max={30} unit="°" />
        <Range k="scale" label="Product size" min={60} max={130} unit="%" />
        <div className="chks">
          <Check k="droplets" label="Water droplets" /><Check k="mint" label="Mint leaves" />
          <Check k="showSlices" label="Floating slices" /><Check k="showCorners" label="Corner fruit" />
          <Check k="blurCorners" label="Blur corners" /><Check k="showBadge" label="Price badge" />
        </div>
        <div className="bar"><button onClick={reset}>Reset to reference style</button></div>
      </section>

      <BrandKitPanel />
      <SavedDesigns thumbnail={thumbnail} />
    </div>
  )
}
