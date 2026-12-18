import { useRef, useState, useCallback, useEffect } from 'react'
import { listen, stopSpeaking } from './speech'

// Botão de microfone: mostra a legenda ao vivo enquanto a pessoa fala.
export function useMic({ lang, onFinal }) {
  const [active, setActive] = useState(false)
  const [interim, setInterim] = useState('')
  const [error, setError] = useState('')
  const stopRef = useRef(null)
  const ignoreRef = useRef(false)
  const finalRef = useRef(onFinal)
  finalRef.current = onFinal

  const start = useCallback(() => {
    stopSpeaking()
    setError('')
    setInterim('')
    setActive(true)
    ignoreRef.current = false
    stopRef.current = listen({
      lang,
      onInterim: setInterim,
      onFinal: (text) => { if (text && !ignoreRef.current) finalRef.current?.(text) },
      onError: (e) => { if (e !== 'no-speech' && e !== 'aborted') setError(e) },
      onEnd: () => { setActive(false); setInterim(''); stopRef.current = null },
    })
  }, [lang])

  const stop = useCallback(() => stopRef.current?.(), [])
  // Para sem entregar o texto (ao sair da tela ou encerrar a conversa).
  const cancel = useCallback(() => { ignoreRef.current = true; stopRef.current?.() }, [])
  useEffect(() => () => { ignoreRef.current = true; stopRef.current?.() }, [])

  return { active, interim, error, start, stop, cancel, toggle: () => (stopRef.current ? stop() : start()) }
}
