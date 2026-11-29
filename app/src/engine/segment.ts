export type SegmentPhase = { phase: 'download'; progress: number } | { phase: 'working' }
export interface SmartPoint { x: number; y: number; keep: boolean }

let worker: Worker | null = null
let nextId = 1
let nextKey = 1

function getWorker(): Worker {
  worker ??= new Worker(new URL('./segment.worker.ts', import.meta.url), { type: 'module' })
  return worker
}

/** Sends one request to the smart-select thread and resolves with its answer. */
function ask<T>(msg: Record<string, unknown>, transfer: Transferable[], onPhase: (p: SegmentPhase) => void, done: string, read: (m: Record<string, unknown>) => T): Promise<T> {
  return new Promise((resolve, reject) => {
    try {
      const id = nextId++, w = getWorker()
      const onMessage = (e: MessageEvent) => {
        const m = e.data
        if (m.type === 'progress') onPhase({ phase: 'download', progress: m.progress })
        else if (m.id === id && m.type === 'working') onPhase({ phase: 'working' })
        else if (m.id === id && m.type === 'error') {
          w.removeEventListener('message', onMessage)
          reject(new Error(/fetch|network|Failed to load/i.test(m.message)
            ? 'Could not download the smart-select model. Check your internet connection and try again.'
            : `Smart select failed: ${m.message}`))
        } else if (m.id === id && m.type === done) {
          w.removeEventListener('message', onMessage)
          try { resolve(read(m)) } catch (err) { reject(err instanceof Error ? err : new Error(String(err))) }
        }
      }
      w.addEventListener('message', onMessage)
      w.postMessage({ ...msg, id }, transfer)
    } catch (err) {
      reject(err instanceof Error ? err : new Error(String(err)))
    }
  })
}

/**
 * Smart select with SlimSAM: `read` a photo once (downloads the model the first time), then `select` with
 * points (keep = the object to select, not keep = a part to leave out) to get a mask, 255 = selected.
 */
export async function readPhoto(pic: HTMLCanvasElement, onPhase: (p: SegmentPhase) => void): Promise<number> {
  const c = pic.getContext('2d', { willReadFrequently: true })
  if (!c) throw new Error('This browser cannot read the photo.')
  const px = c.getImageData(0, 0, pic.width, pic.height), key = nextKey++
  await ask({ type: 'read', key, width: pic.width, height: pic.height, data: px.data.buffer }, [px.data.buffer], onPhase, 'ready', () => null)
  return key
}

export function selectAt(key: number, points: SmartPoint[]): Promise<{ width: number; height: number; data: Uint8Array }> {
  return ask({ type: 'select', key, points }, [], () => {}, 'mask',
    m => ({ width: m.width as number, height: m.height as number, data: new Uint8Array(m.data as ArrayBuffer) }))
}
