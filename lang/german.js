// Oefen — the German course: lessons, sentence generator and everything the app says in German.
import { LESSONS } from './course-de.js';
import { generateSentences, GENERATOR_WORDS } from './sentences-de.js';

export default {
  code: 'de',
  name: 'German',
  ownName: 'Deutsch',
  flag: '🇩🇪',
  brand: 'üben', // "to practise", like "oefen"
  lessons: LESSONS,
  generateSentences,
  generatorWords: GENERATOR_WORDS,
  levelNames: { easy: 'Leicht', medium: 'Mittel', hard: 'Schwer' },
  practiceTitle: (round) => `Übungsrunde ${round}`,
  numberWords: { 0: 'null', 1: 'eins', 2: 'zwei', 3: 'drei', 4: 'vier', 5: 'fünf', 6: 'sechs', 7: 'sieben', 8: 'acht', 9: 'neun', 10: 'zehn' },

  // Answer checking: capitals and umlauts are optional, and ß may be typed as ss.
  strictTypos: false,
  joinHyphens: false,
  fold: (text) => text.replace(/ß/g, 'ss'),
  particles: [],
  lookalikes: [],

  // Voice and speaking
  voiceLang: /^de([-_]|$)/i,
  voicePrefer: /de[-_]DE/i,
  speechLang: 'de-DE',
  recognitionLang: 'de-DE',
  recognitionOnApple: true, // iPhone dictation knows German
  voiceTip: 'For a nicer German voice, download one in Settings › Accessibility › Spoken Content › Voices › German.',
  speakingTip: 'Read German sentences aloud and get feedback on your pronunciation. Needs an internet connection and Dictation turned on (Settings › General › Keyboard).',
  micBlocked: 'Allow the microphone for Oefen, and turn on Dictation in Settings › General › Keyboard, to practise speaking.',
  testPhrase: 'Guten Morgen! Wie geht es dir?',

  // Words of encouragement
  greeting: (hour) => (hour < 11 ? 'Guten Morgen' : hour < 18 ? 'Guten Tag' : 'Guten Abend'),
  praise: ['Nice!', 'Gut gemacht!', 'Great job!', 'Super!', 'Perfekt!', 'Sehr gut!'],
  cheerPerfect: 'Perfekt! Ausgezeichnet!',
  cheerGood: 'Gut gemacht!',
  allFixed: 'Ausgezeichnet!',
  everyMilestone: 'Beeindruckend!',
  doneToday: 'Gut gemacht!',
  reminderTitle: 'Zeit zum Üben!',

  // Help texts
  typingNote: 'Capitals and accents are optional, and ß can be typed as ss.',
  translateTip: 'Type it in German. Small typos are forgiven, and capitals and umlauts are optional.',
  // Word cards with "der", "die" or "das" get a note
  articles: { pattern: /^(der|die|das) /i, note: 'Every German noun is <em>der</em>, <em>die</em> or <em>das</em>. The plural always takes <em>die</em>.' },
};
