// Mostra o estado do microfone: legenda ao vivo, volume, transcrição e erros.
export default function MicStatus({ mic, t, className = 'live-sub' }) {
  if (mic.active) {
    return (
      <div className={className}>
        <span className="lvl-bar" aria-hidden="true"><span style={{ width: `${Math.min(100, mic.level * 220)}%` }} /></span>
        <span>{mic.interim || t.listening}</span>
      </div>
    )
  }
  if (mic.transcribing) {
    return (
      <div className={className}>
        <span>{mic.loadPct != null ? `${t.downloadingStt} ${mic.loadPct}%` : t.transcribing}</span>
      </div>
    )
  }
  if (mic.error) {
    const msg = mic.error === 'not-allowed' ? t.micDenied : mic.error === 'no-speech' ? t.noSpeech : `${t.micError} (${mic.error})`
    return <p className="error" role="alert">{msg}</p>
  }
  return null
}
