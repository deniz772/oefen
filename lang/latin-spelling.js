// Oefen — Latin spelling (romaji, romanized Korean) for languages with their own script.
// The app shows it in small type under the Japanese or Korean text, and you may type it as an answer.

const PUNCT = /[.,!?;:。、？！「」…]/g;
const key = (text) => text.replace(PUNCT, ' ').replace(/\s+/g, ' ').trim();

export function latinSpelling() {
  const whole = new Map(), word = new Map();

  /** Remembers the Latin spelling of a text, and of each word in it when the words line up. */
  function register(text, rom) {
    if (!text || !rom) return;
    whole.set(key(text), rom);
    const a = key(text).split(' '), b = key(rom).split(' ');
    if (a.length === b.length) a.forEach((w, i) => { if (!word.has(w)) word.set(w, b[i].toLowerCase()); });
  }

  /** The Latin spelling of a text or word tile, or '' when it isn't known. */
  function romanize(text) {
    const k = key(text || '');
    if (!k) return '';
    if (whole.has(k)) return whole.get(k);
    const parts = k.split(' ').map((w) => word.get(w));
    if (parts.some((p) => !p)) return '';
    const out = parts.join(' ');
    return /[。？！?!.]$/.test(text.trim()) ? out.charAt(0).toUpperCase() + out.slice(1) : out; // a sentence starts with a capital
  }

  /** What else you may type: the Latin spelling, also with ou/uu for ō/ū. */
  const typings = (rom) => {
    if (!rom) return [];
    const out = [rom];
    if (/[āīūēō]/.test(rom)) out.push(rom.replace(/ō/g, 'ou').replace(/ū/g, 'uu').replace(/ā/g, 'aa').replace(/ē/g, 'ee').replace(/ī/g, 'ii'));
    return out;
  };

  /** Gives each card its `accept` list (the Latin spellings you may type). */
  function prepare(card) {
    register(card.t, card.rom);
    const alsoRom = (card.also || []).map((a) => romanize(a)).filter(Boolean);
    return { ...card, accept: [...typings(card.rom), ...alsoRom.flatMap(typings)] };
  }

  /** Learns every card's spelling first, so alternatives made of known words get one too. */
  const prepareLessons = (lessons) => {
    lessons.forEach((l) => [...l.words, ...l.phrases].forEach((c) => register(c.t, c.rom)));
    return lessons.map((l) => ({ ...l, words: l.words.map(prepare), phrases: l.phrases.map(prepare) }));
  };

  return { register, romanize, prepare, prepareLessons };
}

/**
 * Builds a sentence from [text, latin] pieces. Returns { t, rom }. `end` is '。' / '？' etc.
 * Pieces may be null (left out).
 */
export function joinPieces(pieces, end, romEnd) {
  const p = pieces.filter(Boolean);
  const t = p.map((x) => x[0]).join(' ') + end;
  const rom = p.map((x) => x[1]).join(' ');
  return { t, rom: rom.charAt(0).toUpperCase() + rom.slice(1) + romEnd };
}
