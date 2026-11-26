import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Transformers.js ships its own WebAssembly runtime; serving it as-is avoids a dev-server reload the
  // first time the background-removal worker loads it.
  optimizeDeps: { exclude: ['@huggingface/transformers'] },
  worker: { format: 'es' },
})
