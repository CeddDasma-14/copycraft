import { useEffect, useState, type ChangeEvent } from 'react'
import { readImageFile } from '../engine/product'
import { blobToImage, imageToBlob, loadKit, saveKit, type BrandKit } from '../engine/storage'
import { usePoster } from '../store'
import { ImageThumb, SwatchPicker } from './Swatches'

const errText = (e: unknown) => (e instanceof Error ? e.message : String(e))

/** Save your brand once (name, font, colours, text, logo) and apply it to any design. */
export function BrandKitPanel() {
  const kit = usePoster(s => s.kit), setKit = usePoster(s => s.setKit), applyKit = usePoster(s => s.applyKit)
  const logo = usePoster(s => s.logo), setLogo = usePoster(s => s.setLogo)
  const markLogo = usePoster(s => s.style.markLogo), set = usePoster(s => s.set)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    loadKit().then(setKit).catch(e => setMsg(errText(e)))
  }, [setKit])

  const onLogo = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    try {
      setLogo(await readImageFile(f))
      setMsg('Logo added as the corner mark. Save your brand kit to keep it.')
    } catch (err) {
      setMsg(errText(err))
    }
  }

  const save = async () => {
    setBusy(true)
    try {
      const s = usePoster.getState().style, l = usePoster.getState().logo
      const k: BrandKit = {
        brand: s.brand, font: s.font, head: s.head, badge: s.badge, badgeText: s.badgeText, cur: s.cur, tagline: s.tagline, mark: s.mark,
        palette: [...new Set([s.head, s.badge, s.badgeText, s.bg, s.canTop, s.canBot])],
        logo: l ? await imageToBlob(l, 800) : null,
      }
      await saveKit(k)
      setKit(k)
      setMsg('Brand kit saved in this browser.')
    } catch (e) {
      setMsg(errText(e))
    } finally {
      setBusy(false)
    }
  }

  const apply = async () => {
    if (!kit) return
    setBusy(true)
    try {
      const { palette: _p, logo: logoBlob, ...fields } = kit
      applyKit({ ...fields, markLogo: !!logoBlob }, logoBlob ? await blobToImage(logoBlob) : null)
      setMsg('Brand applied. Undo puts the old look back.')
    } catch (e) {
      setMsg(`Could not apply the brand kit: ${errText(e)}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="sec">
      <h2>6. Brand kit</h2>
      <p className="msg">
        Save your brand once, then put it on any poster in one click: name, font, colours, tagline, currency, corner mark and logo.
        Flavor, photo and layout stay as they are.
      </p>
      {kit ? (
        <div className="kit">
          <SwatchPicker colors={kit.palette} label="Brand colour" onMsg={setMsg} />
          <p className="kit-line"><strong>{kit.brand}</strong> · {kit.font}{kit.logo && ' · logo'}</p>
        </div>
      ) : (
        <p className="msg">No brand kit yet. Set your brand name, font, colours and text above, then press Save as my brand kit.</p>
      )}
      <div className="bar">
        <button className="pri" onClick={apply} disabled={!kit || busy}>Apply my brand</button>
        <button onClick={save} disabled={busy}>{kit ? 'Update brand kit' : 'Save as my brand kit'}</button>
      </div>
      {kit && <p className="hint">Update brand kit replaces the saved brand with what's on the poster now.</p>}

      <label className="sub">Logo</label>
      <div className="bar top">
        {logo && <ImageThumb im={logo} label="Your logo" />}
        <label className="file">{logo ? 'Change logo' : 'Upload logo'}<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={onLogo} /></label>
        {logo && <button onClick={() => setLogo(null)}>Remove logo</button>}
      </div>
      <label className="chk"><input type="checkbox" checked={markLogo && !!logo} disabled={!logo} onChange={e => set('markLogo', e.target.checked)} /> Use logo as corner mark</label>
      <p className="msg" role="status">{msg || 'A PNG with a transparent background works best.'}</p>
    </section>
  )
}
