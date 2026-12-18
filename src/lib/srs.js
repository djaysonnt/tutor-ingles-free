// Repetição espaçada simples (caixas de Leitner).
const INTERVALS = [0, 1, 3, 7, 14, 30, 60] // dias

export function today() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function addDays(n) {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function newCard({ kind, front, back, note }) {
  return { id: `${kind}:${front.toLowerCase().trim()}`, kind, front, back, note: note || '', box: 0, due: addDays(1) }
}

export function grade(card, knew) {
  const box = knew ? Math.min(card.box + 1, INTERVALS.length - 1) : 0
  return { ...card, box, due: addDays(knew ? INTERVALS[box] : 0) }
}

export function isDue(card) {
  return card.due <= today()
}

export function mergeCards(cards, incoming) {
  const map = new Map(cards.map((c) => [c.id, c]))
  for (const c of incoming) if (c.front && c.back && !map.has(c.id)) map.set(c.id, c)
  return [...map.values()]
}
