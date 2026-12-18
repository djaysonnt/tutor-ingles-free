import { useRef, useState, useCallback, useEffect } from 'react'
import { listen, stopSpeaking, sttSupported } from './speech'
import { startRecording, micSupported } from './recorder'
import { preloadWhisper, transcribe, onWhisperProgress } from './whisper'

// Microfone com dois motores:
// - "browser": reconhecimento do navegador (Chrome/Edge), com legenda ao vivo.
// - "whisper": grava o áudio e transcreve com Whisper no próprio navegador (funciona em qualquer navegador).
// - "auto" (padrão): usa os dois; a legenda ao vivo vem do navegador e, se ele não devolver texto, o Whisper transcreve.
export function useMic({ lang, engine = 'auto', onFinal }) {
  const [active, setActive] = useState(false)
  const [interim, setInterim] = useState('')
  const [error, setError] = useState('')
  const [level, setLevel] = useState(0)
  const [transcribing, setTranscribing] = useState(false)
  const [loadPct, setLoadPct] = useState(null)

  const finalRef = useRef(onFinal)
  finalRef.current = onFinal
  const session = useRef(null) // { browserStop, recorder, webText, cancelled }

  const useWhisper = engine !== 'browser' && micSupported
  const useBrowser = engine !== 'whisper' && sttSupported

  useEffect(() => onWhisperProgress((p) => setLoadPct(p < 1 ? Math.round(p * 100) : null)), [])

  const deliver = (s, text) => {
    if (s.cancelled) return
    text = (text || '').replace(/\[[^\]]*\]|\([^)]*\)/g, '').trim() // remove [BLANK_AUDIO], (music) etc.
    if (text) finalRef.current?.(text)
    else setError('no-speech')
  }

  const start = useCallback(async () => {
    if (session.current) return
    stopSpeaking()
    setError('')
    setInterim('')
    const s = { webText: '', cancelled: false }
    session.current = s
    setActive(true)

    if (useWhisper) {
      preloadWhisper().catch(() => {})
      try {
        s.recorder = await startRecording({ onLevel: (l) => setLevel(l) })
      } catch (e) {
        session.current = null
        setActive(false)
        setError(e.name === 'NotAllowedError' ? 'not-allowed' : e.message)
        return
      }
      if (s.cancelled) { s.recorder.cancel(); return }
    }

    if (useBrowser) {
      s.browserStop = listen({
        lang,
        onInterim: (txt) => { if (!s.cancelled) setInterim(txt) },
        onFinal: (txt) => { s.webText = txt },
        onError: (e) => { if (!useWhisper && e !== 'no-speech' && e !== 'aborted') setError(e) },
        onEnd: () => {
          // Só com o motor do navegador: se ele encerrar sozinho, entrega o que ouviu.
          if (!useWhisper && session.current === s) {
            session.current = null
            setActive(false)
            setInterim('')
            deliver(s, s.webText)
          }
        },
      })
    }
  }, [lang, useWhisper, useBrowser])

  const stop = useCallback(async () => {
    const s = session.current
    if (!s) return
    session.current = null
    setActive(false)
    setLevel(0)
    s.browserStop?.() // entrega o texto do navegador na hora (ver speech.js)
    const webText = s.webText.trim()
    setInterim('')
    let audio = null
    try { audio = await s.recorder?.stop() } catch { /* */ }
    if (webText || !s.recorder) return deliver(s, webText)
    if (!audio || audio.length < 16000 * 0.4) return deliver(s, '')
    setTranscribing(true)
    try {
      deliver(s, await transcribe(audio))
    } catch (e) {
      setError(e.message)
    } finally {
      setTranscribing(false)
    }
  }, [])

  // Para sem entregar o texto (ao sair da tela ou encerrar a conversa).
  const cancel = useCallback(() => {
    const s = session.current
    if (!s) return
    s.cancelled = true
    session.current = null
    setActive(false)
    setInterim('')
    s.browserStop?.()
    s.recorder?.cancel()
  }, [])

  useEffect(() => () => {
    const s = session.current
    if (s) { s.cancelled = true; s.browserStop?.(); s.recorder?.cancel() }
  }, [])

  return {
    active, interim, error, level, transcribing, loadPct,
    supported: useWhisper || useBrowser,
    start, stop, cancel,
    toggle: () => (session.current ? stop() : start()),
  }
}
