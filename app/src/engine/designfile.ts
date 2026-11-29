import { defaultArrangement, type Arrangement, type Extra } from './layout'
import {
  ACCENTS, BADGES, BG_STYLES, BLENDS, defaultStyle, FL, FR, LAYOUTS, PRODUCT_TYPES, RATIOS, SHADOWS, SHAPES, TEXT_SHADOWS, TEXTURES, THEMES, fontSpec, type AccentKey, type Style,
} from './presets'
import { readImageFile } from './product'
import { blobToDataURL, imageToBlob } from './storage'

// A design file holds one whole poster (style, layer moves, photo, logo, added images) so it can be sent to
// someone else or opened on another device. Opening one treats every value as untrusted.

const APP = 'poster-style-copier'
const VERSION = 1
const MAX_BYTES = 80 * 1024 * 1024

export interface DesignSnapshot {
  style: Style; arrangement: Arrangement; raw: HTMLImageElement | null; logo: HTMLImageElement | null; extras: Extra[]
}

const isHex = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined)
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/** Allowed values for each choice-type setting. */
const CHOICES: Partial<Record<keyof Style, readonly string[]>> = {
  flavor: Object.keys(FL), slice: [...Object.keys(FR), ...Object.keys(SHAPES)], corner: [...Object.keys(FR), ...Object.keys(SHAPES)], theme: ['', ...Object.keys(THEMES)], productType: Object.keys(PRODUCT_TYPES), layout: Object.keys(LAYOUTS), ratio: Object.keys(RATIOS),
  bgStyle: Object.keys(BG_STYLES), texture: Object.keys(TEXTURES), productShadow: Object.keys(SHADOWS), badgeShape: Object.keys(BADGES),
  fxShadow: Object.keys(TEXT_SHADOWS), headCase: ['upper', 'asis'],
}
/** Allowed ranges for number settings. */
const RANGES: Partial<Record<keyof Style, [number, number]>> = {
  tilt: [-30, 30], scale: [60, 130], tol: [5, 80], pStrength: [0, 100], pHue: [-180, 180], pSat: [-100, 100], pBright: [-100, 100],
  pContrast: [-100, 100], fxOutline: [0, 20], fxGlow: [0, 40],
}

/** Keeps only known settings with the right type, allowed choices, valid colours and clamped numbers. */
export function sanitizeStyle(raw: unknown): Style {
  const d = defaultStyle(), v = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const out = { ...d } as Record<string, unknown>
  for (const key of Object.keys(d) as (keyof Style)[]) {
    const def = d[key], val = v[key]
    if (val === undefined) continue
    if (key === 'recipe') { if (Array.isArray(val)) out.recipe = val.filter((s): s is string => typeof s === 'string').slice(0, 10).map(s => s.slice(0, 140)); continue }
    if (key === 'accents') { if (Array.isArray(val)) out.accents = [...new Set(val.filter((a): a is AccentKey => a in ACCENTS))]; continue }
    if (CHOICES[key]) { if (CHOICES[key]!.includes(val as string)) out[key] = val; continue }
    if (typeof def === 'boolean') { if (typeof val === 'boolean') out[key] = val; continue }
    if (typeof def === 'number') { const n = num(val); if (n !== undefined) out[key] = RANGES[key] ? clamp(n, ...RANGES[key]!) : n; continue }
    if (typeof def === 'string') {
      if (isHex(def)) { if (isHex(val)) out[key] = val.toLowerCase() }
      else if (typeof val === 'string') out[key] = val.slice(0, key === 'quote' ? 220 : key === 'tagline' || key === 'recipeTitle' ? 140 : 60)
    }
  }
  return out as unknown as Style
}

const isId = (s: unknown): s is string => typeof s === 'string' && /^[a-z0-9-]{1,48}$/.test(s)

/** Layer moves, order and flags from a file: ids checked, numbers finite and clamped. */
export function sanitizeArrangement(raw: unknown): Arrangement {
  const a = defaultArrangement(), v = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const tr = (v.transforms && typeof v.transforms === 'object' ? v.transforms : {}) as Record<string, Record<string, unknown>>
  for (const [id, t] of Object.entries(tr).slice(0, 100)) {
    if (!isId(id) || !t || typeof t !== 'object') continue
    const dx = num(t.dx), dy = num(t.dy), rotation = num(t.rotation), scaleX = num(t.scaleX), scaleY = num(t.scaleY)
    if ([dx, dy, rotation, scaleX, scaleY].some(x => x === undefined)) continue
    a.transforms[id] = { dx: clamp(dx!, -2, 2), dy: clamp(dy!, -2, 2), rotation: clamp(rotation!, -3600, 3600), scaleX: clamp(scaleX!, -20, 20), scaleY: clamp(scaleY!, -20, 20) }
  }
  if (Array.isArray(v.order)) a.order = v.order.filter(isId).slice(0, 100)
  const op = (v.opacity && typeof v.opacity === 'object' ? v.opacity : {}) as Record<string, unknown>
  a.opacity = Object.fromEntries(Object.entries(op).filter(([id, n]) => isId(id) && num(n) !== undefined).map(([id, n]) => [id, clamp(n as number, 0, 1)]).slice(0, 100))
  const bl = (v.blend && typeof v.blend === 'object' ? v.blend : {}) as Record<string, unknown>
  a.blend = Object.fromEntries(Object.entries(bl).filter(([id, m]) => isId(id) && typeof m === 'string' && m in BLENDS).slice(0, 100)) as Record<string, string>
  for (const k of ['hidden', 'locked'] as const) {
    const m = (v[k] && typeof v[k] === 'object' ? v[k] : {}) as Record<string, unknown>
    a[k] = Object.fromEntries(Object.entries(m).filter(([id, b]) => isId(id) && typeof b === 'boolean').slice(0, 100)) as Record<string, boolean>
  }
  return a
}

/** An image from a file, re-checked like an upload (real file type, size and pixel limits). */
async function imageFromDataURL(url: unknown): Promise<HTMLImageElement | null> {
  if (typeof url !== 'string' || !/^data:image\/(png|jpeg|webp|gif);base64,/.test(url)) return null
  const blob = await (await fetch(url)).blob()
  return readImageFile(new File([blob], 'image', { type: blob.type }))
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'poster'

/** Packs the current poster into a single file. */
export async function makeDesignFile(d: DesignSnapshot, name: string): Promise<{ name: string; blob: Blob }> {
  const img = async (im: HTMLImageElement | null, max: number) => (im ? blobToDataURL(await imageToBlob(im, max)) : null)
  const data = {
    app: APP, version: VERSION, name, savedAt: new Date().toISOString(),
    style: d.style, arrangement: d.arrangement,
    product: await img(d.raw, 2400), logo: await img(d.logo, 800),
    extras: await Promise.all(d.extras.map(async e => ({ id: e.id, w: e.w, image: await img(e.image, 1600) }))),
  }
  return { name: `${slug(name)}.poster.json`, blob: new Blob([JSON.stringify(data)], { type: 'application/json' }) }
}

/** Reads a design file, checking everything in it. Also reports fonts it uses that this browser doesn't have. */
export async function readDesignFile(file: File): Promise<{ design: DesignSnapshot; name: string; missingFonts: string[] }> {
  if (file.size > MAX_BYTES) throw new Error('That design file is too large.')
  let data: Record<string, unknown>
  try {
    data = JSON.parse(await file.text())
  } catch {
    throw new Error('That file is not a design file from this app.')
  }
  if (!data || data.app !== APP) throw new Error('That file is not a design file from this app.')
  if (data.version !== VERSION) throw new Error('That design file was made with a different version of the app.')
  const style = sanitizeStyle(data.style), arrangement = sanitizeArrangement(data.arrangement)
  const extrasIn = Array.isArray(data.extras) ? data.extras.slice(0, 20) : []
  const [raw, logo, extras] = await Promise.all([
    imageFromDataURL(data.product), imageFromDataURL(data.logo),
    Promise.all(extrasIn.map(async (e: Record<string, unknown>) => {
      const image = isId(e?.id) && String(e.id).startsWith('extra-') ? await imageFromDataURL(e.image) : null
      const w = num(e?.w)
      return image && w !== undefined ? { id: e.id as string, w: clamp(w, .02, 3), image } : null
    })),
  ])
  const missingFonts = [style.font, style.bodyFont].filter((f, i, all) => all.indexOf(f) === i && fontSpec(f) === fontSpec('__none__') && f !== 'Anton')
  return {
    design: { style, arrangement, raw, logo, extras: extras.filter((e): e is Extra => !!e) },
    name: typeof data.name === 'string' ? data.name.slice(0, 60) : 'Shared design',
    missingFonts,
  }
}
