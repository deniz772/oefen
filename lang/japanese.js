// Oefen — the Japanese course: lessons, sentence generator and everything the app says in Japanese.
// Written in hiragana and katakana with spaces between words; romaji is shown underneath and may be typed.
import { LESSONS } from './course-ja.js';
import { generateSentences as generate, GENERATOR_WORDS } from './sentences-ja.js';
import { latinSpelling } from './latin-spelling.js';

const latin = latinSpelling();
const lessons = latin.prepareLessons(LESSONS);

/** Generated cards teach the romanizer their spelling too. */
const generateSentences = (difficulty, count, used) => generate(difficulty, count, used).map((c) => {
  c.also.forEach((a, i) => latin.register(a, c.alsoRom[i]));
  return latin.prepare(c);
});

export default {
  code: 'ja',
  name: 'Japanese',
  ownName: '日本語',
  flag: '🇯🇵',
  brand: 'renshu', // 練習, "practice", like "oefen" (the logo font has no ū)
  lessons,
  generateSentences,
  generatorWords: GENERATOR_WORDS,
  levelNames: { easy: 'かんたん', medium: 'ふつう', hard: 'むずかしい' },
  practiceTitle: (round) => `れんしゅう ${round}`,
  numberWords: { 0: 'ゼロ', 1: 'いち', 2: 'に', 3: 'さん', 4: 'よん', 5: 'ご', 6: 'ろく', 7: 'なな', 8: 'はち', 9: 'きゅう', 10: 'じゅう' },
  romanize: latin.romanize,

  // Answer checking: spaces are optional, and romaji (with or without ō, ū) counts too.
  strictTypos: true,
  joinHyphens: false,
  joinSpaces: true,
  particles: ['は', 'を', 'が', 'に', 'へ', 'で', 'と', 'の', 'か', 'も'],
  lookalikes: [],

  // Voice and speaking. Speech recognition writes kanji, so speaking is record-and-compare.
  voiceLang: /^ja([-_]|$)/i,
  voicePrefer: /ja[-_]JP/i,
  speechLang: 'ja-JP',
  recognitionLang: 'ja-JP',
  recognitionOnApple: false,
  compareOnly: true,
  voiceTip: 'For a nicer Japanese voice, download one in Settings › Accessibility › Spoken Content › Voices › Japanese.',
  speakingTip: 'Record yourself saying Japanese sentences and compare with the voice.',
  micBlocked: 'Allow the microphone for Oefen to practise speaking.',
  testPhrase: 'こんにちは！ おげんき です か？',

  // Words of encouragement
  greeting: (hour) => (hour < 11 ? 'おはよう' : hour < 18 ? 'こんにちは' : 'こんばんは'),
  praise: ['Nice!', 'すごい!', 'Great job!', 'いいね!', 'Perfect!', 'じょうず!'],
  cheerPerfect: 'かんぺき！ すごい！',
  cheerGood: 'よく できました！',
  allFixed: 'すばらしい！',
  everyMilestone: 'すごい！',
  doneToday: 'よく できました！',
  reminderTitle: 'れんしゅう の じかん です！',

  // Help texts
  typingNote: 'Type in kana or romaji. Spaces are optional.',
  translateTip: 'Type it in Japanese, in kana or romaji (like “watashi wa Samu desu”).',
};
