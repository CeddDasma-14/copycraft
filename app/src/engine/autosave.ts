// Keeps the work in progress in this browser, so a page reload (or closing the tab) does not lose it. Saves a
// moment after each change and immediately when the page is hidden; restores on the next visit. Separate from
// "Saved designs", which the user names and keeps on purpose.
import { createStore, del, get, set } from 'idb-keyval'
import type { Arrangement } from './layout'
import type { Extra } from './parts'
import type { Style } from './presets'
import { PRODUCT_MAX } from './product'
import { blobToImage, imageToBlob } from './storage'
import { originalOf, rememberOriginal, usePoster, type Reference } from '../store'

const db = createStore('poster-style-copier-autosave', 'kv')
const KEY = 'session'
const WAIT = 600
/** The light part of the session (settings, positions), written instantly on every change: a change made just
 * before closing the page is kept, because the photo part (IndexedDB) cannot finish while the page unloads. */
const QUICK = 'psc:session-quick'
type Quick = Pick<Session, 'savedAt' | 'style' | 'arrangement' | 'reference' | 'refPalette' | 'current'>

function saveQuick() {
  const s = usePoster.getState()
  const q: Quick = { savedAt: Date.now(), style: s.style, arrangement: s.arrangement, reference: s.reference, refPalette: s.refPalette, current: s.current }
  try { localStorage.setItem(QUICK, JSON.stringify(q)) } catch { /* blocked or full: the IndexedDB save still runs */ }
}
function loadQuick(): Quick | null {
  try { const q = JSON.parse(localStorage.getItem(QUICK) ?? 'null'); return q?.style ? q : null } catch { return null }
}

interface Session {
  savedAt: number
  style: Style
  arrangement: Arrangement
  product: Blob | null
  /** The uncut photo behind a cut-out, so the Background studio can still bring parts back. */
  original: Blob | null
  logo: Blob | null
  extras: { id: string; w: number; image: Blob }[]
  reference: Reference | null
  refPalette: string[]
  refImage: Blob | null
  current: { id: string; name: string } | null
}

// Encoding a photo takes a moment, so each picture is encoded once and reused until it changes.
const blobs = new WeakMap<HTMLImageElement, Promise<Blob>>()
const toBlob = (im: HTMLImageElement | null, max: number) => {
  if (!im) return Promise.resolve(null)
  let b = blobs.get(im)
  if (!b) { b = imageToBlob(im, max); blobs.set(im, b) }
  return b
}

async function save() {
  const s = usePoster.getState()
  const orig = s.raw ? originalOf(s.raw) : null
  const session: Session = {
    savedAt: Date.now(),
    style: s.style, arrangement: s.arrangement,
    product: await toBlob(s.raw, PRODUCT_MAX),
    original: orig && orig !== s.raw ? await toBlob(orig, PRODUCT_MAX) : null,
    logo: await toBlob(s.logo, 800),
    extras: await Promise.all(s.extras.map(async (e: Extra) => ({ id: e.id, w: e.w, image: (await toBlob(e.image, 1600))! }))),
    reference: s.reference, refPalette: s.refPalette,
    refImage: await toBlob(s.refImage, 1024),
    current: s.current,
  }
  await set(KEY, session, db)
}

/** Restores the last session, if there is one. Resolves true when something was restored. */
export async function restoreSession(): Promise<boolean> {
  try {
    const full = await get<Session>(KEY, db), quick = loadQuick()
    if (!full?.style && !quick) return false
    // The newer copy wins for settings and positions; photos only exist in the full save.
    const d: Session = { savedAt: 0, product: null, original: null, logo: null, extras: [], refImage: null, ...full, ...(quick && (!full || quick.savedAt > full.savedAt) ? quick : {}) } as Session
    const [raw, original, logo, refImage] = await Promise.all([d.product, d.original, d.logo, d.refImage].map(b => (b ? blobToImage(b) : null)))
    const extras = await Promise.all((d.extras ?? []).map(async e => ({ id: e.id, w: e.w, image: await blobToImage(e.image) })))
    if (raw && original) rememberOriginal(raw, original)
    usePoster.getState().restoreSession(
      { style: d.style, arrangement: d.arrangement, raw, logo, extras },
      { reference: d.reference ?? null, refPalette: d.refPalette ?? [], refImage, current: d.current ?? null },
    )
    return true
  } catch {
    return false // a damaged or blocked save never stops the app from starting fresh
  }
}

/** Forgets the saved session (used by "Start over"). */
export async function clearSession() {
  try { await del(KEY, db); localStorage.removeItem(QUICK) } catch { /* storage blocked: nothing was saved anyway */ }
}

/**
 * Starts saving changes. `onError` is told once if saving fails (private browsing, storage full).
 * Returns a function that stops autosave.
 */
export function startAutosave(onError: (message: string) => void): () => void {
  let timer: ReturnType<typeof setTimeout> | null = null, warned = false
  const run = () => {
    timer = null
    save().catch(() => {
      if (!warned) { warned = true; onError('Your work cannot be kept in this browser window (storage is blocked or full), so a reload will lose it.') }
    })
  }
  const unsub = usePoster.subscribe((s, p) => {
    if (s.style === p.style && s.arrangement === p.arrangement && s.raw === p.raw && s.logo === p.logo && s.extras === p.extras
      && s.reference === p.reference && s.refImage === p.refImage && s.current === p.current) return
    if (s.style !== p.style || s.arrangement !== p.arrangement || s.reference !== p.reference || s.current !== p.current) saveQuick()
    if (timer) clearTimeout(timer)
    timer = setTimeout(run, WAIT)
  })
  // Save at once when the tab is hidden or closed, so a change made just before leaving is kept.
  const flush = () => { if (timer) { clearTimeout(timer); run() } }
  const onVisibility = () => { if (document.visibilityState === 'hidden') flush() }
  document.addEventListener('visibilitychange', onVisibility)
  window.addEventListener('pagehide', flush)
  return () => { unsub(); if (timer) clearTimeout(timer); document.removeEventListener('visibilitychange', onVisibility); window.removeEventListener('pagehide', flush) }
}
