// Plano por nível CEFR. Cada meta "can-do" vira um cenário de conversa (roleplay).
export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']

export const CURRICULUM = {
  A1: [
    { id: 'a1-intro', pt: 'Se apresentar e dizer de onde é', en: 'Introduce yourself and say where you are from', scene: 'You meet a friendly new classmate on the first day of an English course.' },
    { id: 'a1-family', pt: 'Falar da família e de quem mora com você', en: 'Talk about your family and who you live with', scene: 'A new friend asks about your family while looking at photos on your phone.' },
    { id: 'a1-cafe', pt: 'Pedir algo para comer e beber num café', en: 'Order food and drinks at a café', scene: 'You are at a café counter. The tutor is the barista.' },
    { id: 'a1-routine', pt: 'Descrever sua rotina diária', en: 'Describe your daily routine', scene: 'A coworker asks what a normal day looks like for you.' },
    { id: 'a1-directions', pt: 'Perguntar e entender direções simples', en: 'Ask for and understand simple directions', scene: 'You are lost in a small town and ask a local for help.' },
  ],
  A2: [
    { id: 'a2-weekend', pt: 'Contar o que fez no fim de semana', en: 'Say what you did last weekend', scene: 'Monday morning chat with a colleague by the coffee machine.' },
    { id: 'a2-shopping', pt: 'Comprar roupas e perguntar preço e tamanho', en: 'Buy clothes and ask about price and size', scene: 'You are in a clothing store. The tutor is the shop assistant.' },
    { id: 'a2-hotel', pt: 'Fazer check-in num hotel e resolver um problema simples', en: 'Check in at a hotel and solve a simple problem', scene: 'You arrive at a hotel, but your room is not ready. The tutor is the receptionist.' },
    { id: 'a2-plans', pt: 'Combinar um programa com um amigo', en: 'Make plans with a friend', scene: 'You text a friend to plan something for Saturday.' },
    { id: 'a2-doctor', pt: 'Explicar sintomas numa consulta', en: 'Explain symptoms at the doctor', scene: 'You visit a doctor because you feel sick. The tutor is the doctor.' },
  ],
  B1: [
    { id: 'b1-job', pt: 'Falar do seu trabalho ou estudos com detalhes', en: 'Talk about your job or studies in detail', scene: 'A recruiter at a networking event asks about your work.' },
    { id: 'b1-opinion', pt: 'Dar e justificar opiniões sobre temas do dia a dia', en: 'Give and justify opinions on everyday topics', scene: 'A friend asks your opinion about working from home versus the office.' },
    { id: 'b1-travel', pt: 'Contar uma experiência de viagem', en: 'Tell a travel story', scene: 'A friend asks about the best or worst trip you ever took.' },
    { id: 'b1-complaint', pt: 'Fazer uma reclamação educada', en: 'Make a polite complaint', scene: 'Your online order arrived damaged. The tutor is customer support on the phone.' },
    { id: 'b1-movie', pt: 'Resumir um filme, série ou livro', en: 'Summarize a movie, series or book', scene: 'A friend wants a recommendation for something to watch this weekend.' },
  ],
  B2: [
    { id: 'b2-meeting', pt: 'Participar de uma reunião e defender uma proposta', en: 'Take part in a meeting and defend a proposal', scene: 'A work meeting where you propose a new process. The tutor is a skeptical manager.' },
    { id: 'b2-interview', pt: 'Fazer uma entrevista de emprego', en: 'Handle a job interview', scene: 'A job interview for a role you want. The tutor is the interviewer.' },
    { id: 'b2-debate', pt: 'Debater prós e contras de um tema atual', en: 'Debate pros and cons of a current issue', scene: 'A friendly debate about artificial intelligence in education.' },
    { id: 'b2-negotiate', pt: 'Negociar preço e condições', en: 'Negotiate price and terms', scene: 'You are renting an apartment and negotiate with the landlord.' },
    { id: 'b2-hypothetical', pt: 'Falar de hipóteses e arrependimentos', en: 'Discuss hypotheticals and regrets', scene: 'A deep conversation: what would you do differently if you could go back ten years?' },
  ],
  C1: [
    { id: 'c1-present', pt: 'Apresentar um tema complexo de forma clara', en: 'Present a complex topic clearly', scene: 'You explain a topic from your field to a non-expert audience. The tutor asks questions.' },
    { id: 'c1-nuance', pt: 'Expressar nuances, ironia e graus de certeza', en: 'Express nuance, irony and degrees of certainty', scene: 'A casual but sharp conversation about current trends and media.' },
    { id: 'c1-conflict', pt: 'Conduzir uma conversa difícil com diplomacia', en: 'Handle a difficult conversation diplomatically', scene: 'You must give critical feedback to a team member. The tutor is the colleague.' },
    { id: 'c1-idioms', pt: 'Usar expressões idiomáticas e phrasal verbs com naturalidade', en: 'Use idioms and phrasal verbs naturally', scene: 'Chatting with a native-speaker friend at a pub.' },
  ],
  C2: [
    { id: 'c2-abstract', pt: 'Discutir ideias abstratas com precisão', en: 'Discuss abstract ideas with precision', scene: 'A philosophical discussion about what makes work meaningful.' },
    { id: 'c2-persuade', pt: 'Persuadir uma plateia exigente', en: 'Persuade a demanding audience', scene: 'You pitch an idea to investors who push back hard.' },
    { id: 'c2-register', pt: 'Ajustar o registro (formal, informal, técnico)', en: 'Shift register (formal, casual, technical)', scene: 'The tutor keeps changing who they are (CEO, child, engineer) and you adapt.' },
  ],
}

export const FREE_TALK = { id: 'free', pt: 'Conversa livre', en: 'Free conversation', scene: 'A relaxed conversation about anything the student wants.' }

export function nextLevel(level) {
  const i = LEVELS.indexOf(level)
  return LEVELS[Math.min(i + 1, LEVELS.length - 1)]
}

// Perguntas do nivelamento, da mais fácil para a mais difícil.
export const PLACEMENT_QUESTIONS = [
  { level: 'A1', q: 'Hi! What is your name, and where are you from?' },
  { level: 'A1', q: 'What do you usually do on a normal day?' },
  { level: 'A2', q: 'What did you do last weekend?' },
  { level: 'B1', q: 'Tell me about a place you have visited. What did you like or dislike about it?' },
  { level: 'B1', q: 'What are your plans for the next year, and why are they important to you?' },
  { level: 'B2', q: 'Do you think people should work from home or from the office? Give reasons for your opinion.' },
  { level: 'C1', q: 'If you could change one thing about the education system in your country, what would it be, and what consequences might that change have?' },
]
