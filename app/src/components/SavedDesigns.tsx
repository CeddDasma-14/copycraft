import { useEffect, useState, type ChangeEvent } from 'react'
import { makeDesignFile, readDesignFile } from '../engine/designfile'
import { saveFiles } from '../engine/export'
import {
  blobToDataURL, blobToImage, getDesign, imageToBlob, listDesigns, putDesign, removeDesign, type DesignMeta, type SavedDesign,
} from '../engine/storage'
import { PRODUCT_MAX } from '../engine/product'
import { usePoster } from '../store'

const errText = (e: unknown) => (e instanceof Error ? e.message : String(e))
const when = (t: number) => new Date(t).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })

/** Save, open, duplicate and delete designs. Stored in this browser only. */
export function SavedDesigns({ thumbnail }: { thumbnail: () => Promise<Blob> }) {
  const current = usePoster(s => s.current), setCurrent = usePoster(s => s.setCurrent), openDesign = usePoster(s => s.openDesign)
  const brand = usePoster(s => s.style.brand)
  const [list, setList] = useState<DesignMeta[]>([])
  const [name, setName] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => { listDesigns().then(setList).catch(e => setMsg(errText(e))) }, [])
  useEffect(() => { setName(current?.name ?? '') }, [current])

  const run = async (task: () => Promise<string>) => {
    setBusy(true)
    try { setMsg(await task()) } catch (e) { setMsg(errText(e)) } finally { setBusy(false) }
  }

  const save = (asNew: boolean) => run(async () => {
    const s = usePoster.getState()
    const id = !asNew && current ? current.id : crypto.randomUUID()
    const n = name.trim() || `${s.style.brand} ${s.style.flavorName}`.trim() || 'Untitled design'
    const d: SavedDesign = {
      id, style: s.style, arrangement: s.arrangement,
      product: s.raw ? await imageToBlob(s.raw, PRODUCT_MAX) : null,
      logo: s.logo ? await imageToBlob(s.logo, 800) : null,
      extras: await Promise.all(s.extras.map(async e => ({ id: e.id, w: e.w, image: await imageToBlob(e.image, 1600) }))),
    }
    const meta: DesignMeta = { id, name: n, updatedAt: Date.now(), thumb: await blobToDataURL(await thumbnail()) }
    await putDesign(meta, d)
    setCurrent({ id, name: n })
    setList(await listDesigns())
    return `Saved "${n}".`
  })

  const open = (m: DesignMeta) => run(async () => {
    const d = await getDesign(m.id)
    const [raw, logo, extras] = await Promise.all([
      d.product && blobToImage(d.product), d.logo && blobToImage(d.logo),
      Promise.all((d.extras ?? []).map(async e => ({ id: e.id, w: e.w, image: await blobToImage(e.image) }))),
    ])
    openDesign({ style: d.style, arrangement: d.arrangement, raw: raw || null, logo: logo || null, extras }, { id: m.id, name: m.name })
    return `Opened "${m.name}". Undo goes back to what you had before.`
  })

  const duplicate = (m: DesignMeta) => run(async () => {
    const d = await getDesign(m.id), id = crypto.randomUUID(), n = `${m.name} copy`
    await putDesign({ ...m, id, name: n, updatedAt: Date.now() }, { ...d, id })
    setList(await listDesigns())
    return `Made "${n}".`
  })

  /** The whole poster as one file, to send to someone or open on another device. */
  const shareFile = () => run(async () => {
    const s = usePoster.getState()
    const f = await makeDesignFile(s, name.trim() || current?.name || `${s.style.brand} poster`)
    await saveFiles([f])
    return `Saved ${f.name}. Send it to anyone; they open it with "Open design file".`
  })

  const openFile = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    run(async () => {
      const r = await readDesignFile(f)
      openDesign(r.design, { id: '', name: r.name })
      setCurrent(null)
      const fonts = r.missingFonts.length
        ? ` It uses ${r.missingFonts.join(' and ')}, which isn't on this device, so a standard font is shown. Upload it in Design → Text.`
        : ''
      return `Opened "${r.name}". Press Save design to keep it in this browser. Undo goes back to what you had.${fonts}`
    })
  }

  const remove = (m: DesignMeta) => run(async () => {
    if (!window.confirm(`Delete "${m.name}"? This can't be undone.`)) return ''
    await removeDesign(m.id)
    if (current?.id === m.id) setCurrent(null)
    setList(await listDesigns())
    return `Deleted "${m.name}".`
  })

  return (
    <section className="sec">
      <h2>Saved designs</h2>
      <label htmlFor="design-name">{current ? 'Design name (editing a saved design)' : 'Design name'}</label>
      <input type="text" id="design-name" value={name} placeholder={`${brand} poster`} onChange={e => setName(e.target.value)} />
      <div className="bar">
        <button className="pri" onClick={() => save(false)} disabled={busy}>{current ? 'Save changes' : 'Save design'}</button>
        {current && <button onClick={() => save(true)} disabled={busy}>Save as new</button>}
        {current && <button onClick={() => setCurrent(null)} disabled={busy}>Close</button>}
      </div>
      <p className="msg" role="status">{msg || 'Designs are saved in this browser only.'}</p>
      <label className="sub">Share as a file</label>
      <div className="bar top">
        <button onClick={shareFile} disabled={busy}>Download design file</button>
        <label className="file">Open design file<input type="file" accept=".json,application/json" onChange={openFile} /></label>
      </div>
      <p className="hint">One file with everything (style, layers, photo, logo, images), to send to a friend or open on another device.</p>
      {list.length > 0 && (
        <ul className="designs">
          {list.map(m => (
            <li key={m.id} className={m.id === current?.id ? 'on' : undefined}>
              <img src={m.thumb} alt="" />
              <div className="dmeta"><strong>{m.name}</strong><span>{when(m.updatedAt)}</span></div>
              <div className="dact">
                <button onClick={() => open(m)} disabled={busy}>Open</button>
                <button onClick={() => duplicate(m)} disabled={busy}>Duplicate</button>
                <button onClick={() => remove(m)} disabled={busy} aria-label={`Delete ${m.name}`}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
