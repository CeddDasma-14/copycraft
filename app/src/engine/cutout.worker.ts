/// <reference lib="webworker" />
// Runs the background-removal model (BRIA RMBG-1.4) off the main thread so the page stays responsive.
// The model downloads once from Hugging Face and is then served from the browser cache.
// Pre- and post-processing are done here (resize to 1024², normalise, mask back to full size), so only
// the model itself comes from the library.
import { AutoModel, env, Tensor } from '@huggingface/transformers'

const MODEL = 'briaai/RMBG-1.4'
const SIZE = 1024 // the model's input resolution
env.allowLocalModels = false

type Model = (inputs: { input: Tensor }) => Promise<{ output: Tensor }>
let model: Promise<Model> | null = null

const post = (msg: unknown, transfer: Transferable[] = []) => (self as unknown as Worker).postMessage(msg, transfer)
const progress = (p: { status: string; progress?: number }) => {
  if (p.status === 'progress_total' && typeof p.progress === 'number') post({ type: 'progress', progress: p.progress })
}

/** WebGPU when the browser has it (fast), otherwise WebAssembly on the CPU (slower, works everywhere). */
async function hasWebGPU() {
  try {
    const gpu = (navigator as unknown as { gpu?: { requestAdapter: () => Promise<unknown> } }).gpu
    return !!(gpu && await gpu.requestAdapter())
  } catch {
    return false
  }
}

function load(): Promise<Model> {
  model ??= (async () => {
    // RMBG-1.4 has its own architecture; 'custom' tells the library to load the ONNX graph as-is.
    const open = (device: 'webgpu' | 'wasm') => AutoModel.from_pretrained(MODEL, {
      config: { model_type: 'custom' } as never, device, dtype: device === 'webgpu' ? 'fp16' : 'q8', progress_callback: progress,
    }) as unknown as Promise<Model>
    const gpu = await hasWebGPU()
    post({ type: 'device', device: gpu ? 'webgpu' : 'wasm' })
    if (!gpu) return open('wasm')
    try {
      return await open('webgpu')
    } catch {
      post({ type: 'device', device: 'wasm' })
      return open('wasm')
    }
  })()
  model.catch(() => { model = null }) // allow a retry after a failed download
  return model
}

/** RGBA pixels → 1×3×1024×1024 float tensor, scaled to 0–1 and centred on 0.5 (as RMBG-1.4 expects). */
function toInput(rgba: Uint8ClampedArray<ArrayBuffer>, w: number, h: number): Tensor {
  const src = new OffscreenCanvas(w, h)
  src.getContext('2d')!.putImageData(new ImageData(rgba, w, h), 0, 0)
  const dst = new OffscreenCanvas(SIZE, SIZE), c = dst.getContext('2d')!
  c.drawImage(src, 0, 0, SIZE, SIZE)
  const px = c.getImageData(0, 0, SIZE, SIZE).data, n = SIZE * SIZE, data = new Float32Array(3 * n)
  for (let i = 0; i < n; i++) {
    data[i] = px[i * 4] / 255 - .5
    data[n + i] = px[i * 4 + 1] / 255 - .5
    data[2 * n + i] = px[i * 4 + 2] / 255 - .5
  }
  return new Tensor('float32', data, [1, 3, SIZE, SIZE])
}

/** The model's 1024² mask, stretched back to the photo size and written into its alpha channel. */
function applyMask(rgba: Uint8ClampedArray, w: number, h: number, mask: Float32Array) {
  let lo = Infinity, hi = -Infinity
  for (const v of mask) { if (v < lo) lo = v; if (v > hi) hi = v }
  const range = hi - lo || 1, small = new ImageData(SIZE, SIZE)
  for (let i = 0; i < mask.length; i++) { small.data[i * 4 + 3] = Math.round((mask[i] - lo) / range * 255) }
  const m = new OffscreenCanvas(SIZE, SIZE); m.getContext('2d')!.putImageData(small, 0, 0)
  const big = new OffscreenCanvas(w, h), c = big.getContext('2d')!
  c.imageSmoothingQuality = 'high'; c.drawImage(m, 0, 0, w, h)
  const a = c.getImageData(0, 0, w, h).data
  for (let i = 3; i < rgba.length; i += 4) rgba[i] = a[i]
  removeSpecks(rgba, w, h)
}

/**
 * Clears small kept islands far from the product (dust-like specks; common with the compressed model used when
 * there is no GPU). Islands under 1% of the largest one are made transparent.
 */
function removeSpecks(rgba: Uint8ClampedArray, w: number, h: number) {
  const n = w * h, label = new Int32Array(n), sizes: number[] = [0]
  const stack: number[] = []
  for (let s = 0; s < n; s++) {
    if (label[s] || rgba[s * 4 + 3] < 128) continue
    const id = sizes.length
    let count = 0
    label[s] = id; stack.push(s)
    while (stack.length) {
      const i = stack.pop()!, x = i % w
      count++
      if (x > 0 && !label[i - 1] && rgba[(i - 1) * 4 + 3] >= 128) { label[i - 1] = id; stack.push(i - 1) }
      if (x < w - 1 && !label[i + 1] && rgba[(i + 1) * 4 + 3] >= 128) { label[i + 1] = id; stack.push(i + 1) }
      if (i >= w && !label[i - w] && rgba[(i - w) * 4 + 3] >= 128) { label[i - w] = id; stack.push(i - w) }
      if (i < n - w && !label[i + w] && rgba[(i + w) * 4 + 3] >= 128) { label[i + w] = id; stack.push(i + w) }
    }
    sizes.push(count)
  }
  const keep = Math.max(...sizes) * .01
  // Keep only what lies within R pixels of a real island: that clears small islands and faint haze or specks
  // anywhere else, while the soft edge right around the product stays.
  const R = 4, near = new Uint8Array(n), tmp = new Uint8Array(n)
  for (let i = 0; i < n; i++) if (label[i] && sizes[label[i]] >= keep) near[i] = 1
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let v = 0
    for (let k = Math.max(0, x - R); k <= Math.min(w - 1, x + R) && !v; k++) v = near[y * w + k]
    tmp[y * w + x] = v
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let v = 0
    for (let k = Math.max(0, y - R); k <= Math.min(h - 1, y + R) && !v; k++) v = tmp[k * w + x]
    if (!v) rgba[(y * w + x) * 4 + 3] = 0
  }
}

self.onmessage = async (e: MessageEvent<{ id: number; width: number; height: number; data: ArrayBuffer }>) => {
  const { id, width, height, data } = e.data
  try {
    const run = await load()
    post({ type: 'working' })
    const rgba = new Uint8ClampedArray(data)
    const { output } = await run({ input: toInput(rgba, width, height) })
    applyMask(rgba, width, height, output.data as Float32Array)
    post({ type: 'done', id, width, height, data: rgba.buffer }, [rgba.buffer])
  } catch (err) {
    post({ type: 'error', id, message: err instanceof Error ? err.message : String(err) })
  }
}
