// Grava o microfone e devolve o áudio em 16 kHz mono, o formato que o Whisper espera.
export const micSupported = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined'

export async function startRecording({ onLevel } = {}) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
  const rec = new MediaRecorder(stream)
  const chunks = []
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data)
  rec.start(250)

  // Medidor de volume, para mostrar que o microfone está captando.
  let raf, ac
  if (onLevel) {
    ac = new AudioContext()
    const an = ac.createAnalyser()
    ac.createMediaStreamSource(stream).connect(an)
    const buf = new Uint8Array(an.fftSize)
    const tick = () => {
      an.getByteTimeDomainData(buf)
      let m = 0
      for (const v of buf) m = Math.max(m, Math.abs(v - 128))
      onLevel(m / 128)
      raf = requestAnimationFrame(tick)
    }
    tick()
  }

  let stopped = false
  const cleanup = () => {
    cancelAnimationFrame(raf)
    ac?.close().catch(() => {})
    stream.getTracks().forEach((t) => t.stop())
  }

  return {
    // Para a gravação e devolve Float32Array em 16 kHz.
    stop: () => new Promise((resolve, reject) => {
      if (stopped) return resolve(null)
      stopped = true
      rec.onstop = async () => {
        cleanup()
        try {
          const blob = new Blob(chunks, { type: rec.mimeType })
          const ctx = new AudioContext({ sampleRate: 16000 })
          const decoded = await ctx.decodeAudioData(await blob.arrayBuffer())
          ctx.close().catch(() => {})
          resolve(decoded.getChannelData(0).slice())
        } catch (e) { reject(e) }
      }
      rec.stop()
    }),
    cancel: () => { if (!stopped) { stopped = true; rec.onstop = cleanup; rec.stop() } },
  }
}
