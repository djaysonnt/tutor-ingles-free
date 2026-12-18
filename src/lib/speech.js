// Fala (TTS) e reconhecimento de voz (STT) gratuitos, usando a Web Speech API do navegador.
const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)

export const sttSupported = !!SR
export const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window

export function listVoices() {
  if (!ttsSupported) return []
  return speechSynthesis.getVoices().filter((v) => v.lang?.toLowerCase().startsWith('en'))
}

export function onVoicesChanged(cb) {
  if (!ttsSupported) return () => {}
  speechSynthesis.addEventListener('voiceschanged', cb)
  return () => speechSynthesis.removeEventListener('voiceschanged', cb)
}

// Fala o texto e chama onWord(charIndex) a cada palavra, para destacar a legenda.
export function speak(text, { voiceURI, rate = 1, onWord, onEnd } = {}) {
  if (!ttsSupported || !text) { onEnd?.(); return }
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  const voice = speechSynthesis.getVoices().find((v) => v.voiceURI === voiceURI) || listVoices()[0]
  if (voice) u.voice = voice
  u.lang = voice?.lang || 'en-US'
  u.rate = rate
  u.onboundary = (e) => { if (e.name === 'word' || e.name === undefined) onWord?.(e.charIndex) }
  u.onend = () => onEnd?.()
  u.onerror = () => onEnd?.()
  speechSynthesis.speak(u)
}

export function stopSpeaking() {
  if (ttsSupported) speechSynthesis.cancel()
}

// Inicia o reconhecimento. onInterim mostra a legenda ao vivo; onFinal entrega o texto final.
// O stop() devolvido entrega o texto na hora (final + parcial), sem esperar o navegador
// encerrar: alguns navegadores demoram ou nunca disparam "onend" depois de stop().
export function listen({ lang = 'en-US', onInterim, onFinal, onError, onEnd }) {
  if (!SR) { onError?.('unsupported'); return () => {} }
  const rec = new SR()
  rec.lang = lang
  rec.interimResults = true
  rec.continuous = true
  let finalText = ''
  let interimText = ''
  let done = false
  const finish = () => {
    if (done) return
    done = true
    onFinal?.((finalText + interimText).trim())
    onEnd?.()
  }
  rec.onresult = (e) => {
    if (done) return
    let interim = ''
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i]
      if (r.isFinal) finalText += r[0].transcript + ' '
      else interim += r[0].transcript
    }
    interimText = interim
    onInterim?.((finalText + interim).trim())
  }
  rec.onerror = (e) => { if (!done) onError?.(e.error) }
  rec.onend = finish
  try { rec.start() } catch (e) { onError?.(e.message); finish() }
  return () => {
    finish()
    try { rec.abort() } catch { /* já encerrado */ }
  }
}
