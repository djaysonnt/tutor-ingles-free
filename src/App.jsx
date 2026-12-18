import { useEffect, useState, useCallback } from 'react'
import * as store from './lib/storage'
import { STRINGS } from './lib/i18n'
import { DEFAULT_MODELS } from './lib/openrouter'
import Onboarding from './components/Onboarding'
import Placement from './components/Placement'
import Plan from './components/Plan'
import Chat from './components/Chat'
import Review from './components/Review'
import Settings from './components/Settings'

const INITIAL = {
  uiLang: null,
  apiKey: '',
  models: DEFAULT_MODELS,
  voiceURI: '',
  rate: 0.95,
  recogLang: 'en-US',
  sttEngine: 'auto',
  autoSpeak: true,
  subtitles: true,
  level: null,
  placement: null,
  completed: {},
  stats: { sessions: 0, seconds: 0, days: [] },
  cards: [],
  mistakes: [],
}

export default function App() {
  const [state, setState] = useState(null)
  const [tab, setTab] = useState('plan')
  const [goal, setGoal] = useState(null)
  const [retest, setRetest] = useState(false)

  useEffect(() => {
    store.get('state', null).then((saved) => {
      const nav = (navigator.language || '').toLowerCase().startsWith('pt') ? 'pt' : 'en'
      setState({ ...INITIAL, uiLang: null, ...(saved || {}), _navLang: nav })
    })
  }, [])

  const update = useCallback((patch) => {
    setState((s) => {
      const next = { ...s, ...(typeof patch === 'function' ? patch(s) : patch) }
      const { _navLang, ...persist } = next
      store.set('state', persist)
      return next
    })
  }, [])

  useEffect(() => {
    if (state?.uiLang) document.documentElement.lang = state.uiLang === 'pt' ? 'pt-BR' : 'en'
  }, [state?.uiLang])

  if (!state) return <div className="boot" />

  const t = STRINGS[state.uiLang || state._navLang]

  if (!state.uiLang || !state.apiKey) {
    return <Onboarding state={state} update={update} t={t} />
  }

  if (!state.level || retest) {
    return (
      <Shell t={t} tab={null} setTab={() => {}} level={state.level}>
        <Placement
          state={state}
          t={t}
          onCancel={state.level ? () => setRetest(false) : null}
          onDone={(result) => {
            update((s) => ({
              level: result.level,
              placement: { ...result, date: new Date().toISOString() },
              completed: s.level === result.level ? s.completed : {},
            }))
            setRetest(false)
            setTab('plan')
          }}
        />
      </Shell>
    )
  }

  const openGoal = (g) => { setGoal(g); setTab('chat') }

  return (
    <Shell t={t} tab={tab} setTab={setTab} level={state.level}>
      {tab === 'plan' && <Plan state={state} t={t} onPractice={openGoal} onRetest={() => setRetest(true)} />}
      {tab === 'chat' && (
        <Chat key={goal?.id || 'free'} state={state} update={update} t={t} goal={goal} onBack={() => { setGoal(null); setTab('plan') }} />
      )}
      {tab === 'review' && <Review state={state} update={update} t={t} />}
      {tab === 'settings' && <Settings state={state} update={update} t={t} />}
    </Shell>
  )
}

function Shell({ t, tab, setTab, level, children }) {
  const tabs = [['plan', t.navPlan], ['chat', t.navChat], ['review', t.navReview], ['settings', t.navSettings]]
  return (
    <div className="shell">
      <header className="top">
        <div className="brand">
          <span className="logo" aria-hidden="true">Aa</span>
          <span>{t.appName}</span>
          {level && <span className="badge">{level}</span>}
        </div>
        {tab && (
          <nav className="tabs">
            {tabs.map(([id, label]) => (
              <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{label}</button>
            ))}
          </nav>
        )}
      </header>
      <main>{children}</main>
    </div>
  )
}
