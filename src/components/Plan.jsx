import { CURRICULUM, FREE_TALK, LEVELS } from '../lib/curriculum'
import { isDue, today } from '../lib/srs'
import SttInstall from './SttInstall'

export default function Plan({ state, update, t, onPractice, onRetest }) {
  const lang = state.uiLang
  const goals = CURRICULUM[state.level] || []
  const doneCount = goals.filter((g) => state.completed[g.id]).length
  const allDone = goals.length > 0 && doneCount === goals.length
  const due = state.cards.filter(isDue).length
  const streak = calcStreak(state.stats.days)

  const stats = [
    [state.stats.sessions, t.stats.sessions],
    [Math.round(state.stats.seconds / 60), t.stats.minutes],
    [due, t.stats.words],
    [streak, t.stats.streak],
  ]

  return (
    <div className="plan">
      <section className="plan-head">
        <div>
          <p className="muted">{t.planTitle}</p>
          <h1>{t.level} {state.level}</h1>
          <p>{t.planIntro}</p>
        </div>
        <div className="ladder-wrap">
          <p className="muted tiny">{t.chooseStudyLevel}</p>
          <ol className="ladder" aria-label={t.chooseStudyLevel}>
            {LEVELS.map((l) => (
              <li key={l}>
                <button
                  className={l === state.level ? 'cur' : LEVELS.indexOf(l) < LEVELS.indexOf(state.level) ? 'past' : ''}
                  aria-pressed={l === state.level}
                  onClick={() => update({ level: l })}
                >{l}</button>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <SttInstall state={state} t={t} compact />

      <div className="stats">
        {stats.map(([n, label]) => <div key={label}><strong>{n}</strong><span>{label}</span></div>)}
      </div>

      <div className="progress big" aria-label={`${doneCount}/${goals.length}`}><span style={{ width: `${(doneCount / Math.max(goals.length, 1)) * 100}%` }} /></div>
      <p className="muted">{doneCount}/{goals.length}</p>

      {allDone && (
        <div className="levelup">
          <p>{t.levelUpReady}</p>
          <button className="primary" onClick={onRetest}>{t.retest}</button>
        </div>
      )}

      <ul className="goals">
        {goals.map((g) => {
          const done = !!state.completed[g.id]
          return (
            <li key={g.id} className={done ? 'done' : ''}>
              <span className="check" aria-hidden="true">{done ? '✓' : ''}</span>
              <div>
                <strong>{lang === 'pt' ? g.pt : g.en}</strong>
                {lang === 'pt' && <span className="muted en">{g.en}</span>}
              </div>
              <button className={done ? 'ghost' : 'primary'} onClick={() => onPractice(g)}>{done ? t.practice : t.practice}</button>
            </li>
          )
        })}
        <li className="free">
          <span className="check" aria-hidden="true">∞</span>
          <div><strong>{t.freeTalk}</strong><span className="muted">{t.freeTalkDesc}</span></div>
          <button className="ghost" onClick={() => onPractice(FREE_TALK)}>{t.practice}</button>
        </li>
      </ul>

      {!allDone && <button className="link-btn" onClick={onRetest}>{t.retest}</button>}
    </div>
  )
}

function calcStreak(days) {
  const set = new Set(days)
  let n = 0
  const d = new Date()
  if (!set.has(today())) d.setDate(d.getDate() - 1)
  for (;;) {
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    if (!set.has(k)) break
    n++
    d.setDate(d.getDate() - 1)
  }
  return n
}
