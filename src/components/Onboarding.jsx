import { useState } from 'react'
import { checkKey } from '../lib/openrouter'
import { sttSupported } from '../lib/speech'
import { micSupported } from '../lib/recorder'
import { STRINGS } from '../lib/i18n'

export default function Onboarding({ state, update }) {
  const [lang, setLang] = useState(state.uiLang || state._navLang)
  const t = STRINGS[lang]
  const [key, setKey] = useState(state.apiKey || '')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    const k = key.trim()
    if (!k) return
    setBusy(true)
    setStatus('')
    try {
      await checkKey(k)
      update({ uiLang: lang, apiKey: k })
    } catch (err) {
      setStatus(err.message === 'BAD_KEY' ? t.keyBad : t.keyNet)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="onboard">
      <section className="hero">
        <h1>{t.appName}</h1>
        <p>{t.tagline}</p>
        <div className="wave" aria-hidden="true">
          {Array.from({ length: 28 }, (_, i) => <span key={i} style={{ animationDelay: `${(i % 7) * 0.12}s`, height: `${20 + ((i * 37) % 60)}%` }} />)}
        </div>
      </section>
      <form className="card form" onSubmit={submit}>
        <h2>{t.welcomeTitle}</h2>
        <fieldset className="seg">
          <legend>{t.langLabel}</legend>
          <label className={lang === 'pt' ? 'on' : ''}><input type="radio" name="lang" checked={lang === 'pt'} onChange={() => setLang('pt')} />Português</label>
          <label className={lang === 'en' ? 'on' : ''}><input type="radio" name="lang" checked={lang === 'en'} onChange={() => setLang('en')} />English</label>
        </fieldset>
        <label htmlFor="apikey"><strong>{t.keyTitle}</strong></label>
        <p className="muted">{t.keyHelp}</p>
        <a className="link" href="https://openrouter.ai/keys" target="_blank" rel="noreferrer">{t.keyLink} ↗</a>
        <input id="apikey" type="password" autoComplete="off" placeholder={t.keyPlaceholder} value={key} onChange={(e) => setKey(e.target.value)} />
        {status && <p className="error">{status}</p>}
        {!sttSupported && !micSupported && <p className="warn">{t.browserWarn}</p>}
        <button className="primary" disabled={busy || !key.trim()}>{busy ? '...' : t.keyCheck}</button>
      </form>
    </div>
  )
}
