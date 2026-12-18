import { useEffect, useState } from 'react'
import { DEFAULT_MODELS, listFreeModels, checkKey } from '../lib/openrouter'
import { listVoices, onVoicesChanged, speak } from '../lib/speech'
import { clearAll } from '../lib/storage'
import { LEVELS } from '../lib/curriculum'
import SttInstall from './SttInstall'

const ACCENTS = [['en-US', 'US'], ['en-GB', 'UK'], ['en-AU', 'AU'], ['en-IN', 'IN']]

export default function Settings({ state, update, t }) {
  const [voices, setVoices] = useState(listVoices())
  const [models, setModels] = useState(state.models.join('\n'))
  const [available, setAvailable] = useState(null)
  const [key, setKey] = useState(state.apiKey)
  const [msg, setMsg] = useState('')
  const [confirm, setConfirm] = useState(false)

  useEffect(() => onVoicesChanged(() => setVoices(listVoices())), [])

  const saveModels = () => {
    const list = models.split('\n').map((s) => s.trim()).filter(Boolean)
    update({ models: list.length ? list : DEFAULT_MODELS })
    setMsg(t.saved)
  }

  const fetchModels = async () => {
    try { setAvailable(await listFreeModels()) } catch { setAvailable([]) }
  }

  const saveKey = async () => {
    try { await checkKey(key.trim()); update({ apiKey: key.trim() }); setMsg(t.keyOk) } catch (e) { setMsg(e.message === 'BAD_KEY' ? t.keyBad : t.keyNet) }
  }

  return (
    <div className="settings">
      <h1>{t.settingsTitle}</h1>
      {msg && <p className="ok" role="status">{msg}</p>}

      <section className="card">
        <fieldset className="seg">
          <legend>{t.langLabel}</legend>
          <label className={state.uiLang === 'pt' ? 'on' : ''}><input type="radio" name="ui" checked={state.uiLang === 'pt'} onChange={() => update({ uiLang: 'pt' })} />Português</label>
          <label className={state.uiLang === 'en' ? 'on' : ''}><input type="radio" name="ui" checked={state.uiLang === 'en'} onChange={() => update({ uiLang: 'en' })} />English</label>
        </fieldset>
      </section>

      <section className="card">
        <label htmlFor="level">{t.chooseStudyLevel}</label>
        <select id="level" value={state.level} onChange={(e) => update({ level: e.target.value })}>
          {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
        </select>
      </section>

      <section className="card">
        <label htmlFor="voice">{t.voice}</label>
        <div className="row">
          <select id="voice" value={state.voiceURI} onChange={(e) => update({ voiceURI: e.target.value })}>
            <option value="">Auto</option>
            {voices.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang})</option>)}
          </select>
          <button className="ghost" onClick={() => speak('Hi! I am your English tutor. How are you today?', { voiceURI: state.voiceURI, rate: state.rate })}>🔊</button>
        </div>
        <label htmlFor="rate">{t.speed}: {state.rate.toFixed(2)}x</label>
        <input id="rate" type="range" min="0.6" max="1.3" step="0.05" value={state.rate} onChange={(e) => update({ rate: +e.target.value })} />
        <label htmlFor="engine">{t.sttEngine}</label>
        <select id="engine" value={state.sttEngine || 'auto'} onChange={(e) => update({ sttEngine: e.target.value })}>
          <option value="auto">{t.sttAuto}</option>
          <option value="whisper">{t.sttWhisper}</option>
          <option value="browser">{t.sttBrowser}</option>
        </select>
        <p className="muted tiny">{t.sttHelp}</p>
        <SttInstall state={state} t={t} />
        <label htmlFor="accent">{t.accent}</label>
        <select id="accent" value={state.recogLang} onChange={(e) => update({ recogLang: e.target.value })}>
          {ACCENTS.map(([v, l]) => <option key={v} value={v}>{l} ({v})</option>)}
        </select>
      </section>

      <section className="card">
        <label htmlFor="key">{t.keyTitle}</label>
        <div className="row">
          <input id="key" type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} />
          <button className="ghost" onClick={saveKey}>{t.save}</button>
        </div>
        <label htmlFor="models">{t.models}</label>
        <p className="muted">{t.modelsHelp}</p>
        <textarea id="models" rows={6} value={models} onChange={(e) => setModels(e.target.value)} spellCheck={false} />
        <div className="row">
          <button className="primary" onClick={saveModels}>{t.save}</button>
          <button className="ghost" onClick={() => setModels(DEFAULT_MODELS.join('\n'))}>{t.resetModels}</button>
          <button className="ghost" onClick={fetchModels}>{t.loadModels}</button>
        </div>
        {available && (
          <ul className="model-list">
            {available.map((m) => (
              <li key={m.id}>
                <button className="link-btn" onClick={() => setModels((cur) => (cur.includes(m.id) ? cur : `${cur.trim()}\n${m.id}`))}>+ {m.id}</button>
                <span className="muted"> {m.context ? `${Math.round(m.context / 1000)}k` : ''}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="muted">{t.privacy}</p>
      {!confirm
        ? <button className="danger" onClick={() => setConfirm(true)}>{t.danger}</button>
        : (
          <div className="errbox">
            <p>{t.dangerConfirm}</p>
            <div className="row">
              <button className="danger" onClick={async () => { await clearAll(); location.reload() }}>{t.yes}</button>
              <button className="ghost" onClick={() => setConfirm(false)}>{t.cancel}</button>
            </div>
          </div>
          )}
    </div>
  )
}
