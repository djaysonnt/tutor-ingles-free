# Tutor de Inglês Free

Tutor de conversação em inglês que roda 100% no navegador, usando modelos gratuitos do OpenRouter.

## O que faz
- **Nivelamento CEFR (A1 a C2)**: 7 perguntas de dificuldade crescente, respondidas por voz ou texto; o modelo avalia e dá pontos fortes e fracos. Também dá para escolher o nível manualmente.
- **Plano por nível**: metas "can-do" (ex.: pedir comida num café). Cada meta é um roleplay. Ao concluir todas, o app sugere refazer o nivelamento para subir.
- **Conversa por voz com legendas**: microfone com legenda ao vivo do que você fala; o tutor responde em voz alta com legenda palavra a palavra. Desligando as legendas, as falas do tutor ficam borradas (treino de escuta) e revelam com um clique.
- **Correção gentil**: o tutor segue a conversa e mostra as correções abaixo da sua fala, com explicação em português ou inglês.
- **Revisão espaçada**: palavras novas e correções viram cartões (caixas de Leitner).
- **Interface em português ou inglês**, escolhida no início e alterável em Ajustes.
- **Tudo salvo no navegador** (IndexedDB): nível, plano, progresso, cartões e a chave.

## Custo zero
- Cada pessoa usa a própria chave gratuita do OpenRouter (https://openrouter.ai/keys). A chave fica só no navegador dela.
- Modelos: `openrouter/free` (roteador automático de modelos grátis) e uma lista de fallback `:free`. Se um modelo der limite (429) ou sair do ar, o próximo é tentado. A lista é editável em Ajustes, com botão para buscar os modelos grátis disponíveis no momento.
- Voz: Web Speech API do navegador (reconhecimento e síntese). Funciona melhor no **Chrome** ou **Edge**. Em outros navegadores dá para digitar.

## Rodar
```bash
npm install
npm run dev          # desenvolvimento em http://localhost:5173
npm run build        # site estático em dist/ (Vercel, Netlify, GitHub Pages)
npm run build:single # um único HTML em dist-single/index.html
```

## Estrutura
- `src/lib/openrouter.js`: cliente com fallback entre modelos gratuitos e extração robusta de JSON.
- `src/lib/prompts.js`: prompts do tutor, do nivelamento e da avaliação da conversa.
- `src/lib/curriculum.js`: metas por nível CEFR e perguntas do nivelamento.
- `src/lib/speech.js`, `src/lib/useMic.js`: voz (STT/TTS) e legendas.
- `src/lib/srs.js`: repetição espaçada.
- `src/lib/storage.js`: IndexedDB.
- `src/components/`: telas (Onboarding, Placement, Plan, Chat, Review, Settings).

## Limites conhecidos
- Os modelos gratuitos têm limite diário de requisições por conta no OpenRouter; o app usa poucas chamadas (uma por fala, uma no fim da conversa).
- A qualidade das correções varia conforme o modelo gratuito disponível.
- O reconhecimento de voz do Chrome envia o áudio aos servidores do Google.
