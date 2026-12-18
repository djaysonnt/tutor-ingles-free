// Interface para o worker do Whisper.
let worker
let nextId = 1
const pending = new Map()
const listeners = new Set()
let readyPromise

function getWorker() {
  if (!worker) {
    worker = new Worker(new URL('./whisper.worker.js', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data }) => {
      if (data.type === 'progress') {
        listeners.forEach((fn) => fn(data))
      } else if (data.type === 'result' || (data.type === 'error' && data.id)) {
        const p = pending.get(data.id)
        pending.delete(data.id)
        if (data.type === 'result') p?.resolve(data.text)
        else p?.reject(new Error(data.message))
      }
    }
  }
  return worker
}

// Baixa o modelo com antecedência. onProgress recebe a fração 0..1 do download.
export function preloadWhisper() {
  if (!readyPromise) {
    readyPromise = new Promise((resolve, reject) => {
      const w = getWorker()
      const onMsg = ({ data }) => {
        if (data.type === 'ready') { w.removeEventListener('message', onMsg); resolve() }
        if (data.type === 'error' && !data.id) { w.removeEventListener('message', onMsg); readyPromise = null; reject(new Error(data.message)) }
      }
      w.addEventListener('message', onMsg)
      w.postMessage({ type: 'load' })
    })
  }
  return readyPromise
}

// Progresso total do download (soma dos arquivos do modelo).
export function onWhisperProgress(cb) {
  const files = new Map()
  const fn = (d) => {
    if (d.status === 'progress' && d.total) files.set(d.file, [d.loaded, d.total])
    if (d.status === 'done' && files.has(d.file)) files.set(d.file, [files.get(d.file)[1], files.get(d.file)[1]])
    let loaded = 0, total = 0
    for (const [l, t] of files.values()) { loaded += l; total += t }
    if (total) cb(loaded / total)
  }
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function transcribe(audio) {
  const id = nextId++
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject })
    getWorker().postMessage({ type: 'transcribe', id, audio }, [audio.buffer])
  })
}

// Verifica se os arquivos do modelo já estão no cache do navegador.
export async function isWhisperInstalled() {
  try {
    if (!('caches' in self)) return false
    const cache = await caches.open('transformers-cache')
    const urls = (await cache.keys()).map((r) => r.url).filter((u) => u.includes('whisper-base.en'))
    return urls.some((u) => u.includes('encoder_model')) && urls.some((u) => u.includes('decoder_model_merged'))
  } catch {
    return false
  }
}
