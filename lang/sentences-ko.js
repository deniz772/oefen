// Oefen — Korean sentences for endless practice: polite 해요-forms in Hangul.
// Every card has `rom` (Revised Romanization). Particles are written with each noun as Korean does:
// 저는, 커피를, 공원에. `also` holds the sentence without 저는, or with the time first.
import { joinPieces } from './latin-spelling.js';

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// t + topic particle 은/는
const subjects = [
  { t: '저는', r: 'jeoneun', en: 'I', third: false, drop: true },
  { t: '샘은', r: 'Saemeun', en: 'Sam', third: true }, { t: '엠마는', r: 'Emmaneun', en: 'Emma', third: true },
  { t: '친구는', r: 'chinguneun', en: 'my friend', third: true }, { t: '남동생은', r: 'namdongsaengeun', en: 'my brother', third: true },
  { t: '우리는', r: 'urineun', en: 'we', third: false },
];
// polite present, past, the -고 form (for 싶어요); English base, 3rd person, past
const verb = (now, nr, past, pr, go, gr, base, third, pastEn, kinds) => ({ now, nr, past, pr, go, gr, base, third, pastEn, kinds });
const verbs = [
  verb('마셔요', 'masyeoyo', '마셨어요', 'masyeosseoyo', '마시고', 'masigo', 'drink', 'drinks', 'drank', ['drink']),
  verb('먹어요', 'meogeoyo', '먹었어요', 'meogeosseoyo', '먹고', 'meokgo', 'eat', 'eats', 'ate', ['food']),
  verb('사요', 'sayo', '샀어요', 'sasseoyo', '사고', 'sago', 'buy', 'buys', 'bought', ['item', 'drink', 'food']),
  verb('읽어요', 'ilgeoyo', '읽었어요', 'ilgeosseoyo', '읽고', 'ilkko', 'read', 'reads', 'read', ['readable']),
  verb('봐요', 'bwayo', '봤어요', 'bwasseoyo', '보고', 'bogo', 'watch', 'watches', 'watched', ['show']),
  verb('만들어요', 'mandeureoyo', '만들었어요', 'mandeureosseoyo', '만들고', 'mandeulgo', 'make', 'makes', 'made', ['makeable']),
  verb('찾아요', 'chajayo', '찾았어요', 'chajasseoyo', '찾고', 'chatgo', 'look for', 'looks for', 'looked for', ['findable']),
];
// t with the object particle 을/를; like: English for "I like …"
const thing = (t, r, en, kinds, like) => ({ t, r, en, kinds, like });
const things = [
  thing('커피를', 'keopireul', 'coffee', ['drink'], 'coffee'), thing('차를', 'chareul', 'tea', ['drink'], 'tea'),
  thing('물을', 'mureul', 'water', ['drink']), thing('우유를', 'uyureul', 'milk', ['drink'], 'milk'),
  thing('주스를', 'juseureul', 'juice', ['drink'], 'juice'), thing('맥주를', 'maekjureul', 'beer', ['drink'], 'beer'),
  thing('사과를', 'sagwareul', 'an apple', ['food'], 'apples'), thing('빵을', 'ppangeul', 'bread', ['food'], 'bread'),
  thing('김밥을', 'gimbabeul', 'gimbap', ['food', 'makeable'], 'gimbap'), thing('라면을', 'ramyeoneul', 'ramen', ['food', 'makeable'], 'ramen'),
  thing('비빔밥을', 'bibimbabeul', 'bibimbap', ['food', 'makeable'], 'bibimbap'), thing('케이크를', 'keikeureul', 'a cake', ['food', 'makeable'], 'cake'),
  thing('김치찌개를', 'gimchijjigaereul', 'kimchi stew', ['food', 'makeable'], 'kimchi stew'),
  thing('책을', 'chaegeul', 'a book', ['readable', 'item'], 'books'), thing('신문을', 'sinmuneul', 'the newspaper', ['readable']),
  thing('편지를', 'pyeonjireul', 'a letter', ['readable']), thing('잡지를', 'japjireul', 'a magazine', ['readable']),
  thing('텔레비전을', 'tellebijeoneul', 'TV', ['show']), thing('영화를', 'yeonghwareul', 'a movie', ['show'], 'movies'),
  thing('드라마를', 'deuramareul', 'a drama', ['show'], 'dramas'),
  thing('열쇠를', 'yeolsoereul', 'the keys', ['findable']), thing('역을', 'yeogeul', 'the station', ['findable']),
  thing('호텔을', 'hotereul', 'a hotel', ['findable']), thing('휴대폰을', 'hyudaeponeul', 'the phone', ['findable']),
  thing('우산을', 'usaneul', 'an umbrella', ['item']), thing('표를', 'pyoreul', 'a ticket', ['item']),
  thing('선물을', 'seonmureul', 'a present', ['item']), thing('자전거를', 'jajeongeoreul', 'a bike', ['item']),
];
const presentTimes = [
  [['오늘'], ['oneul'], 'today'], [['매일', '아침'], ['maeil', 'achim'], 'every morning'], [['가끔'], ['gakkeum'], 'sometimes'],
  [['주말에'], ['jumare'], 'on weekends'], [['퇴근', '후에'], ['toegeun', 'hue'], 'after work'], [['토요일에'], ['toyoire'], 'on Saturday'],
];
const pastTimes = [
  [['어제'], ['eoje'], 'yesterday'], [['지난주에'], ['jinanjue'], 'last week'], [['어젯밤에'], ['eojetbame'], 'last night'],
  [['오늘', '아침에'], ['oneul', 'achime'], 'this morning'], [['금요일에'], ['geumyoire'], 'on Friday'],
];
const places = [
  ['공원에', 'gongwone', 'to the park'], ['역에', 'yeoge', 'to the station'], ['학교에', 'hakgyoe', 'to school'],
  ['마트에', 'mateue', 'to the supermarket'], ['바다에', 'badae', 'to the beach'], ['서울에', 'Seoure', 'to Seoul'],
  ['부산에', 'Busane', 'to Busan'], ['시장에', 'sijange', 'to the market'],
];

const timePieces = (time) => time[0].map((t, i) => [t, time[1][i]]);
const verbAndThing = () => { const v = pick(verbs); return [v, pick(things.filter((t) => t.kinds.some((k) => v.kinds.includes(k))))]; };
const enV = (v, s) => (s.third ? v.third : v.base);
const S = (s) => [s.t, s.r];
const O = (o) => [o.t, o.r];

function card(variants, en, question = false) {
  const [main, ...rest] = variants.map((p) => joinPieces(p, question ? '?' : '.', question ? '?' : '.'));
  const also = [...new Set(rest.map((x) => x.t))].filter((t) => t !== main.t);
  return { t: main.t, rom: main.rom, en, also, alsoRom: also.map((t) => rest.find((x) => x.t === t).rom) };
}
const withSubject = (s, rest) => (s.drop ? [[S(s), ...rest], rest] : [[S(s), ...rest]]);

const P = {
  statement() {
    const [v, o] = verbAndThing(), s = pick(subjects);
    return card(withSubject(s, [O(o), [v.now, v.nr]]), `${cap(s.en)} ${enV(v, s)} ${o.en}.`);
  },
  negation() {
    const [v, o] = verbAndThing(), s = pick(subjects);
    return card(withSubject(s, [O(o), ['안', 'an'], [v.now, v.nr]]), `${cap(s.en)} ${s.third ? "doesn't" : "don't"} ${v.base} ${o.en}.`);
  },
  like() {
    const o = pick(things.filter((t) => t.like)), s = pick(subjects);
    return card(withSubject(s, [O(o), ['좋아해요', 'joahaeyo']]), `${cap(s.en)} ${s.third ? 'likes' : 'like'} ${o.like}.`);
  },
  timeFirst() {
    const [v, o] = verbAndThing(), s = pick(subjects), time = pick(presentTimes), t = timePieces(time);
    const rest = [O(o), [v.now, v.nr]];
    const variants = [[...t, S(s), ...rest], [S(s), ...t, ...rest]];
    if (s.drop) variants.push([...t, ...rest]);
    return card(variants, `${cap(time[2])} ${s.en} ${enV(v, s)} ${o.en}.`);
  },
  yesNoQuestion() {
    const [v, o] = verbAndThing(), s = pick([...subjects.filter((x) => x.third), { you: true }]);
    const rest = [O(o), [v.now, v.nr]];
    if (s.you) return card([rest], `Do you ${v.base} ${o.en}?`, true);
    return card([[S(s), ...rest]], `Does ${s.en} ${v.base} ${o.en}?`, true);
  },
  whatQuestion() {
    const v = pick(verbs.filter((x) => x.base !== 'look for')), s = pick([...subjects.filter((x) => x.third), { you: true }]);
    const variants = [[['뭐', 'mwo'], [v.now, v.nr]], [['무엇을', 'mueoseul'], [v.now, v.nr]]];
    if (s.you) return card(variants, `What do you ${v.base}?`, true);
    return card(variants.map((p) => [S(s), ...p]), `What does ${s.en} ${v.base}?`, true);
  },
  want() {
    const [v, o] = verbAndThing();
    return card(withSubject(subjects[0], [O(o), [v.go, v.gr], ['싶어요', 'sipeoyo']]), `I want to ${v.base} ${o.en}.`);
  },
  past() {
    const [v, o] = verbAndThing(), s = pick(subjects);
    return card(withSubject(s, [O(o), [v.past, v.pr]]), `${cap(s.en)} ${v.pastEn} ${o.en}.`);
  },
  pastWithTime() {
    const [v, o] = verbAndThing(), s = pick(subjects), time = pick(pastTimes), t = timePieces(time);
    const rest = [O(o), [v.past, v.pr]];
    const variants = [[...t, S(s), ...rest], [S(s), ...t, ...rest]];
    if (s.drop) variants.push([...t, ...rest]);
    return card(variants, `${cap(time[2])} ${s.en} ${v.pastEn} ${o.en}.`);
  },
  pastNegative() {
    const [v, o] = verbAndThing(), s = pick(subjects);
    return card(withSubject(s, [O(o), ['안', 'an'], [v.past, v.pr]]), `${cap(s.en)} didn't ${v.base} ${o.en}.`);
  },
  wentTo() {
    const s = pick(subjects), [place, r, en] = pick(places);
    return card(withSubject(s, [[place, r], ['갔어요', 'gasseoyo']]), `${cap(s.en)} went ${en}.`);
  },
};

const MIX = {
  easy: ['statement', 'statement', 'negation', 'like'],
  medium: ['timeFirst', 'timeFirst', 'yesNoQuestion', 'whatQuestion', 'want'],
  hard: ['past', 'pastWithTime', 'pastNegative', 'wentTo', 'wentTo'],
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
  ...subjects.map((s) => s.t), ...things.map((t) => t.t), ...places.map((p) => p[0]),
  ...verbs.flatMap((v) => [v.now, v.past, v.go]), '안', '좋아해요', '싶어요', '뭐', '무엇을', '갔어요',
];
