// Oefen — the Korean course (South Korea): lessons, sentence generator and everything the app says in Korean.
// Romanized Korean is shown underneath the Hangul and may be typed as an answer.
import { LESSONS } from './course-ko.js';
import { generateSentences as generate, GENERATOR_WORDS } from './sentences-ko.js';
import { latinSpelling } from './latin-spelling.js';

const latin = latinSpelling();
const lessons = latin.prepareLessons(LESSONS);

const generateSentences = (difficulty, count, used) => generate(difficulty, count, used).map((c) => {
  c.also.forEach((a, i) => latin.register(a, c.alsoRom[i]));
  return latin.prepare(c);
});

export default {
  code: 'ko',
  name: 'Korean',
  ownName: '한국어',
  flag: '🇰🇷',
  brand: 'yeonseup', // 연습, "practice", like "oefen"
  lessons,
  generateSentences,
  generatorWords: GENERATOR_WORDS,
  levelNames: { easy: '쉬움', medium: '보통', hard: '어려움' },
  practiceTitle: (round) => `연습 ${round}`,
  numberWords: { 0: '영', 1: '일', 2: '이', 3: '삼', 4: '사', 5: '오', 6: '육', 7: '칠', 8: '팔', 9: '구', 10: '십' },
  romanize: latin.romanize,

  // Answer checking: spaces are optional, and romanized Korean counts too.
  strictTypos: true,
  joinHyphens: false,
  joinSpaces: true,
  particles: [],
  lookalikes: [],

  // Voice and speaking
  voiceLang: /^ko([-_]|$)/i,
  voicePrefer: /ko[-_]KR/i,
  speechLang: 'ko-KR',
  recognitionLang: 'ko-KR',
  recognitionOnApple: true,
  voiceTip: 'For a nicer Korean voice, download one in Settings › Accessibility › Spoken Content › Voices › Korean.',
  speakingTip: 'Read Korean sentences aloud and get feedback on your pronunciation. Needs an internet connection and Dictation turned on (Settings › General › Keyboard).',
  micBlocked: 'Allow the microphone for Oefen, and turn on Dictation in Settings › General › Keyboard, to practise speaking.',
  testPhrase: '안녕하세요! 잘 지내요?',

  // Words of encouragement
  greeting: () => '안녕하세요',
  praise: ['Nice!', '잘했어요!', 'Great job!', '좋아요!', 'Perfect!', '최고예요!'],
  cheerPerfect: '완벽해요! 최고예요!',
  cheerGood: '잘했어요!',
  allFixed: '훌륭해요!',
  everyMilestone: '대단해요!',
  doneToday: '잘했어요!',
  reminderTitle: '연습할 시간이에요!',

  // Help texts
  typingNote: 'Type in Hangul or romanized Korean. Spaces are optional.',
  translateTip: 'Type it in Korean, in Hangul or romanized (like “jeoneun Saemieyo”).',
};
