// Oefen — the Filipino (Tagalog) course, from Matuto: lessons, sentence generator and everything
// the app says in Filipino.
import { LESSONS } from './course-tl.js';
import { generateSentences as generate, GENERATOR_WORDS } from './sentences-tl.js';

const card = (c) => ({ ...c, t: c.tl });

export default {
  code: 'tl',
  name: 'Filipino',
  ownName: 'Tagalog',
  flag: '🇵🇭',
  brand: 'matuto',
  lessons: LESSONS.map((l) => ({ ...l, nativeTitle: l.tagalogTitle, words: l.words.map(card), phrases: l.phrases.map(card) })),
  generateSentences: (difficulty, count, used) => generate(difficulty, count, used).map(card),
  generatorWords: GENERATOR_WORDS,
  levelNames: { easy: 'Madali', medium: 'Katamtaman', hard: 'Mahirap' },
  practiceTitle: (round) => `Pagsasanay ${round}`,
  numberWords: { 1: 'isa', 2: 'dalawa', 3: 'tatlo', 4: 'apat', 5: 'lima', 6: 'anim', 7: 'pito', 8: 'walo', 9: 'siyam', 10: 'sampu' },

  // Answer checking: one letter can change the meaning, so typos are forgiven less.
  strictTypos: true,
  joinHyphens: true, // mag-aral = magaral
  /** "He eats" and "She eats" are the same sentence in Filipino. */
  sameMeaning: (text) => text.replace(/\b(he|she)\b/g, 'x').replace(/\b(his|her|him)\b/g, 'y'),
  // Extra tiles that would often be right too: particles you can add freely, and words that
  // Filipino or English doesn't tell apart (he/she, kami/tayo).
  particles: ['po', 'na', 'ba', 'nga', 'lang', 'naman'],
  lookalikes: [['he', 'she'], ['his', 'her', 'him'], ['kami', 'tayo'], ['ka', 'kayo', 'ikaw'], ['mo', 'ninyo'],
    ['namin', 'natin'], ['ito', 'iyan', 'iyon'], ['may', 'mayroon', 'mayroong', 'meron'], ['an', 'a'], ['bike', 'bicycle']],

  // Voice and speaking. Android and Chrome have a real Filipino voice. iPhones don't, so there the
  // app borrows the closest one: Indonesian, or else Malay (same five vowels, same "ng", read as
  // written). A few words are respelled so they come out right.
  voiceLang: /^(fil|tl)([-_]|$)/i,
  nearVoiceLang: [/^(id|in)([-_]|$)/i, /^ms([-_]|$)/i],
  nearSpeechLang: 'id-ID',
  respell: (text) => text
    .replace(/\bmga\b/gi, 'manga').replace(/\bng\b/gi, 'nang')
    .replace(/\bCebu\b/g, 'Sebu').replace(/\bbill\b/gi, 'bil')
    .replace(/d[iy]y(?=[aeiou])/gi, 'j').replace(/\bdyip\b/gi, 'jip')
    .replace(/ts(?=[aeiou])/gi, 'c'),
  speechLang: 'fil-PH',
  recognitionLang: 'fil-PH',
  recognitionOnApple: false, // iPhone speech recognition has no Filipino: record and compare instead
  voiceTip: 'This device has no Filipino voice, so Oefen uses an Indonesian one, which sounds close. Where the two disagree, trust the syllables on the word cards: the CAPITALS are the strong part.',
  speakingTip: 'Read Filipino sentences aloud and get feedback on your pronunciation. Needs an internet connection.',
  micBlocked: 'Allow the microphone for Oefen to practise speaking.',
  testPhrase: 'Magandang umaga! Kumusta ka?',

  // Words of encouragement
  greeting: (hour) => (hour < 11 ? 'Magandang umaga' : hour < 13 ? 'Magandang tanghali' : hour < 18 ? 'Magandang hapon' : 'Magandang gabi'),
  praise: ['Nice!', 'Tama!', 'Great job!', 'Magaling!', 'Perfect!', 'Ang husay!'],
  cheerPerfect: 'Perfect! Napakahusay!',
  cheerGood: 'Magaling!',
  allFixed: 'Napakahusay!',
  everyMilestone: 'Kahanga-hanga!',
  doneToday: 'Magaling!',
  reminderTitle: 'Oras na para magsanay!',

  // Help texts
  typingNote: 'Capitals, hyphens and punctuation are optional.',
  translateTip: 'Type it in Filipino. Small typos are forgiven, but the little words (ang, ng, sa) have to be right.',
  syllables: true, // word cards show the stressed syllable (`say`) and the literal meaning (`lit`)
};
