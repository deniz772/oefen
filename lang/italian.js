// Oefen — the Italian course: lessons, sentence generator and everything the app says in Italian.
import { LESSONS } from './course-it.js';
import { generateSentences, GENERATOR_WORDS } from './sentences-it.js';

export default {
  code: 'it',
  name: 'Italian',
  ownName: 'Italiano',
  flag: '🇮🇹',
  brand: 'esercitati', // "practise!", like "oefen"
  lessons: LESSONS,
  generateSentences,
  generatorWords: GENERATOR_WORDS,
  levelNames: { easy: 'Facile', medium: 'Medio', hard: 'Difficile' },
  practiceTitle: (round) => `Allenamento ${round}`,
  numberWords: { 0: 'zero', 1: 'uno', 2: 'due', 3: 'tre', 4: 'quattro', 5: 'cinque', 6: 'sei', 7: 'sette', 8: 'otto', 9: 'nove', 10: 'dieci' },

  // Answer checking: accents and capitals are optional; io, tu and noi may be left out.
  strictTypos: false,
  joinHyphens: false,
  particles: [],
  lookalikes: [],

  // Voice and speaking
  voiceLang: /^it([-_]|$)/i,
  voicePrefer: /it[-_]IT/i,
  speechLang: 'it-IT',
  recognitionLang: 'it-IT',
  recognitionOnApple: true,
  voiceTip: 'For a nicer Italian voice, download one in Settings › Accessibility › Spoken Content › Voices › Italian.',
  speakingTip: 'Read Italian sentences aloud and get feedback on your pronunciation. Needs an internet connection and Dictation turned on (Settings › General › Keyboard).',
  micBlocked: 'Allow the microphone for Oefen, and turn on Dictation in Settings › General › Keyboard, to practise speaking.',
  testPhrase: 'Buongiorno! Come stai?',

  // Words of encouragement
  greeting: (hour) => (hour < 17 ? 'Buongiorno' : 'Buonasera'),
  praise: ['Nice!', 'Molto bene!', 'Great job!', 'Bravo!', 'Perfetto!', 'Ottimo!'],
  cheerPerfect: 'Perfetto! Eccellente!',
  cheerGood: 'Ben fatto!',
  allFixed: 'Eccellente!',
  everyMilestone: 'Fantastico!',
  doneToday: 'Ben fatto!',
  reminderTitle: 'È ora di esercitarsi!',

  // Help texts
  typingNote: 'Accents and capitals are optional.',
  translateTip: 'Type it in Italian. Small typos are forgiven, accents are optional, and you can leave out io, tu and noi.',
  articles: { pattern: /^(il|lo|la|i|gli|le|l’|l') ?/i, note: 'Every Italian noun is masculine (<em>il</em>, <em>lo</em>) or feminine (<em>la</em>). Most words ending in -o are masculine, most ending in -a feminine.' },
};
