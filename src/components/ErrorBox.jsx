export default function ErrorBox({ error, t, onRetry }) {
  const msg = error?.message === 'NO_KEY' ? t.errNoKey
    : error?.message === 'BAD_KEY' ? t.errBadKey
    : t.errAll
  return (
    <div className="errbox" role="alert">
      <p>{msg}</p>
      {error?.message && !['NO_KEY', 'BAD_KEY'].includes(error.message) && <p className="tiny muted">{error.message}</p>}
      {onRetry && <button className="primary small" onClick={onRetry}>{t.retry}</button>}
    </div>
  )
}
