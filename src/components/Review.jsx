import { useMemo, useState } from 'react'
import { grade, isDue } from '../lib/srs'
import { speak } from '../lib/speech'

export default function Review({ state, update, t }) {
  const due = useMemo(() => state.cards.filter(isDue), [state.cards])
  const [i, setI] = useState(0)
  const [show, setShow] = useState(false)
  const card = due[i] || due[0]

  const answer = (knew) => {
    update((s) => ({ cards: s.cards.map((c) => (c.id === card.id ? grade(c, knew) : c)) }))
    setShow(false)
    setI(0)
  }

  return (
    <div className="review">
      <h1>{t.reviewTitle}</h1>
      <p className="muted">{t.reviewIntro}</p>
      <p className="muted">{due.length} {t.dueToday} · {state.cards.length} {t.allCards}</p>
      {!card ? (
        <div className="card narrow center"><p>{t.reviewEmpty}</p></div>
      ) : (
        <div className="card narrow flash">
          <p className="kind">{card.kind === 'fix' ? t.corrections : t.newWords}</p>
          <p className="front">
            {card.kind === 'fix' ? <s>{card.front}</s> : card.front}
            <button className="ghost tiny-btn" onClick={() => speak(card.kind === 'fix' ? card.back : card.front, { voiceURI: state.voiceURI, rate: state.rate })} aria-label={t.replay}>🔊</button>
          </p>
          {show ? (
            <>
              <p className="back">{card.kind === 'fix' ? <ins>{card.back}</ins> : card.back}</p>
              {card.note && <p className="muted">{card.note}</p>}
              <div className="row">
                <button className="ghost" onClick={() => answer(false)}>{t.forgot}</button>
                <button className="primary" onClick={() => answer(true)}>{t.knewIt}</button>
              </div>
            </>
          ) : (
            <button className="primary" onClick={() => setShow(true)}>{t.showAnswer}</button>
          )}
        </div>
      )}
    </div>
  )
}
