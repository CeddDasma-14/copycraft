import { createStore, get, set } from 'idb-keyval'
import { customFonts } from './presets'

// Fonts the user uploads. They are checked by their real file type, registered with the browser,
// and kept in this browser's storage so saved designs that use them still render next time.
const db = createStore('poster-style-copier-fonts', 'fonts')
const MAX_BYTES = 10 * 1024 * 1024

interface SavedFont { name: string; data: ArrayBuffer }

/** Checks the first bytes: TrueType, OpenType, WOFF or WOFF2. */
function isFont(b: Uint8Array) {
  const tag = String.fromCharCode(...b.slice(0, 4))
  return (b[0] === 0 && b[1] === 1 && b[2] === 0 && b[3] === 0) || tag === 'true' || tag === 'OTTO' || tag === 'wOFF' || tag === 'wOF2'
}

/** A clean, unique font name from the file name (letters, digits and spaces only). */
function nameFor(fileName: string) {
  const base = fileName.replace(/\.[^.]+$/, '').replace(/[^A-Za-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40) || 'My font'
  let name = base, i = 2
  while (customFonts[name]) name = `${base} ${i++}`
  return name
}

async function register(name: string, data: ArrayBuffer) {
  const face = new FontFace(name, data)
  await face.load()
  document.fonts.add(face)
  customFonts[name] = [400, `'${name}'`]
}

/** Validates, registers and saves an uploaded font file. Returns the font's name. */
export async function addFontFile(file: File): Promise<string> {
  if (file.size > MAX_BYTES) throw new Error('That font file is over 10 MB.')
  const data = await file.arrayBuffer()
  if (!isFont(new Uint8Array(data.slice(0, 4)))) throw new Error('Only TTF, OTF, WOFF or WOFF2 font files work here.')
  const name = nameFor(file.name)
  try {
    await register(name, data)
  } catch {
    throw new Error('That font file could not be read. It may be damaged.')
  }
  try {
    const list = (await get<SavedFont[]>('list', db)) ?? []
    await set('list', [...list, { name, data }], db)
  } catch {
    // Saving is blocked (e.g. private browsing): the font still works for this visit.
  }
  return name
}

/** Registers every font saved in this browser. Returns their names (fonts that fail to load are skipped). */
export async function loadSavedFonts(): Promise<string[]> {
  try {
    const list = (await get<SavedFont[]>('list', db)) ?? []
    const ok: string[] = []
    for (const f of list) {
      try { await register(f.name, f.data); ok.push(f.name) } catch { /* skip a damaged entry */ }
    }
    return ok
  } catch {
    return []
  }
}
