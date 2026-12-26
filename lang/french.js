// Oefen — the French course: lessons, sentence generator and everything the app says in French.
import { LESSONS } from './course-fr.js';
import { generateSentences, GENERATOR_WORDS } from './sentences-fr.js';

export default {
  code: 'fr',
  name: 'French',
  ownName: 'Français',
  flag: '🇫🇷',
  brand: 'pratique', // "practise!", like "oefen"
  lessons: LESSONS,
  generateSentences,
  generatorWords: GENERATOR_WORDS,
  levelNames: { easy: 'Facile', medium: 'Moyen', hard: 'Difficile' },
  practiceTitle: (round) => `Série d’entraînement ${round}`,
  numberWords: { 0: 'zéro', 1: 'un', 2: 'deux', 3: 'trois', 4: 'quatre', 5: 'cinq', 6: 'six', 7: 'sept', 8: 'huit', 9: 'neuf', 10: 'dix' },

  // Answer checking: accents, capitals and œ (typed as oe) are optional.
  strictTypos: false,
  joinHyphens: false,
  fold: (text) => text.replace(/œ/g, 'oe').replace(/Œ/g, 'Oe'),
  particles: [],
  lookalikes: [],

  // Voice and speaking
  voiceLang: /^fr([-_]|$)/i,
  voicePrefer: /fr[-_]FR/i,
  speechLang: 'fr-FR',
  recognitionLang: 'fr-FR',
  recognitionOnApple: true,
  voiceTip: 'For a nicer French voice, download one in Settings › Accessibility › Spoken Content › Voices › French.',
  speakingTip: 'Read French sentences aloud and get feedback on your pronunciation. Needs an internet connection and Dictation turned on (Settings › General › Keyboard).',
  micBlocked: 'Allow the microphone for Oefen, and turn on Dictation in Settings › General › Keyboard, to practise speaking.',
  testPhrase: 'Bonjour ! Comment ça va ?',

  // Words of encouragement
  greeting: (hour) => (hour < 18 ? 'Bonjour' : 'Bonsoir'),
  praise: ['Nice!', 'Très bien !', 'Great job!', 'Bravo !', 'Parfait !', 'Super !'],
  cheerPerfect: 'Parfait ! Excellent !',
  cheerGood: 'Bien joué !',
  allFixed: 'Excellent !',
  everyMilestone: 'Impressionnant !',
  doneToday: 'Bien joué !',
  reminderTitle: 'C’est l’heure de pratiquer !',

  // Help texts
  typingNote: 'Accents and capitals are optional.',
  translateTip: 'Type it in French. Small typos are forgiven, and accents are optional.',
  articles: { pattern: /^(le|la|les|l’|l') ?/i, note: 'Every French noun is masculine (<em>le</em>) or feminine (<em>la</em>). Before a vowel both become <em>l’</em>, and the plural is always <em>les</em>.' },
};
