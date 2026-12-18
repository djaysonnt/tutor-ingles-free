import { useEffect, useRef, useState } from 'react'
import { FREE_TALK } from '../lib/curriculum'
import { chat, extractJson } from '../lib/openrouter'
import { tutorSystem, sessionReview, OPENING } from '../lib/prompts'
import { speak, stopSpeaking, sttSupported } from '../lib/speech'
import { useMic } from '../lib/useMic'
import { newCard, mergeCards, today } from '../lib/srs'
import { MicIcon } from './Placement'
import ErrorBox from './ErrorBox'

export default function Chat({ state, update, t, goal: goalProp, onBack }) {
  const goal = goalProp || FREE_TALK
  const [msgs, setMsgs] = useState([]) // {role, text, raw, corrections, vocab, model}
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [speaking, setSpeaking] = useState(null) // {idx, char}
  const [showSubs, setShowSubs] = useState(state.subtitles)
  const [autoSpeak, setAutoSpeak] = useState(state.autoSpeak)
  const [review, setReview] = useState(null)
  const [ending, setEnding] = useState(false)
  const started = useRef(Date.now())
  const listRef = useRef(null)
  const msgsRef = useRef(msgs)
  msgsRef.current = msgs

  const mic = useMic({ lang: state.recogLang, onFinal: (txt) => send(txt) })
  const system = tutorSystem({ level: state.level, goal, uiLang: state.uiLang, mistakes: state.mistakes })

  const say = (text, idx) => {
    setSpeaking({ idx, char: 0 })
    speak(text, {
      voiceURI: state.voiceURI,
      rate: state.rate,
      onWord: (char) => setSpeaking({ idx, char }),
      onEnd: () => setSpeaking((s) => (s?.idx === idx ? null : s)),
    })
  }

  const ask = async (history) => {
    setBusy(true)
    setError(null)
    try {
      const apiMsgs = [
        { role: 'system', content: system },
        { role: 'user', content: OPENING },
        ...history.map((m) => ({ role: m.role, content: m.role === 'assistant' ? m.raw : m.text })),
      ]
      const { text, model } = await chat({ apiKey: state.apiKey, models: state.models, messages: apiMsgs })
      const json = extractJson(text)
      const reply = (json?.reply || stripJson(text)).trim()
      const corrections = (json?.corrections || []).filter((c) => c?.original && c?.corrected && norm(c.original) !== norm(c.corrected))
      const vocab = (json?.vocab || []).filter((v) => v?.word && v?.meaning)
      const raw = JSON.stringify({ reply, corrections, vocab })

      const next = history.slice()
      const lastUser = next.length - 1
      if (lastUser >= 0 && next[lastUser].role === 'user') next[lastUser] = { ...next[lastUser], corrections, checked: true }
      next.push({ role: 'assistant', text: reply, raw, vocab, model })
      setMsgs(next)
      if (autoSpeak) say(reply, next.length - 1)
    } catch (e) {
      setError(e)
      setMsgs(history)
    } finally {
      setBusy(false)
    }
  }

  // Abre a conversa com a primeira fala do tutor.
  const opened = useRef(false)
  useEffect(() => {
    if (!opened.current) { opened.current = true; ask([]) }
    return () => stopSpeaking()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
  }, [msgs, busy, mic.interim])

  function send(textArg) {
    const text = (textArg ?? input).trim()
    if (!text || busy) return
    stopSpeaking()
    setInput('')
    const history = [...msgsRef.current, { role: 'user', text }]
    setMsgs(history)
    ask(history)
  }

  const end = async () => {
    stopSpeaking()
    mic.cancel()
    const userTurns = msgs.filter((m) => m.role === 'user')
    const seconds = Math.round((Date.now() - started.current) / 1000)

    const corrections = userTurns.flatMap((m) => m.corrections || [])
    const vocab = msgs.flatMap((m) => m.vocab || [])
    const cards = [
      ...vocab.map((v) => newCard({ kind: 'word', front: v.word, back: v.meaning })),
      ...corrections.map((c) => newCard({ kind: 'fix', front: c.original, back: c.corrected, note: c.explanation })),
    ]

    let result = { achieved: false, feedback: '', focus: [] }
    if (userTurns.length >= 3) {
      setEnding(true)
      try {
        const transcript = msgs.map((m) => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${m.text}`).join('\n')
        const { text } = await chat({ apiKey: state.apiKey, models: state.models, messages: sessionReview({ level: state.level, goal, transcript, uiLang: state.uiLang }), temperature: 0.2 })
        const json = extractJson(text)
        if (json) result = { achieved: !!json.achieved, feedback: json.feedback || '', focus: json.focus || [] }
      } catch { /* sem avaliação: ainda salva o progresso */ }
      setEnding(false)
    }

    update((s) => ({
      stats: {
        sessions: s.stats.sessions + (userTurns.length ? 1 : 0),
        seconds: s.stats.seconds + (userTurns.length ? seconds : 0),
        days: userTurns.length ? [...new Set([...s.stats.days, today()])].slice(-400) : s.stats.days,
      },
      completed: result.achieved && goal.id !== 'free' ? { ...s.completed, [goal.id]: true } : s.completed,
      cards: mergeCards(s.cards, cards),
      mistakes: [...new Set([...result.focus, ...corrections.map((c) => c.explanation).filter(Boolean), ...s.mistakes])].slice(0, 20),
    }))
    setReview({ ...result, turns: userTurns.length, corrections: corrections.length, words: cards.length })
  }

  if (ending) return <div className="card narrow center"><div className="spinner" /><p>{t.thinking}</p></div>

  if (review) {
    return (
      <div className="card narrow result">
        <p className="muted">{t.sessionFeedback}</p>
        {goal.id !== 'free' && review.turns >= 3 && <h2>{review.achieved ? t.achieved : t.notYet}</h2>}
        {review.feedback && <p>{review.feedback}</p>}
        {!!review.focus?.length && <ul>{review.focus.map((f, i) => <li key={i}>{f}</li>)}</ul>}
        <p className="muted">+{review.words} {t.stats.words}</p>
        <button className="primary" onClick={onBack}>{t.backToPlan}</button>
      </div>
    )
  }

  const lastTutor = [...msgs].map((m, i) => [m, i]).reverse().find(([m]) => m.role === 'assistant')

  return (
    <div className="chat">
      <div className="chat-head">
        <div>
          <p className="muted">{state.level} · {state.uiLang === 'pt' ? goal.pt : goal.en}</p>
          <p className="scene">{goal.scene}</p>
        </div>
        <div className="toggles">
          <label><input type="checkbox" checked={autoSpeak} onChange={(e) => { setAutoSpeak(e.target.checked); update({ autoSpeak: e.target.checked }); if (!e.target.checked) stopSpeaking() }} /> {t.autoSpeak}</label>
          <label><input type="checkbox" checked={showSubs} onChange={(e) => { setShowSubs(e.target.checked); update({ subtitles: e.target.checked }) }} /> {t.subtitles}</label>
          <button className="ghost small" onClick={end} disabled={busy}>{t.endSession}</button>
        </div>
      </div>

      <div className="msgs" ref={listRef} aria-live="polite">
        {msgs.map((m, i) => m.role === 'assistant'
          ? <TutorMsg key={i} m={m} idx={i} t={t} showSubs={showSubs} speaking={speaking} onPlay={() => say(m.text, i)} />
          : <UserMsg key={i} m={m} t={t} />)}
        {busy && <div className="bubble tutor typing"><span /><span /><span /></div>}
        {error && <ErrorBox error={error} t={t} onRetry={() => ask(msgsRef.current)} />}
      </div>

      {/* Legenda ao estilo de vídeo: fala do tutor ou a fala ao vivo do aluno */}
      <div className="subtitle-bar" aria-hidden="true">
        {mic.active
          ? <span className="you">{mic.interim || t.listening}</span>
          : speaking && lastTutor && showSubs
            ? <Highlighted text={msgs[speaking.idx]?.text || ''} char={speaking.char} />
            : null}
      </div>

      {mic.error && <p className="error">{mic.error === 'not-allowed' ? t.micDenied : mic.error}</p>}
      <form className="composer" onSubmit={(e) => { e.preventDefault(); send() }}>
        {sttSupported && (
          <button type="button" className={`mic big ${mic.active ? 'rec' : ''}`} onClick={mic.toggle} disabled={busy && !mic.active} aria-label={mic.active ? t.stopBtn : t.speakBtn}>
            <MicIcon />
          </button>
        )}
        <input id="chat-input" value={input} onChange={(e) => setInput(e.target.value)} placeholder={t.typeHere} aria-label={t.typeHere} autoComplete="off" />
        <button className="primary" disabled={!input.trim() || busy}>{t.send}</button>
      </form>
    </div>
  )
}

function TutorMsg({ m, idx, t, showSubs, speaking, onPlay }) {
  const [reveal, setReveal] = useState(false)
  const hidden = !showSubs && !reveal
  const isSpeaking = speaking?.idx === idx
  return (
    <div className="bubble tutor">
      <div className={hidden ? 'blur' : ''} onClick={() => setReveal(true)}>
        {isSpeaking && !hidden ? <Highlighted text={m.text} char={speaking.char} /> : m.text}
      </div>
      <div className="meta">
        <button className="ghost tiny-btn" onClick={onPlay} aria-label={t.replay}>🔊</button>
        {!!m.vocab?.length && (
          <span className="vocab">{m.vocab.map((v, i) => <span key={i} title={v.meaning}><b>{v.word}</b> {v.meaning}</span>)}</span>
        )}
      </div>
    </div>
  )
}

function UserMsg({ m, t }) {
  return (
    <div className="user-wrap">
      <div className="bubble user">{m.text}</div>
      {m.checked && (
        m.corrections?.length
          ? (
            <div className="fixes">
              <p className="fix-title">{t.corrections}</p>
              {m.corrections.map((c, i) => (
                <div key={i} className="fix">
                  <div><s>{c.original}</s> <span aria-hidden="true">→</span> <ins>{c.corrected}</ins></div>
                  {c.explanation && <p>{c.explanation}</p>}
                </div>
              ))}
            </div>
            )
          : <p className="ok">✓ {t.perfect}</p>
      )}
    </div>
  )
}

function Highlighted({ text, char }) {
  const end = text.slice(char).search(/\s|$/) + char
  return (
    <span>
      <span className="spoken">{text.slice(0, char)}</span>
      <mark>{text.slice(char, end)}</mark>
      {text.slice(end)}
    </span>
  )
}

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9' ]/g, '').replace(/\s+/g, ' ').trim()

function stripJson(text) {
  return text.replace(/```[\s\S]*?```/g, '').replace(/[{}"]/g, '').trim() || text
}
