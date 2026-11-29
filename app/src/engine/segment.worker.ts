/// <reference lib="webworker" />
// Smart select: SlimSAM (a slimmed-down Segment Anything, Apache-2.0) in a background thread. The photo is read
// once (its "embeddings"); every click after that returns the object under it in a fraction of a second.
// The model downloads once from Hugging Face (about 21 MB with a GPU, 14 MB without) and is then cached.
import { AutoProcessor, env, RawImage, SamModel, type Tensor } from '@huggingface/transformers'

const MODEL = 'Xenova/slimsam-77-uniform'
env.allowLocalModels = false

type Sizes = { original_sizes: [number, number][]; reshaped_input_sizes: [number, number][] }
type Processor = ((im: RawImage) => Promise<Sizes & { pixel_values: Tensor }>) & {
  reshape_input_points: (p: number[][][][], o: Sizes['original_sizes'], r: Sizes['reshaped_input_sizes']) => Tensor
  image_processor: { add_input_labels: (l: number[][][], p: Tensor) => Tensor }
  post_process_masks: (m: Tensor, o: Sizes['original_sizes'], r: Sizes['reshaped_input_sizes']) => Promise<Tensor[]>
}
type Embeddings = { image_embeddings: Tensor; image_positional_embeddings: Tensor }

let loaded: Promise<{ model: SamModel; processor: Processor }> | null = null
let photo: { key: number; sizes: Sizes; embeddings: Embeddings } | null = null

const post = (msg: unknown, transfer: Transferable[] = []) => (self as unknown as Worker).postMessage(msg, transfer)
const progress = (p: { status: string; progress?: number }) => {
  if (p.status === 'progress_total' && typeof p.progress === 'number') post({ type: 'progress', progress: p.progress })
}

async function hasWebGPU() {
  try {
    const gpu = (navigator as unknown as { gpu?: { requestAdapter: () => Promise<unknown> } }).gpu
    return !!(gpu && await gpu.requestAdapter())
  } catch {
    return false
  }
}

/** WebGPU with half-precision weights when available, otherwise the smaller quantized weights on the CPU. */
function load() {
  loaded ??= (async () => {
    const gpu = await hasWebGPU()
    const open = async (device: 'webgpu' | 'wasm') => await SamModel.from_pretrained(MODEL, { device, dtype: device === 'webgpu' ? 'fp16' : 'q8', progress_callback: progress }) as unknown as SamModel
    let model: SamModel
    try { model = await open(gpu ? 'webgpu' : 'wasm') } catch (e) { if (!gpu) throw e; model = await open('wasm') }
    const processor = await AutoProcessor.from_pretrained(MODEL) as unknown as Processor
    return { model: model as SamModel, processor }
  })()
  loaded.catch(() => { loaded = null }) // allow a retry after a failed download
  return loaded
}

self.onmessage = async (e: MessageEvent) => {
  const m = e.data
  try {
    const { model, processor } = await load()
    if (m.type === 'read') {
      post({ id: m.id, type: 'working' })
      const im = new RawImage(new Uint8ClampedArray(m.data), m.width, m.height, 4).rgb()
      const inputs = await processor(im)
      const embeddings = await (model as unknown as { get_image_embeddings: (i: unknown) => Promise<Embeddings> }).get_image_embeddings(inputs)
      photo = { key: m.key, sizes: { original_sizes: inputs.original_sizes, reshaped_input_sizes: inputs.reshaped_input_sizes }, embeddings }
      post({ id: m.id, type: 'ready' })
    } else if (m.type === 'select') {
      if (!photo || photo.key !== m.key) throw new Error('The photo has not been read yet.')
      const pts: { x: number; y: number; keep: boolean }[] = m.points
      const input_points = processor.reshape_input_points([[pts.map(p => [p.x, p.y])]], photo.sizes.original_sizes, photo.sizes.reshaped_input_sizes)
      const input_labels = processor.image_processor.add_input_labels([[pts.map(p => (p.keep ? 1 : 0))]], input_points)
      const out = await (model as unknown as (i: unknown) => Promise<{ pred_masks: Tensor; iou_scores: Tensor }>)({ ...photo.embeddings, input_points, input_labels })
      const masks = await processor.post_process_masks(out.pred_masks, photo.sizes.original_sizes, photo.sizes.reshaped_input_sizes)
      // Three candidate masks come back; use the one the model is most confident in.
      const scores = out.iou_scores.data as Float32Array
      let best = 0
      for (let i = 1; i < scores.length; i++) if (scores[i] > scores[best]) best = i
      const [, , h, w] = masks[0].dims, all = masks[0].data as Uint8Array, data = new Uint8Array(w * h)
      for (let i = 0; i < w * h; i++) data[i] = all[best * w * h + i] ? 255 : 0
      post({ id: m.id, type: 'mask', width: w, height: h, data: data.buffer }, [data.buffer])
    }
  } catch (err) {
    post({ id: m.id, type: 'error', message: err instanceof Error ? err.message : String(err) })
  }
}
