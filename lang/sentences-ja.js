// Oefen — Japanese sentences for endless practice: polite ます-forms in kana with spaces between words.
// Every card has `rom` (romaji). `also` holds the same sentence without わたし は, or with the time first.
import { joinPieces } from './latin-spelling.js';

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const subjects = [
  { t: 'わたし', r: 'watashi', en: 'I', third: false, drop: true },
  { t: 'サム', r: 'Samu', en: 'Sam', third: true }, { t: 'エマ', r: 'Ema', en: 'Emma', third: true },
  { t: 'ともだち', r: 'tomodachi', en: 'my friend', third: true }, { t: 'あに', r: 'ani', en: 'my brother', third: true },
  { t: 'わたしたち', r: 'watashitachi', en: 'we', third: false },
];
// stem, plain present, plain past (and romaji of each); English base, 3rd person, past
const verb = (stem, sr, dict, dr, ta, tr, base, third, pastEn, kinds) => ({ stem, sr, dict, dr, ta, tr, base, third, pastEn, kinds });
const verbs = [
  verb('のみ', 'nomi', 'のむ', 'nomu', 'のんだ', 'nonda', 'drink', 'drinks', 'drank', ['drink']),
  verb('たべ', 'tabe', 'たべる', 'taberu', 'たべた', 'tabeta', 'eat', 'eats', 'ate', ['food']),
  verb('かい', 'kai', 'かう', 'kau', 'かった', 'katta', 'buy', 'buys', 'bought', ['item', 'drink', 'food']),
  verb('よみ', 'yomi', 'よむ', 'yomu', 'よんだ', 'yonda', 'read', 'reads', 'read', ['readable']),
  verb('み', 'mi', 'みる', 'miru', 'みた', 'mita', 'watch', 'watches', 'watched', ['show']),
  verb('つくり', 'tsukuri', 'つくる', 'tsukuru', 'つくった', 'tsukutta', 'make', 'makes', 'made', ['makeable']),
  verb('さがし', 'sagashi', 'さがす', 'sagasu', 'さがした', 'sagashita', 'look for', 'looks for', 'looked for', ['findable']),
];
const thing = (t, r, en, kinds, like) => ({ t, r, en, kinds, like });
const things = [
  thing('コーヒー', 'kōhī', 'coffee', ['drink'], 'coffee'), thing('おちゃ', 'ocha', 'tea', ['drink'], 'tea'),
  thing('みず', 'mizu', 'water', ['drink']), thing('ぎゅうにゅう', 'gyūnyū', 'milk', ['drink'], 'milk'),
  thing('ジュース', 'jūsu', 'juice', ['drink'], 'juice'), thing('ビール', 'bīru', 'beer', ['drink'], 'beer'),
  thing('りんご', 'ringo', 'an apple', ['food'], 'apples'), thing('パン', 'pan', 'bread', ['food'], 'bread'),
  thing('すし', 'sushi', 'sushi', ['food', 'makeable'], 'sushi'), thing('ラーメン', 'rāmen', 'ramen', ['food'], 'ramen'),
  thing('カレー', 'karē', 'curry', ['food', 'makeable'], 'curry'), thing('ケーキ', 'kēki', 'a cake', ['food', 'makeable'], 'cake'),
  thing('おにぎり', 'onigiri', 'a rice ball', ['food', 'makeable'], 'rice balls'),
  thing('ほん', 'hon', 'a book', ['readable', 'item'], 'books'), thing('しんぶん', 'shinbun', 'the newspaper', ['readable']),
  thing('てがみ', 'tegami', 'a letter', ['readable']), thing('まんが', 'manga', 'manga', ['readable', 'item'], 'manga'),
  thing('テレビ', 'terebi', 'TV', ['show']), thing('えいが', 'eiga', 'a movie', ['show'], 'movies'), thing('アニメ', 'anime', 'anime', ['show'], 'anime'),
  thing('かぎ', 'kagi', 'the keys', ['findable']), thing('えき', 'eki', 'the station', ['findable']), thing('ホテル', 'hoteru', 'a hotel', ['findable']),
  thing('スマホ', 'sumaho', 'the phone', ['findable']), thing('かさ', 'kasa', 'an umbrella', ['item']),
  thing('きっぷ', 'kippu', 'a ticket', ['item']), thing('プレゼント', 'purezento', 'a present', ['item']), thing('じてんしゃ', 'jitensha', 'a bike', ['item']),
];
const presentTimes = [
  [['きょう'], ['kyō'], 'today'], [['まいあさ'], ['maiasa'], 'every morning'], [['ときどき'], ['tokidoki'], 'sometimes'],
  [['しゅうまつ', 'に'], ['shūmatsu', 'ni'], 'on weekends'], [['しごと', 'の', 'あと'], ['shigoto', 'no', 'ato'], 'after work'],
  [['どようび', 'に'], ['doyōbi', 'ni'], 'on Saturday'],
];
const pastTimes = [
  [['きのう'], ['kinō'], 'yesterday'], [['せんしゅう'], ['senshū'], 'last week'], [['ゆうべ'], ['yūbe'], 'last night'],
  [['けさ'], ['kesa'], 'this morning'], [['きんようび', 'に'], ['kin’yōbi', 'ni'], 'on Friday'],
];
const places = [
  ['こうえん', 'kōen', 'to the park'], ['えき', 'eki', 'to the station'], ['がっこう', 'gakkō', 'to school'],
  ['スーパー', 'sūpā', 'to the supermarket'], ['うみ', 'umi', 'to the beach'], ['とうきょう', 'Tōkyō', 'to Tokyo'],
  ['きょうと', 'Kyōto', 'to Kyoto'], ['デパート', 'depāto', 'to the department store'],
];

const timePieces = (time) => time[0].map((t, i) => [t, time[1][i]]);
const subjectPieces = (s, particle = ['は', 'wa']) => [[s.t, s.r], particle];
const objectPieces = (o, particle = ['を', 'o']) => [[o.t, o.r], particle];
const verbAndThing = () => { const v = pick(verbs); return [v, pick(things.filter((t) => t.kinds.some((k) => v.kinds.includes(k))))]; };
const enV = (v, s) => (s.third ? v.third : v.base);

/** The main sentence plus alternatives (no わたし は; time at the start). */
function card(variants, en, question = false) {
  const [main, ...rest] = variants.map((p) => joinPieces(p, question ? '？' : '。', question ? '?' : '.'));
  const also = [...new Set(rest.map((x) => x.t))].filter((t) => t !== main.t);
  return { t: main.t, rom: main.rom, en, also, alsoRom: also.map((t) => rest.find((x) => x.t === t).rom) };
}
const withSubject = (s, rest, before = []) => {
  const out = [[...before, ...subjectPieces(s), ...rest]];
  if (s.drop) out.push([...before, ...rest]);
  return out;
};

const P = {
  statement() {
    const [v, o] = verbAndThing(), s = pick(subjects);
    return card(withSubject(s, [...objectPieces(o), [`${v.stem}ます`, `${v.sr}masu`]]), `${cap(s.en)} ${enV(v, s)} ${o.en}.`);
  },
  negation() {
    const [v, o] = verbAndThing(), s = pick(subjects);
    return card(withSubject(s, [...objectPieces(o), [`${v.stem}ません`, `${v.sr}masen`]]), `${cap(s.en)} ${s.third ? "doesn't" : "don't"} ${v.base} ${o.en}.`);
  },
  like() {
    const o = pick(things.filter((t) => t.like)), s = pick(subjects);
    return card(withSubject(s, [...objectPieces(o, ['が', 'ga']), ['すき', 'suki'], ['です', 'desu']]), `${cap(s.en)} ${s.third ? 'likes' : 'like'} ${o.like}.`);
  },
  timeFirst() {
    const [v, o] = verbAndThing(), s = pick(subjects), time = pick(presentTimes);
    const rest = [...objectPieces(o), [`${v.stem}ます`, `${v.sr}masu`]];
    const t = timePieces(time);
    const variants = [[...subjectPieces(s), ...t, ...rest], [...t, ...subjectPieces(s), ...rest]];
    if (s.drop) variants.push([...t, ...rest]);
    return card(variants, `${cap(time[2])} ${s.en} ${enV(v, s)} ${o.en}.`);
  },
  yesNoQuestion() {
    const [v, o] = verbAndThing(), s = pick([...subjects.filter((x) => x.third), { you: true }]);
    const rest = [...objectPieces(o), [`${v.stem}ます`, `${v.sr}masu`], ['か', 'ka']];
    if (s.you) return card([rest], `Do you ${v.base} ${o.en}?`, true);
    return card([[...subjectPieces(s), ...rest]], `Does ${s.en} ${v.base} ${o.en}?`, true);
  },
  whatQuestion() {
    const v = pick(verbs.filter((x) => x.base !== 'look for')), s = pick([...subjects.filter((x) => x.third), { you: true }]);
    const rest = [['なに', 'nani'], ['を', 'o'], [`${v.stem}ます`, `${v.sr}masu`], ['か', 'ka']];
    if (s.you) return card([rest], `What do you ${v.base}?`, true);
    return card([[...subjectPieces(s), ...rest]], `What does ${s.en} ${v.base}?`, true);
  },
  want() {
    const [v, o] = verbAndThing();
    const s = subjects[0];
    return card(withSubject(s, [...objectPieces(o), [`${v.stem}たい`, `${v.sr}tai`], ['です', 'desu']]), `I want to ${v.base} ${o.en}.`);
  },
  past() {
    const [v, o] = verbAndThing(), s = pick(subjects);
    return card(withSubject(s, [...objectPieces(o), [`${v.stem}ました`, `${v.sr}mashita`]]), `${cap(s.en)} ${v.pastEn} ${o.en}.`);
  },
  pastWithTime() {
    const [v, o] = verbAndThing(), s = pick(subjects), time = pick(pastTimes);
    const rest = [...objectPieces(o), [`${v.stem}ました`, `${v.sr}mashita`]];
    const t = timePieces(time);
    const variants = [[...t, ...subjectPieces(s), ...rest], [...subjectPieces(s), ...t, ...rest]];
    if (s.drop) variants.push([...t, ...rest]);
    return card(variants, `${cap(time[2])} ${s.en} ${v.pastEn} ${o.en}.`);
  },
  wentTo() {
    const s = pick(subjects), [place, r, en] = pick(places);
    const go = [['いきました', 'ikimashita']];
    const variants = withSubject(s, [[place, r], ['に', 'ni'], ...go]);
    variants.push(...withSubject(s, [[place, r], ['へ', 'e'], ...go]));
    return card(variants, `${cap(s.en)} went ${en}.`);
  },
  thatClause() {
    const [v, o] = verbAndThing(), s = pick(subjects.filter((x) => x.third)), past = Math.random() < 0.5;
    const end = [...objectPieces(o), past ? [v.ta, v.tr] : [v.dict, v.dr], ['と', 'to'], ['おもいます', 'omoimasu']];
    const en = `I think that ${s.en} ${past ? v.pastEn : v.third} ${o.en}.`;
    return card([[...subjectPieces(s), ...end], [...subjectPieces(s, ['が', 'ga']), ...end]], en);
  },
};

const MIX = {
  easy: ['statement', 'statement', 'negation', 'like'],
  medium: ['timeFirst', 'timeFirst', 'yesNoQuestion', 'whatQuestion', 'want'],
  hard: ['past', 'pastWithTime', 'wentTo', 'thatClause', 'thatClause'],
};

export function generateSentences(difficulty, count, used = new Set()) {
  const out = [], seen = new Set(used);
  for (let attempts = 0; out.length < count && attempts < count * 40; attempts++) {
    const c = P[pick(MIX[difficulty])]();
    if (!seen.has(c.t)) { seen.add(c.t); out.push(c); }
  }
  return out;
}

export const GENERATOR_WORDS = [
  ...subjects.map((s) => s.t), ...things.map((t) => t.t),
  ...verbs.flatMap((v) => [`${v.stem}ます`, `${v.stem}ません`, `${v.stem}ました`, `${v.stem}たい`, v.dict, v.ta]),
  'は', 'を', 'が', 'に', 'へ', 'か', 'と', 'です', 'すき', 'なに', 'おもいます', 'いきました',
];
