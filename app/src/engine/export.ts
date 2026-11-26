import { OUTPUT_W, RES, type Arrangement, type Extra } from './layout'
import type { Ratio, Style } from './presets'
import { renderThumb } from './thumb'
import { ctx, makeCanvas } from './draw/util'

export type ExportFormat = 'png' | 'jpg' | 'pdf'
export interface ExportFile { name: string; blob: Blob }

export interface ExportJob {
  style: Style
  product: HTMLCanvasElement | null
  logo: HTMLImageElement | null
  extras: Extra[]
  arrangement: Arrangement
  ratios: Ratio[]
  format: ExportFormat
  /** Output width in pixels: 1080 (standard) or 2160 (large). */
  width: number
}

/**
 * Draws the poster at any size, without the editor's selection handles. It is built at the 2× drawing
 * resolution and scaled down, so standard exports are as crisp as the preview. Moves and layer edits
 * carry over to other sizes because they are stored as fractions of the poster.
 */
export function renderPoster(style: Style, product: HTMLCanvasElement | null, logo: HTMLImageElement | null,
  extras: Extra[], arrangement: Arrangement, width: number, opaque = false): HTMLCanvasElement {
  const big = renderThumb(style, product, logo, OUTPUT_W * RES, arrangement, extras)
  const h = Math.round(big.height * width / big.width)
  const out = makeCanvas(width, h), c = ctx(out)
  if (opaque) { c.fillStyle = '#ffffff'; c.fillRect(0, 0, width, h) } // JPG and PDF have no transparency
  c.imageSmoothingQuality = 'high'
  c.drawImage(big, 0, 0, width, h)
  return out
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'poster'
const toBlob = (cv: HTMLCanvasElement, type: string, quality?: number) =>
  new Promise<Blob>((res, rej) => cv.toBlob(b => (b ? res(b) : rej(new Error('The image could not be created'))), type, quality))

/** Renders every chosen size and packs them: one PNG/JPG per size, or one PDF with a page per size. */
export async function exportFiles(job: ExportJob): Promise<ExportFile[]> {
  const base = `${slug(job.style.brand)}-${job.style.layout}`
  const opaque = job.format !== 'png'
  const pages = job.ratios.map(r => ({
    r, cv: renderPoster({ ...job.style, ratio: r }, job.product, job.logo, job.extras, job.arrangement, job.width, opaque),
  }))
  if (job.format === 'pdf') {
    const { jsPDF } = await import('jspdf')
    let pdf: InstanceType<typeof jsPDF> | null = null
    for (const { cv } of pages) {
      const fmt = [cv.width, cv.height], orient = cv.width > cv.height ? 'l' : 'p'
      if (!pdf) pdf = new jsPDF({ unit: 'px', format: fmt, orientation: orient, compress: true, hotfixes: ['px_scaling'] })
      else pdf.addPage(fmt, orient)
      pdf.addImage(cv.toDataURL('image/jpeg', .92), 'JPEG', 0, 0, cv.width, cv.height)
    }
    if (!pdf) throw new Error('Choose at least one size.')
    return [{ name: `${base}.pdf`, blob: pdf.output('blob') }]
  }
  const type = job.format === 'jpg' ? 'image/jpeg' : 'image/png'
  return Promise.all(pages.map(async ({ r, cv }) => ({
    name: `${base}-${r.replace(':', 'x')}.${job.format}`,
    blob: await toBlob(cv, type, job.format === 'jpg' ? .92 : undefined),
  })))
}

/** Saves files one after another (browsers may ask once to allow several downloads). */
export async function saveFiles(files: ExportFile[]) {
  for (const f of files) {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(f.blob); a.download = f.name; a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 4000)
    await new Promise(r => setTimeout(r, 350))
  }
}
