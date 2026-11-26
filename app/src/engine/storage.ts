import { createStore, del, get, set, update } from 'idb-keyval'
import { defaultArrangement, type Arrangement } from './layout'
import { defaultStyle, type Style } from './presets'
import { ctx, makeCanvas } from './draw/util'

// Everything is saved in this browser only (IndexedDB). Nothing leaves the device.
const db = createStore('poster-style-copier', 'kv')

export interface BrandKit {
  brand: string
  font: string
  head: string
  badge: string
  badgeText: string
  cur: string
  tagline: string
  mark: string
  /** Colours offered as quick swatches in every colour picker. */
  palette: string[]
  logo: Blob | null
}

export interface DesignMeta { id: string; name: string; updatedAt: number; thumb: string }
export interface SavedDesign {
  id: string; style: Style; arrangement: Arrangement; product: Blob | null; logo: Blob | null
  /** Images the user added to the poster (older saves have none). */
  extras?: { id: string; w: number; image: Blob }[]
}

const friendly = (e: unknown, what: string) => new Error(`Could not ${what}. ${
  e instanceof DOMException && e.name === 'QuotaExceededError'
    ? 'Your browser storage is full. Delete some saved designs and try again.'
    : 'Saving may be blocked in this browser window (for example, private browsing).'}`)

async function guard<T>(what: string, run: () => Promise<T>): Promise<T> {
  try { return await run() } catch (e) { throw friendly(e, what) }
}

export const loadKit = () => guard('load your brand kit', async () => (await get<BrandKit>('kit', db)) ?? null)
export const saveKit = (k: BrandKit) => guard('save your brand kit', () => set('kit', k, db))

export const listDesigns = () => guard('load your saved designs', async () => (await get<DesignMeta[]>('designs', db)) ?? [])

/** Loads a design, filling in any settings added since it was saved. */
export const getDesign = (id: string) => guard('open that design', async () => {
  const d = await get<SavedDesign>(`design:${id}`, db)
  if (!d) throw new Error('missing')
  return { ...d, style: { ...defaultStyle(), ...d.style }, arrangement: { ...defaultArrangement(), ...d.arrangement } }
})

export const putDesign = (meta: DesignMeta, d: SavedDesign) => guard('save the design', async () => {
  await set(`design:${d.id}`, d, db)
  await update<DesignMeta[]>('designs', list => [meta, ...(list ?? []).filter(m => m.id !== meta.id)], db)
})

export const removeDesign = (id: string) => guard('delete the design', async () => {
  await del(`design:${id}`, db)
  await update<DesignMeta[]>('designs', list => (list ?? []).filter(m => m.id !== id), db)
})

/** Stores a photo as PNG, scaled down to keep saved designs small. */
export function imageToBlob(im: HTMLImageElement, maxSide: number): Promise<Blob> {
  const s = Math.min(1, maxSide / Math.max(im.naturalWidth, im.naturalHeight))
  const cv = makeCanvas(im.naturalWidth * s, im.naturalHeight * s)
  ctx(cv).drawImage(im, 0, 0, cv.width, cv.height)
  return new Promise((res, rej) => cv.toBlob(b => (b ? res(b) : rej(new Error('Could not convert the image'))), 'image/png'))
}

export async function blobToImage(b: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(b)
  try {
    const im = new Image()
    im.src = url
    await im.decode()
    return im
  } finally {
    URL.revokeObjectURL(url)
  }
}

export const blobToDataURL = (b: Blob) => new Promise<string>((res, rej) => {
  const r = new FileReader()
  r.onload = () => res(String(r.result))
  r.onerror = () => rej(new Error('Could not read the image'))
  r.readAsDataURL(b)
})
