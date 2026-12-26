// Oefen — the Spanish course: lessons, sentence generator and everything the app says in Spanish.
import { LESSONS } from './course-es.js';
import { generateSentences, GENERATOR_WORDS } from './sentences-es.js';

export default {
  code: 'es',
  name: 'Spanish',
  ownName: 'Español',
  flag: '🇪🇸',
  brand: 'practica', // "practise!", like "oefen"
  lessons: LESSONS,
  generateSentences,
  generatorWords: GENERATOR_WORDS,
  levelNames: { easy: 'Fácil', medium: 'Intermedio', hard: 'Difícil' },
  practiceTitle: (round) => `Ronda de práctica ${round}`,
  numberWords: { 0: 'cero', 1: 'uno', 2: 'dos', 3: 'tres', 4: 'cuatro', 5: 'cinco', 6: 'seis', 7: 'siete', 8: 'ocho', 9: 'nueve', 10: 'diez' },

  // Answer checking: accents, ñ and the upside-down ¿ ¡ are optional.
  strictTypos: false,
  joinHyphens: false,
  particles: [],
  lookalikes: [],

  // Voice and speaking
  voiceLang: /^es([-_]|$)/i,
  voicePrefer: /es[-_]ES/i,
  speechLang: 'es-ES',
  recognitionLang: 'es-ES',
  recognitionOnApple: true, // iPhone dictation knows Spanish
  voiceTip: 'For a nicer Spanish voice, download one in Settings › Accessibility › Spoken Content › Voices › Spanish.',
  speakingTip: 'Read Spanish sentences aloud and get feedback on your pronunciation. Needs an internet connection and Dictation turned on (Settings › General › Keyboard).',
  micBlocked: 'Allow the microphone for Oefen, and turn on Dictation in Settings › General › Keyboard, to practise speaking.',
  testPhrase: '¡Buenos días! ¿Cómo estás?',

  // Words of encouragement
  greeting: (hour) => (hour < 12 ? '¡Buenos días' : hour < 20 ? '¡Buenas tardes' : '¡Buenas noches'), // the app adds the closing !
  praise: ['Nice!', '¡Muy bien!', 'Great job!', '¡Excelente!', 'Perfect!', '¡Genial!'],
  cheerPerfect: '¡Perfecto! ¡Excelente!',
  cheerGood: '¡Bien hecho!',
  allFixed: '¡Excelente!',
  everyMilestone: '¡Impresionante!',
  doneToday: '¡Bien hecho!',
  reminderTitle: '¡Hora de practicar!',

  // Help texts
  typingNote: 'Accents, ñ, capitals and ¿ ¡ are optional.',
  translateTip: 'Type it in Spanish. Small typos are forgiven, and accents are optional.',
  // Word cards with "el", "la", "los" or "las" get a note
  articles: { pattern: /^(el|la|los|las) /i, note: 'Every Spanish noun is masculine (<em>el</em>) or feminine (<em>la</em>). Most words ending in -o take <em>el</em>, most ending in -a take <em>la</em>.' },
};
