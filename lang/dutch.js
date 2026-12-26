// Oefen — the Dutch course: lessons, sentence generator and everything the app says in Dutch.
import { LESSONS } from './course-nl.js';
import { generateSentences as generate } from './sentences-nl.js';

const card = (c) => ({ ...c, t: c.nl });

export default {
  code: 'nl',
  name: 'Dutch',
  ownName: 'Nederlands',
  flag: '🇳🇱',
  brand: 'oefen',
  lessons: LESSONS.map((l) => ({ ...l, nativeTitle: l.dutchTitle, words: l.words.map(card), phrases: l.phrases.map(card) })),
  generateSentences: (difficulty, count, used) => generate(difficulty, count, used).map(card),
  levelNames: { easy: 'Makkelijk', medium: 'Gemiddeld', hard: 'Moeilijk' },
  practiceTitle: (round) => `Oefenronde ${round}`,
  numberWords: { 0: 'nul', 1: 'een', 2: 'twee', 3: 'drie', 4: 'vier', 5: 'vijf', 6: 'zes', 7: 'zeven', 8: 'acht', 9: 'negen', 10: 'tien' },

  // Answer checking
  strictTypos: false,
  joinHyphens: false,
  particles: [],
  lookalikes: [],

  // Voice and speaking
  voiceLang: /^nl([-_]|$)/i,
  voicePrefer: /nl[-_]NL/i,
  speechLang: 'nl-NL',
  recognitionLang: 'nl-NL',
  recognitionOnApple: true, // iPhone dictation knows Dutch
  voiceTip: 'For a nicer Dutch voice, download one in Settings › Accessibility › Spoken Content › Voices › Dutch.',
  speakingTip: 'Read Dutch sentences aloud and get feedback on your pronunciation. Needs an internet connection and Dictation turned on (Settings › General › Keyboard).',
  micBlocked: 'Allow the microphone for Oefen, and turn on Dictation in Settings › General › Keyboard, to practise speaking.',
  testPhrase: 'Goedemorgen! Hoe gaat het met je?',

  // Words of encouragement
  greeting: (hour) => (hour < 12 ? 'Goedemorgen' : hour < 18 ? 'Goedemiddag' : 'Goedenavond'),
  praise: ['Nice!', 'Goed zo!', 'Great job!', 'Uitstekend!', 'Perfect!', 'Heel goed!'],
  cheerPerfect: 'Perfect! Uitstekend!',
  cheerGood: 'Goed gedaan!',
  allFixed: 'Uitstekend!',
  everyMilestone: 'Indrukwekkend!',
  doneToday: 'Goed gedaan!',
  reminderTitle: 'Tijd om te oefenen!',

  // Help texts
  typingNote: 'Accents and capital letters are optional.',
  translateTip: 'Type it in Dutch. Small typos are forgiven, and accents are optional.',
  // Word cards with "de" or "het" get a note
  articles: { pattern: /^(de|het) /i, note: 'Dutch nouns take either <em>de</em> or <em>het</em>, and there’s no rule that always works.' },
};
