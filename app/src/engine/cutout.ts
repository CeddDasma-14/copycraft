import { ctx, makeCanvas } from './draw/util'
import { PRODUCT_MAX } from './product'

export type CutoutPhase = { phase: 'download'; progress: number } | { phase: 'working' } | { phase: 'device'; device: string }

let worker: Worker | null = null
let nextId = 1

function getWorker(): Worker {
  worker ??= new Worker(new URL('./cutout.worker.ts', import.meta.url), { type: 'module' })
  return worker
}

/**
 * Cuts the product out of its background with the RMBG-1.4 model (in a background thread).
 * Returns a new image with a transparent background, at up to PRODUCT_MAX pixels on the long side.
 */
export function removeBackground(im: HTMLImageElement, onPhase: (p: CutoutPhase) => void): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    try {
      const s = Math.min(1, PRODUCT_MAX / Math.max(im.naturalWidth, im.naturalHeight))
      const cv = makeCanvas(im.naturalWidth * s, im.naturalHeight * s), c = ctx(cv)
      c.drawImage(im, 0, 0, cv.width, cv.height)
      const pixels = c.getImageData(0, 0, cv.width, cv.height)
      const id = nextId++, w = getWorker()

      const onMessage = async (e: MessageEvent) => {
        const m = e.data
        if (m.type === 'progress') onPhase({ phase: 'download', progress: m.progress })
        else if (m.type === 'device') onPhase({ phase: 'device', device: m.device })
        else if (m.type === 'working') onPhase({ phase: 'working' })
        else if (m.id === id && m.type === 'error') {
          w.removeEventListener('message', onMessage)
          reject(new Error(/fetch|network|Failed to load/i.test(m.message)
            ? 'Could not download the AI model. Check your internet connection and try again.'
            : `The background could not be removed: ${m.message}`))
        } else if (m.id === id && m.type === 'done') {
          w.removeEventListener('message', onMessage)
          try {
            const out = makeCanvas(m.width, m.height)
            ctx(out).putImageData(new ImageData(new Uint8ClampedArray(m.data), m.width, m.height), 0, 0)
            const blob = await new Promise<Blob>((res, rej) => out.toBlob(b => (b ? res(b) : rej(new Error('Could not save the cut-out'))), 'image/png'))
            const url = URL.createObjectURL(blob)
            try {
              const result = new Image()
              result.src = url
              await result.decode()
              resolve(result)
            } finally {
              URL.revokeObjectURL(url)
            }
          } catch (err) {
            reject(err instanceof Error ? err : new Error(String(err)))
          }
        }
      }
      w.addEventListener('message', onMessage)
      w.postMessage({ id, width: cv.width, height: cv.height, data: pixels.data.buffer }, [pixels.data.buffer])
    } catch (err) {
      reject(err instanceof Error ? err : new Error(String(err)))
    }
  })
}
