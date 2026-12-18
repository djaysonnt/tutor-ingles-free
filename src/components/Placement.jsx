import { useState } from 'react'
import { PLACEMENT_QUESTIONS, LEVELS } from '../lib/curriculum'
import { chat, extractJson } from '../lib/openrouter'
import { placementEval } from '../lib/prompts'
import { speak } from '../lib/speech'
import MicStatus from './MicStatus'
import SttInstall from './SttInstall'
import { useMic } from '../lib/useMic'
import ErrorBox from './ErrorBox'

export default function Placement({ state, t, onDone, onCancel }) {
  const [step, setStep] = useState(-1) // -1 = introdução
  const [answers, setAnswers] = useState([])
  const [text, setText] = useState('')
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [manual, setManual] = useState(false)

  const mic = useMic({ lang: state.recogLang, engine: state.sttEngine, onFinal: (txt) => setText((prev) => (prev ? prev + ' ' : '') + txt) })
  const total = PLACEMENT_QUESTIONS.length
  const current = PLACEMENT_QUESTIONS[step]

  const ask = (i) => {
    setStep(i)
    setText('')
    if (state.autoSpeak) speak(PLACEMENT_QUESTIONS[i].q, { voiceURI: state.voiceURI, rate: state.rate * 0.95 })
  }

  const evaluate = async (all) => {
    setBusy(true)
    setError(null)
    try {
      const { text: out } = await chat({ apiKey: state.apiKey, models: state.models, messages: placementEval(all, state.uiLang), temperature: 0.2 })
      const json = extractJson(out)
      const level = LEVELS.includes(json?.level) ? json.level : guessLevel(all)
      setResult({ level, summary: json?.summary || '', strengths: json?.strengths || [], weaknesses: json?.weaknesses || [] })
    } catch (e) {
      setError(e)
    } finally {
      setBusy(false)
    }
  }

  const answer = (skip) => {
    mic.cancel()
    const all = [...answers, { ...current, a: skip ? '' : text.trim() }]
    setAnswers(all)
    // Se a pessoa pulou duas seguidas, as próximas serão ainda mais difíceis: encerra.
    const skippedTwo = all.length >= 2 && !all.at(-1).a && !all.at(-2).a
    if (step + 1 < total && !skippedTwo) ask(step + 1)
    else { setStep(total); evaluate(all) }
  }

  if (manual) {
    return (
      <div className="card narrow">
        <h2>{t.chooseLevel}</h2>
        <div className="levels">
          {LEVELS.map((l) => <button key={l} className="lvl" onClick={() => onDone({ level: l, manual: true })}>{l}</button>)}
        </div>
        <button className="ghost" onClick={() => setManual(false)}>{t.cancel}</button>
      </div>
    )
  }

  if (step === -1) {
    return (
      <div className="card narrow">
        <h2>{t.placementTitle}</h2>
        <p>{t.placementIntro}</p>
        {!mic.supported && <p className="warn">{t.browserWarn}</p>}
        <SttInstall state={state} t={t} />
        <div className="row">
          <button className="primary" onClick={() => ask(0)}>{t.start}</button>
          <button className="ghost" onClick={() => setManual(true)}>{t.chooseLevel}</button>
          {onCancel && <button className="ghost" onClick={onCancel}>{t.cancel}</button>}
        </div>
      </div>
    )
  }

  if (step >= total) {
    if (busy) return <div className="card narrow center"><div className="spinner" /><p>{t.evaluating}</p></div>
    if (error) return <div className="card narrow"><ErrorBox error={error} t={t} onRetry={() => evaluate(answers)} /></div>
    if (!result) return null
    return (
      <div className="card narrow result">
        <p className="muted">{t.yourLevel}</p>
        <div className="big-level">{result.level}</div>
        {result.summary && <p>{result.summary}</p>}
        <div className="two">
          {!!result.strengths.length && <div><h3>{t.strengths}</h3><ul>{result.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul></div>}
          {!!result.weaknesses.length && <div><h3>{t.weaknesses}</h3><ul>{result.weaknesses.map((s, i) => <li key={i}>{s}</li>)}</ul></div>}
        </div>
        <button className="primary" onClick={() => onDone(result)}>{t.startPlan}</button>
      </div>
    )
  }

  return (
    <div className="card narrow">
      <div className="progress"><span style={{ width: `${(step / total) * 100}%` }} /></div>
      <p className="muted">{t.question} {step + 1} {t.of} {total}</p>
      <h2 className="question">{current.q}</h2>
      <button className="ghost small" onClick={() => speak(current.q, { voiceURI: state.voiceURI, rate: state.rate * 0.9 })}>🔊 {t.replay}</button>
      <textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder={t.typeHere} aria-label={t.typeHere} />
      <MicStatus mic={mic} t={t} />
      <div className="row">
        {mic.supported && (
          <button className={`mic ${mic.active ? 'rec' : ''}`} onClick={mic.toggle} disabled={mic.transcribing} aria-label={mic.active ? t.stopBtn : t.speakBtn}>
            <MicIcon /> {mic.active ? t.stopBtn : t.speakBtn}
          </button>
        )}
        <button className="primary" disabled={!text.trim() || mic.active || mic.transcribing} onClick={() => answer(false)}>{step + 1 === total ? t.finish : t.next}</button>
        <button className="ghost" onClick={() => answer(true)}>{t.skip}</button>
      </div>
    </div>
  )
}

// Estimativa simples caso o modelo não devolva um nível válido.
function guessLevel(all) {
  let best = 'A1'
  for (const a of all) if (a.a && a.a.split(/\s+/).length >= 8) best = a.level
  return best
}

export function MicIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </svg>
  )
}
