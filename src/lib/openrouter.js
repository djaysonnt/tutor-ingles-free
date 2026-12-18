// Cliente OpenRouter que usa apenas modelos gratuitos, com lista de fallback.
const API = 'https://openrouter.ai/api/v1'

// "openrouter/free" escolhe automaticamente um modelo gratuito disponível.
// Os demais são alternativas caso ele falhe ou esteja limitado.
export const DEFAULT_MODELS = [
  'openrouter/free',
  'z-ai/glm-5.3:free',
  'nvidia/nemotron-3.5-super-vl:free',
  'nvidia/nemotron-3-ultra-550b-a55b:free',
  'nvidia/nemotron-3.5-lightning:free',
]

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

export async function chat({ apiKey, models, messages, temperature = 0.7, signal }) {
  if (!apiKey) throw new ApiError('NO_KEY', 401)
  const list = (models?.length ? models : DEFAULT_MODELS).filter(Boolean)
  let lastErr
  for (const model of list) {
    try {
      const res = await fetch(`${API}/chat/completions`, {
        method: 'POST',
        signal,
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': location.origin,
          'X-Title': 'Tutor de Ingles Free',
        },
        body: JSON.stringify({ model, messages, temperature, max_tokens: 900 }),
      })
      if (res.status === 401 || res.status === 403) {
        throw new ApiError('BAD_KEY', res.status) // não adianta tentar outro modelo
      }
      if (!res.ok) {
        let detail = ''
        try { detail = (await res.json())?.error?.message || '' } catch { /* */ }
        lastErr = new ApiError(`${model}: ${res.status} ${detail}`.trim(), res.status)
        continue // 429 (limite), 404 (modelo saiu), 5xx: tenta o próximo
      }
      const data = await res.json()
      const text = data?.choices?.[0]?.message?.content
      if (!text || !text.trim()) {
        lastErr = new ApiError(`${model}: resposta vazia`, 502)
        continue
      }
      return { text: text.trim(), model: data.model || model }
    } catch (e) {
      if (e.name === 'AbortError' || e.message === 'BAD_KEY') throw e
      lastErr = e instanceof ApiError ? e : new ApiError(`${model}: ${e.message}`, 0)
    }
  }
  throw lastErr || new ApiError('ALL_FAILED', 0)
}

// Lista os modelos gratuitos disponíveis agora (preço zero), para o usuário escolher.
export async function listFreeModels() {
  const res = await fetch(`${API}/models`)
  if (!res.ok) throw new Error(String(res.status))
  const { data } = await res.json()
  return data
    .filter((m) => m.id.endsWith(':free') || (m.pricing && +m.pricing.prompt === 0 && +m.pricing.completion === 0))
    .filter((m) => !/embed|rerank/i.test(m.id))
    .map((m) => ({ id: m.id, name: m.name, context: m.context_length }))
}

export async function checkKey(apiKey) {
  const res = await fetch(`${API}/key`, { headers: { Authorization: `Bearer ${apiKey}` } })
  if (!res.ok) throw new ApiError('BAD_KEY', res.status)
  return (await res.json()).data
}

// Extrai o primeiro objeto JSON de um texto (modelos gratuitos às vezes cercam o JSON com texto ou ```).
export function extractJson(text) {
  if (!text) return null
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i)
  const candidates = [fenced?.[1], text]
  for (const c of candidates) {
    if (!c) continue
    const start = c.indexOf('{')
    if (start < 0) continue
    let depth = 0, inStr = false, esc = false
    for (let i = start; i < c.length; i++) {
      const ch = c[i]
      if (inStr) {
        if (esc) esc = false
        else if (ch === '\\') esc = true
        else if (ch === '"') inStr = false
      } else if (ch === '"') inStr = true
      else if (ch === '{') depth++
      else if (ch === '}' && --depth === 0) {
        try { return JSON.parse(c.slice(start, i + 1)) } catch { break }
      }
    }
  }
  return null
}
