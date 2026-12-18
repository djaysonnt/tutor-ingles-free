import { useRef, useState, useCallback, useEffect } from 'react'
import { listen, stopSpeaking } from './speech'

// Botão de microfone: mostra a legenda ao vivo enquanto a pessoa fala.
export function useMic({ lang, onFinal }) {
  const [active, setActive] = useState(false)
  const [interim, setInterim] = useState('')
  const [error, setError] = useState('')
  const stopRef = useRef(null)
  const finalRef = useRef(onFinal)
  finalRef.current = onFinal

  const start = useCallback(() => {
    stopSpeaking()
    setError('')
    setInterim('')
    setActive(true)
    stopRef.current = listen({
      lang,
      onInterim: setInterim,
      onFinal: (text) => { if (text) finalRef.current?.(text) },
      onError: (e) => { if (e !== 'no-speech' && e !== 'aborted') setError(e) },
      onEnd: () => { setActive(false); setInterim(''); stopRef.current = null },
    })
  }, [lang])

  const stop = useCallback(() => stopRef.current?.(), [])
  useEffect(() => () => stopRef.current?.(), [])

  return { active, interim, error, start, stop, toggle: () => (stopRef.current ? stop() : start()) }
}
