// Oefen — the Portuguese course (Brazilian): lessons, sentence generator and everything the app says in Portuguese.
import { LESSONS } from './course-pt.js';
import { generateSentences, GENERATOR_WORDS } from './sentences-pt.js';

export default {
  code: 'pt',
  name: 'Portuguese',
  ownName: 'Português',
  flag: '🇧🇷',
  brand: 'treine', // "practise!", like "oefen"
  lessons: LESSONS,
  generateSentences,
  generatorWords: GENERATOR_WORDS,
  levelNames: { easy: 'Fácil', medium: 'Médio', hard: 'Difícil' },
  practiceTitle: (round) => `Rodada de treino ${round}`,
  numberWords: { 0: 'zero', 1: 'um', 2: 'dois', 3: 'três', 4: 'quatro', 5: 'cinco', 6: 'seis', 7: 'sete', 8: 'oito', 9: 'nove', 10: 'dez' },

  // Answer checking: accents, ç and capitals are optional; eu and nós may be left out.
  strictTypos: false,
  joinHyphens: false,
  particles: [],
  lookalikes: [],

  // Voice and speaking (Brazilian Portuguese)
  voiceLang: /^pt([-_]|$)/i,
  voicePrefer: /pt[-_]BR/i,
  speechLang: 'pt-BR',
  recognitionLang: 'pt-BR',
  recognitionOnApple: true,
  voiceTip: 'For a nicer Portuguese voice, download a Brazilian one in Settings › Accessibility › Spoken Content › Voices › Portuguese.',
  speakingTip: 'Read Portuguese sentences aloud and get feedback on your pronunciation. Needs an internet connection and Dictation turned on (Settings › General › Keyboard).',
  micBlocked: 'Allow the microphone for Oefen, and turn on Dictation in Settings › General › Keyboard, to practise speaking.',
  testPhrase: 'Bom dia! Tudo bem?',

  // Words of encouragement
  greeting: (hour) => (hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite'),
  praise: ['Nice!', 'Muito bem!', 'Great job!', 'Ótimo!', 'Perfeito!', 'Mandou bem!'],
  cheerPerfect: 'Perfeito! Excelente!',
  cheerGood: 'Muito bem!',
  allFixed: 'Excelente!',
  everyMilestone: 'Incrível!',
  doneToday: 'Muito bem!',
  reminderTitle: 'Hora de treinar!',

  // Help texts
  typingNote: 'Accents, ç and capitals are optional.',
  translateTip: 'Type it in Portuguese. Small typos are forgiven, and accents are optional.',
  articles: { pattern: /^(o|a|os|as) /i, note: 'Every Portuguese noun is masculine (<em>o</em>) or feminine (<em>a</em>). Most words ending in -o take <em>o</em>, most ending in -a take <em>a</em>.' },
};
