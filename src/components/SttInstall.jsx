import { useEffect, useState } from 'react'
import { isWhisperInstalled, preloadWhisper, onWhisperProgress } from '../lib/whisper'
import { micSupported } from '../lib/recorder'

// Mostra se o reconhecimento de voz (Whisper) está instalado e oferece um botão para instalar.
// compact: some quando já está instalado.
export default function SttInstall({ state, t, compact }) {
  const [status, setStatus] = useState('checking') // checking | installed | missing | installing | error
  const [pct, setPct] = useState(0)

  useEffect(() => {
    let alive = true
    isWhisperInstalled().then((ok) => alive && setStatus((s) => (s === 'checking' ? (ok ? 'installed' : 'missing') : s)))
    const off = onWhisperProgress((p) => setPct(Math.round(p * 100)))
    return () => { alive = false; off() }
  }, [])

  if (!micSupported || state.sttEngine === 'browser') return null
  if (compact && (status === 'installed' || status === 'checking')) return null

  const install = async () => {
    setStatus('installing')
    setPct(0)
    try {
      await preloadWhisper()
      setStatus('installed')
    } catch {
      setStatus('error')
    }
  }

  return (
    <div className={`stt-install ${status}`}>
      <div>
        <strong>{t.sttTitle}</strong>
        <p className="muted tiny">
          {status === 'installed' ? t.sttInstalled
            : status === 'installing' ? `${t.sttInstalling} ${pct}%`
            : status === 'error' ? t.sttInstallError
            : status === 'checking' ? '...'
            : t.sttMissing}
        </p>
        {status === 'installing' && <div className="progress"><span style={{ width: `${pct}%` }} /></div>}
      </div>
      {(status === 'missing' || status === 'error') && <button className="primary" onClick={install}>{t.sttInstallBtn}</button>}
      {status === 'installed' && <span className="ok">✓</span>}
    </div>
  )
}
