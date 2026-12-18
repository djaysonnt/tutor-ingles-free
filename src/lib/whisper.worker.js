// Reconhecimento de voz com Whisper rodando no próprio navegador (grátis, sem servidor).
// O modelo é baixado uma vez do Hugging Face e fica no cache do navegador.
import { pipeline, env } from '@huggingface/transformers'

env.allowLocalModels = false
const MODEL = 'onnx-community/whisper-base.en'
let asr

async function load() {
  if (asr) return asr
  const webgpu = !!self.navigator?.gpu && !!(await self.navigator.gpu.requestAdapter().catch(() => null))
  const progress = (p) => self.postMessage({ type: 'progress', ...p })
  asr = await pipeline('automatic-speech-recognition', MODEL, webgpu
    ? { device: 'webgpu', dtype: { encoder_model: 'fp32', decoder_model_merged: 'q4' }, progress_callback: progress }
    : { device: 'wasm', dtype: 'q8', progress_callback: progress })
  return asr
}

self.onmessage = async ({ data }) => {
  try {
    if (data.type === 'load') {
      await load()
      self.postMessage({ type: 'ready' })
    } else if (data.type === 'transcribe') {
      const model = await load()
      const out = await model(data.audio, { chunk_length_s: 30, stride_length_s: 5 })
      self.postMessage({ type: 'result', id: data.id, text: (out.text || '').trim() })
    }
  } catch (e) {
    self.postMessage({ type: 'error', id: data.id, message: e.message || String(e) })
  }
}
