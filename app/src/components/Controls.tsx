import { useState, type ChangeEvent } from 'react'
import { ACCENTS, allFontNames, BADGES, BG_STYLES, DECOR_GROUPS, decorName, FL, LAYOUTS, PRODUCT_TYPES, SHADOWS, TEXT_SHADOWS, TEXTURES, THEMES, type AccentKey, type FlavorKey, type ProductType, type Style, type ThemeKey } from '../engine/presets'
import { NEUTRAL_ADJUST } from '../engine/adjust'
import { addFontFile } from '../engine/fonts'
import { readImageFile } from '../engine/product'
import { usePoster } from '../store'
import { BrandKitPanel } from './BrandKitPanel'
import { BackgroundStudio } from './BackgroundStudio'
import { ChooseDesign } from './ChooseDesign'
import { ExportPanel } from './ExportPanel'
import { ReferencePanel } from './ReferencePanel'
import { loadStep, saveStep, StepNav, Steps, type StepKey } from './Steps'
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
      <label htmlFor={k} className={disabled ? 'off' : undefined}>{label}{unit !== undefined && <> <span className="val">({v}{unit})</span></>}</label>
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

/** A decoration picker grouped into shapes, nature, fun and fruit. */
function DecorPick({ k, label }: { k: 'slice' | 'corner'; label: string }) {
  const v = usePoster(s => s.style[k]), set = usePoster(s => s.set)
  return (
    <div>
      <label htmlFor={k}>{label}</label>
      <select id={k} value={v} onChange={e => set(k, e.target.value as Style['slice'])}>
        <option value="none">None</option>
        {DECOR_GROUPS.map(g => <optgroup key={g.name} label={g.name}>{g.keys.map(d => <option key={d} value={d}>{decorName(d)}</option>)}</optgroup>)}
      </select>
    </div>
  )
}

const CASES = { upper: 'ALL CAPS', asis: 'As typed' }

/** Recolour the product photo: colorize (keeps shading), hue, saturation, brightness, contrast. Each change is undoable. */
function ProductColour() {
  const S = usePoster(s => s.style), patchStyle = usePoster(s => s.patchStyle)
  const use = (c: string) => patchStyle({ pColor: c, pColorOn: true })
  return (
    <div className="pcolour">
      <label className="sub">Product colour</label>
      <Check k="pColorOn" label="Colorize (keeps the shading)" />
      <div className="row">
        <div>
          <label htmlFor="pColor">Colour</label>
          <input type="color" id="pColor" list="brand-colors" value={S.pColor} onChange={e => use(e.target.value)} />
        </div>
        <div><Range k="pStrength" label="Strength" min={0} max={100} unit="%" disabled={!S.pColorOn} /></div>
      </div>
      <div className="bar top">
        <button onClick={() => use(S.head)}>Use headline colour</button>
        <button onClick={() => use(S.badge)}>Use badge colour</button>
        <button onClick={() => use(S.bg2)}>Use background 2</button>
      </div>
      <Range k="pHue" label="Hue shift" min={-180} max={180} unit="°" />
      <Range k="pSat" label="Saturation" min={-100} max={100} unit="" />
      <Range k="pBright" label="Brightness" min={-100} max={100} unit="" />
      <Range k="pContrast" label="Contrast" min={-100} max={100} unit="" />
      <div className="bar"><button onClick={() => patchStyle(NEUTRAL_ADJUST)}>Reset product colour</button></div>
    </div>
  )
}

const FX_OFF = { fxOutline: 0, fxShadow: 'none', fxGlow: 0, fxGradient: false } as const

/** Headline effects: outline, shadow, glow and gradient (each undoable). */
function TextEffects() {
  const patchStyle = usePoster(s => s.patchStyle)
  return (
    <div className="pcolour">
      <label className="sub">Headline effects</label>
      <div className="row">
        <div><Range k="fxOutline" label="Outline" min={0} max={20} unit="" /></div>
        <Color k="fxOutlineColor" label="Outline colour" />
      </div>
      <div className="row">
        <Pick k="fxShadow" label="Shadow" options={TEXT_SHADOWS} name={k => TEXT_SHADOWS[k]} />
        <Color k="fxShadowColor" label="Shadow colour" />
      </div>
      <div className="row">
        <div><Range k="fxGlow" label="Glow" min={0} max={40} unit="" /></div>
        <Color k="fxGlowColor" label="Glow colour" />
      </div>
      <div className="row">
        <div className="chk-cell"><Check k="fxGradient" label="Gradient" /></div>
        <Color k="fxGradColor" label="Gradient to" />
      </div>
      <div className="bar"><button onClick={() => patchStyle(FX_OFF)}>Remove effects</button></div>
    </div>
  )
}

/** Optional accents on top of any layout (several can be on at once). */
function Accents() {
  const accents = usePoster(s => s.style.accents), set = usePoster(s => s.set)
  const toggle = (k: AccentKey) => set('accents', accents.includes(k) ? accents.filter(a => a !== k) : [...accents, k])
  return (
    <div className="chks">
      {(Object.keys(ACCENTS) as AccentKey[]).map(k => (
        <label key={k} className="chk"><input type="checkbox" checked={accents.includes(k)} onChange={() => toggle(k)} /> {ACCENTS[k]}</label>
      ))}
    </div>
  )
}

export function Controls({ thumbnail, product }: { thumbnail: () => Promise<Blob>; product: HTMLCanvasElement | null }) {
  const [step, setStep] = useState<StepKey>(loadStep)
  const go = (s: StepKey) => {
    setStep(s)
    saveStep(s)
    document.querySelector('.ctl')?.scrollTo({ top: 0 })
  }
  const flavor = usePoster(s => s.style.flavor), applyFlavor = usePoster(s => s.applyFlavor)
  const theme = usePoster(s => s.style.theme), applyTheme = usePoster(s => s.applyTheme)
  const productType = usePoster(s => s.style.productType), setProductType = usePoster(s => s.setProductType)
  const palette = usePoster(s => s.kit?.palette), layout = usePoster(s => s.style.layout)
  usePoster(s => s.fontNames) // re-render the font menus when a font is uploaded
  const fontOptions = Object.fromEntries(allFontNames().map(n => [n, n]))
  const addFonts = usePoster(s => s.addFonts), set = usePoster(s => s.set)
  const [fontMsg, setFontMsg] = useState('')

  const onFont = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    try {
      const name = await addFontFile(f)
      addFonts([name])
      set('font', name)
      setFontMsg(`"${name}" added and used for the headline. It's also in both font menus.`)
    } catch (err) {
      setFontMsg(err instanceof Error ? err.message : 'Could not add that font.')
    }
  }
  const raw = usePoster(s => s.raw), setRaw = usePoster(s => s.setRaw), reset = usePoster(s => s.reset), sample = usePoster(s => s.style.sample)
  // Can colours and the flavour label only matter while the sample can is on the poster.
  const canShown = !raw && sample
  const [studio, setStudio] = useState(false)
  const rmbg = usePoster(s => s.style.rmbg)
  const [msg, setMsg] = useState('')
  const setCutout = usePoster(s => s.setCutout)
  const [cutBusy, setCutBusy] = useState(false)
  const [pct, setPct] = useState<number | null>(null)

  /** AI background removal; the model (~44 MB) downloads on first use and is cached by the browser. */
  const cutOut = async () => {
    if (!raw || cutBusy) return
    setCutBusy(true)
    setMsg('Getting the AI model ready…')
    try {
      const { removeBackground } = await import('../engine/cutout')
      let slow = false
      const img = await removeBackground(raw, p => {
        if (p.phase === 'device') slow = p.device === 'wasm'
        else if (p.phase === 'download') { setPct(p.progress); setMsg(`Downloading the AI model (first time only)… ${Math.round(p.progress)}%`) }
        else { setPct(null); setMsg(slow ? 'Cutting out your product… (this browser has no GPU support, so it can take up to a minute)' : 'Cutting out your product…') }
      })
      setCutout(img)
      setMsg('Background removed. Fix any edge with Edit background…, or press Undo for the original photo.')
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'The background could not be removed.')
    } finally {
      setCutBusy(false)
      setPct(null)
    }
  }

  const onProduct = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    try {
      setRaw(await readImageFile(f))
      setMsg('Photo added. Choose what your product is below so the decorations suit it, then press Remove background (AI).')
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Could not open that image.')
    }
  }

  return (
    <div className="ctl">
      <Steps step={step} onStep={go} />

      <div hidden={step !== 'reference'}>
        <ReferencePanel onExplore={() => go('explore')} />
        <StepNav step={step} onStep={go} />
      </div>

      <div hidden={step !== 'product'}>
      <section className="sec">
        <h2>Your product</h2>
        <div className="bar top">
          <label className="file">Upload product photo<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={onProduct} /></label>
          {raw && <button className="pri" onClick={cutOut} disabled={cutBusy}>{cutBusy ? 'Removing background…' : 'Remove background (AI)'}</button>}
          {raw && <button onClick={() => setStudio(true)} disabled={cutBusy}>Edit background…</button>}
          {raw && <button onClick={() => setRaw(null)} disabled={cutBusy}>{sample ? 'Use sample can' : 'Remove photo'}</button>}
        </div>
        {pct !== null && <progress className="dl" max={100} value={pct} aria-label="AI model download" />}
        <p className="msg" role="status">{msg || (raw ? 'Press Remove background (AI) to cut your product out cleanly.' : 'Upload a photo of your product. Any background works.')}</p>
        {raw && <p className="hint">AI removal runs on your device with the BRIA RMBG-1.4 model, which is free for personal, non-commercial use. Only use photos you own.</p>}
        <Check k="rmbg" label="Simple background removal (plain, one-colour backgrounds)" />
        {rmbg && <p className="hint">Quick, but it only sees colours: where part of the product is the same colour as the background (a white cap on white), that part can go too. Remove background (AI) recognises the product's shape and keeps it.</p>}
        <Range k="tol" label="Removal strength" min={5} max={80} disabled={!rmbg} />
        {raw && <ProductColour />}
        <label htmlFor="ptype">What is your product?</label>
        <select id="ptype" value={productType} onChange={e => setProductType(e.target.value as ProductType)}>
          {Object.entries(PRODUCT_TYPES).map(([key, t]) => <option key={key} value={key}>{t.n}</option>)}
        </select>
        <p className="hint">Picks decorations that suit it: fruit for food and drinks, shapes, flowers or leaves for everything else. Change them any time in Design.</p>
        <div className="row"><Text k="brand" label="Brand name" />{canShown && <Text k="flavorName" label="Flavor label (on can)" />}</div>
      </section>
      <StepNav step={step} onStep={go} />
      </div>

      {studio && raw && <BackgroundStudio onClose={() => setStudio(false)} />}

      <div hidden={step !== 'explore'}>
        <ChooseDesign product={product} onDone={() => go('design')} />
        <StepNav step={step} onStep={go} />
      </div>

      <div hidden={step !== 'design'}>
      <section className="sec">
        <h2>Colours and decorations</h2>
        <label htmlFor="theme">Colour theme</label>
        <select id="theme" value={theme ? `t:${theme}` : `f:${flavor}`}
          onChange={e => { const [kind, key] = e.target.value.split(':'); if (kind === 't') applyTheme(key as ThemeKey); else applyFlavor(key as FlavorKey) }}>
          <optgroup label="General">{Object.entries(THEMES).map(([key, t]) => <option key={key} value={`t:${key}`}>{t.n}</option>)}</optgroup>
          <optgroup label="Drinks (also sets the headline and fruit)">{Object.keys(FL).map(key => <option key={key} value={`f:${key}`}>{FL[key as FlavorKey].n}</option>)}</optgroup>
        </select>
        <div className="row">
          <DecorPick k="slice" label="Floating decorations" />
          <DecorPick k="corner" label="Corner decoration" />
        </div>
        <datalist id="brand-colors">{palette?.map(c => <option key={c} value={c} />)}</datalist>
        <div className="colors">
          <Color k="bg" label="Background" /><Color k="bg2" label="Background 2" /><Color k="head" label="Headline" /><Color k="badge" label="Price badge" />
          <Color k="badgeText" label="Badge text" />
          {canShown && <><Color k="canTop" label="Sample can top" /><Color k="canBot" label="Sample can bottom" /></>}
        </div>
      </section>

      <section className="sec">
        <h2>Text</h2>
        <div className="row"><Text k="h1" label="Headline line 1" /><Text k="h2" label="Headline line 2" /></div>
        <div className="row">
          <Pick k="font" label="Headline font" options={fontOptions} name={k => k} />
          <Pick k="bodyFont" label="Small text font" options={fontOptions} name={k => k} />
        </div>
        <Pick k="headCase" label="Headline letters" options={CASES} name={k => CASES[k]} />
        <TextEffects />
        <div className="bar">
          <label className="file">Upload font<input type="file" accept=".ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2" onChange={onFont} /></label>
        </div>
        <p className="msg" role="status">{fontMsg || 'Your own font files (TTF, OTF, WOFF, WOFF2) are saved in this browser.'}</p>
        <div className="row"><Text k="cur" label="Currency" /><Text k="price" label="Price" /></div>
        <div className="row"><Text k="tagline" label="Tagline" /><Text k="mark" label="Corner mark" /></div>
        <label className="sub">Sale and quote text</label>
        <p className="hint">Used by the Sale banner and Quote card layouts.</p>
        <div className="row"><Text k="discount" label="Discount" /><Text k="oldPrice" label="Old price" /></div>
        <Text k="dates" label="Dates" />
        <Text k="quote" label="Quote" />
        <Text k="author" label="Quote author" />
      </section>

      <section className="sec">
        <h2>Layout and effects</h2>
        <Pick k="layout" label="Layout" options={LAYOUTS} name={k => LAYOUTS[k].name} />
        <p className="hint">{LAYOUTS[layout].desc[0].toUpperCase() + LAYOUTS[layout].desc.slice(1)}.</p>
        <div className="row">
          <Pick k="bgStyle" label="Background" options={BG_STYLES} name={k => BG_STYLES[k]} />
          <Pick k="texture" label="Texture" options={TEXTURES} name={k => TEXTURES[k]} />
        </div>
        <div className="row">
          <Pick k="productShadow" label="Product shadow" options={SHADOWS} name={k => SHADOWS[k]} />
          <Pick k="badgeShape" label="Price badge shape" options={BADGES} name={k => BADGES[k]} />
        </div>
        <Range k="tilt" label="Product tilt" min={-30} max={30} unit="°" />
        <Range k="scale" label="Product size" min={60} max={130} unit="%" />
        <div className="chks">
          <Check k="droplets" label="Water droplets (drinks)" /><Check k="mint" label="Leaves" />
          <Check k="showSlices" label="Floating decorations" /><Check k="showCorners" label="Corner decorations" />
          <Check k="blurCorners" label="Blur corners" /><Check k="showBadge" label="Price badge" />
        </div>
        <label className="sub">Accents</label>
        <Accents />
        <div className="bar"><button onClick={reset}>Reset to reference style</button></div>
      </section>
      <BrandKitPanel />
      <StepNav step={step} onStep={go} />
      </div>

      <div hidden={step !== 'export'}>
        <ExportPanel product={product} />
        <SavedDesigns thumbnail={thumbnail} />
        <StepNav step={step} onStep={go} />
      </div>

      <footer className="site-foot">
        <p><strong>Private by design:</strong> CopyCraft runs in your browser, so your photos and designs stay on this device. Only <em>Extract style</em> sends your reference image to Anthropic, using your own key. The AI background-removal model downloads once from Hugging Face.</p>
      </footer>
    </div>
  )
}
