// Oefen — the learner's profile: name and an animated avatar they design themselves.

const PROFILE_KEY = 'oefen.profile.v1';

export const AVATAR_OPTIONS = {
  color: [
    ['tangerine', '#ff8a3d'], ['sky', '#4da3ff'], ['mint', '#2fbf71'], ['grape', '#a877f2'],
    ['rose', '#ff6f91'], ['sun', '#ffc233'], ['teal', '#22b8a8'], ['slate', '#7a8ca3'],
  ],
  background: [
    ['peach', '#ffe3cf'], ['cloud', '#dcecff'], ['leaf', '#d9f4e4'], ['lilac', '#ece2ff'],
    ['blush', '#ffdfe8'], ['butter', '#fff1c4'], ['lagoon', '#d3f3ef'], ['mist', '#e4e8ef'],
  ],
  eyes: [['round', 'Round'], ['happy', 'Happy'], ['sparkle', 'Sparkly'], ['wink', 'Wink'], ['sleepy', 'Sleepy']],
  mouth: [['smile', 'Smile'], ['grin', 'Grin'], ['open', 'Oh'], ['tongue', 'Cheeky'], ['calm', 'Calm']],
  accessory: [
    ['none', 'None'], ['tulip', 'Tulip'], ['sampaguita', 'Sampaguita'], ['salakot', 'Salakot'], ['cap', 'Cap'], ['beanie', 'Beanie'], ['glasses', 'Glasses'],
    ['headphones', 'Headphones'], ['bow', 'Bow'], ['crown', 'Crown'],
  ],
};

const DEFAULT_AVATAR = { color: 'tangerine', background: 'peach', eyes: 'round', mouth: 'smile', accessory: 'tulip' };

const pickRandom = (list) => list[Math.floor(Math.random() * list.length)][0];
export const randomAvatar = () => Object.fromEntries(Object.keys(AVATAR_OPTIONS).map((k) => [k, pickRandom(AVATAR_OPTIONS[k])]));

/** Keeps only known option values, so an old or edited profile can never break the avatar. */
export function cleanAvatar(raw) {
  const out = { ...DEFAULT_AVATAR };
  if (raw && typeof raw === 'object') {
    for (const key of Object.keys(AVATAR_OPTIONS)) {
      if (AVATAR_OPTIONS[key].some(([value]) => value === raw[key])) out[key] = raw[key];
    }
  }
  return out;
}

export function cleanProfile(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const name = typeof r.name === 'string' ? r.name.trim().slice(0, 24) : '';
  const joined = typeof r.joined === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.joined) ? r.joined : null;
  return { name, avatar: cleanAvatar(r.avatar), joined };
}

export function loadProfile() {
  try { return cleanProfile(JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null')); } catch { return cleanProfile(null); }
}

export function saveProfile(profile) {
  try { localStorage.setItem(PROFILE_KEY, JSON.stringify(cleanProfile(profile))); } catch { /* storage full */ }
}

const colorOf = (key, value) => (AVATAR_OPTIONS[key].find(([v]) => v === value) || AVATAR_OPTIONS[key][0])[1];

/** Mixes a hex colour towards black (amount < 0) or white (amount > 0). */
function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c) => Math.round(amount < 0 ? c * (1 + amount) : c + (255 - c) * amount);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(mix);
  return `rgb(${r}, ${g}, ${b})`;
}

const INK = '#2b2233';
let clipCount = 0;

function eyes(style) {
  const round = (x) => `<circle cx="${x}" cy="60" r="8.5" fill="#fff"/><circle class="av-pupil" cx="${x + 1}" cy="61" r="4.6" fill="${INK}"/><circle cx="${x + 2.6}" cy="59" r="1.6" fill="#fff"/>`;
  const arc = (x) => `<path d="M${x - 8} 62 Q${x} 53 ${x + 8} 62" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>`;
  const closed = (x) => `<path d="M${x - 8} 60 Q${x} 66 ${x + 8} 60" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>`;
  const sparkle = (x) => `<circle cx="${x}" cy="60" r="9" fill="#fff"/><circle cx="${x}" cy="61" r="6.6" fill="${INK}"/><circle cx="${x + 2.4}" cy="58.2" r="2.3" fill="#fff"/><circle cx="${x - 2.2}" cy="63.6" r="1.1" fill="#fff"/>`;
  switch (style) {
    case 'happy': return arc(46) + arc(74);
    case 'sleepy': return closed(46) + closed(74);
    case 'wink': return round(46) + arc(74);
    case 'sparkle': return sparkle(46) + sparkle(74);
    default: return round(46) + round(74);
  }
}

function mouth(style) {
  switch (style) {
    case 'grin': return `<path d="M48 76 Q60 93 72 76 Z" fill="${INK}"/><path d="M54 84 Q60 89 66 84 Q60 81 54 84 Z" fill="#ff7b8f"/>`;
    case 'open': return `<ellipse cx="60" cy="81" rx="5.2" ry="6.2" fill="${INK}"/>`;
    case 'tongue': return `<path d="M50 77 Q60 86 70 77" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/><path d="M60 81.5 q5 0.5 5 5.5 q0 4.5 -5 4.5 q-5 0 -5 -4.5 q0 -5 5 -5.5z" fill="#ff7b8f"/>`;
    case 'calm': return `<path d="M54 80 Q60 83.5 66 80" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>`;
    default: return `<path d="M50 77 Q60 87 70 77" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>`;
  }
}

function accessory(style, body) {
  switch (style) {
    case 'tulip':
      return `<g class="av-sway"><path d="M60 29 Q58 22 60 16" fill="none" stroke="#2f9e57" stroke-width="3" stroke-linecap="round"/>
        <path d="M60 25 q-8 -1 -10 -8 q8 0 10 6" fill="#3dbb6a"/>
        <path d="M51 6 Q51.5 16 60 17 Q68.5 16 69 6 L64.5 10 L60 4 L55.5 10 Z" fill="#ff3b5c"/></g>`;
    case 'sampaguita': { // the national flower of the Philippines
      const petals = [0, 60, 120, 180, 240, 300].map((d) => `<ellipse cx="60" cy="9.5" rx="3.8" ry="6.4" transform="rotate(${d} 60 16)" fill="#fff" stroke="#d9dff0" stroke-width="1"/>`).join('');
      return `<g class="av-sway"><path d="M60 30 Q58 25 60 20" fill="none" stroke="#2f9e57" stroke-width="3" stroke-linecap="round"/>
        <path d="M60 28 q-9 0 -11 -7 q8 -1 11 5" fill="#3dbb6a"/><path d="M60 28 q9 0 11 -7 q-8 -1 -11 5" fill="#3dbb6a"/>
        ${petals}<circle cx="60" cy="16" r="3.4" fill="#ffd34d"/></g>`;
    }
    case 'salakot': // a wide woven hat
      return `<path d="M14 46 Q42 34 57 12 Q60 8 63 12 Q78 34 106 46 Q60 58 14 46 Z" fill="#d9a441"/>
        <path d="M14 46 Q60 58 106 46 Q60 51 14 46 Z" fill="#a8752a"/>
        <path d="M33 38 Q60 46 87 38 M45 27 Q60 32 75 27" fill="none" stroke="#b98432" stroke-width="2" stroke-linecap="round"/><circle cx="60" cy="11" r="3.4" fill="#a8752a"/>`;
    case 'cap':
      return `<path d="M29 44 C30 18 90 18 91 44 Z" fill="#e8590c"/><path d="M60 42 L106 45 Q107 52 95 52 L60 48 Z" fill="#c44708"/><circle cx="60" cy="22" r="3" fill="#c44708"/>`;
    case 'beanie':
      return `<path d="M27 48 C27 14 93 14 93 48 Z" fill="#4a6cf7"/><rect x="25" y="40" width="70" height="11" rx="5.5" fill="#3550c9"/><circle cx="60" cy="15" r="7" fill="#fff"/>`;
    case 'glasses':
      return `<g fill="rgba(255,255,255,0.18)" stroke="${INK}" stroke-width="3"><circle cx="46" cy="60" r="12"/><circle cx="74" cy="60" r="12"/></g><path d="M58 59 Q60 57 62 59" fill="none" stroke="${INK}" stroke-width="3"/>`;
    case 'headphones':
      return `<path d="M23 64 C21 16 99 16 97 64" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><rect x="14" y="55" width="14" height="24" rx="7" fill="#ff3b5c"/><rect x="92" y="55" width="14" height="24" rx="7" fill="#ff3b5c"/>`;
    case 'bow':
      return `<g transform="translate(80 30) rotate(18)"><path d="M0 0 L-14 -9 L-14 9 Z" fill="#ff4f8b"/><path d="M0 0 L14 -9 L14 9 Z" fill="#ff4f8b"/><circle r="4" fill="#d9336f"/></g>`;
    case 'crown':
      return `<path d="M41 32 L44 13 L52 24 L60 9 L68 24 L76 13 L79 32 Z" fill="#ffc233" stroke="#e0a100" stroke-width="2" stroke-linejoin="round"/><circle cx="60" cy="25" r="2.6" fill="#ff3b5c"/>`;
    default:
      return `<path d="M56 28 Q60 18 66 22" fill="none" stroke="${shade(body, -0.2)}" stroke-width="3" stroke-linecap="round"/>`;
  }
}

/**
 * The avatar as an SVG string. `mood`: 'idle' (gently bobs and blinks) or 'cheer' (jumps, happy face).
 * Pass `still` for small previews that shouldn't move.
 */
export function avatarSVG(avatarIn, { size = 120, mood = 'idle', still = false, label = 'Your avatar' } = {}) {
  const a = cleanAvatar(avatarIn);
  const body = colorOf('color', a.color);
  const bg = colorOf('background', a.background);
  const cheer = mood === 'cheer';
  const eyeStyle = cheer ? 'happy' : a.eyes;
  const mouthStyle = cheer ? 'grin' : a.mouth;
  const arms = cheer
    ? `<g class="av-arm-l"><ellipse cx="22" cy="58" rx="6" ry="12" transform="rotate(35 22 58)" fill="${body}"/></g><g class="av-arm-r"><ellipse cx="98" cy="58" rx="6" ry="12" transform="rotate(-35 98 58)" fill="${body}"/></g>`
    : `<ellipse cx="21" cy="80" rx="6" ry="11" transform="rotate(20 21 80)" fill="${shade(body, -0.08)}"/><g class="av-wave"><ellipse cx="99" cy="80" rx="6" ry="11" transform="rotate(-20 99 80)" fill="${shade(body, -0.08)}"/></g>`;
  const clip = `avc${++clipCount}`;
  return `<span class="avatar ${still ? 'still' : ''} ${cheer ? 'cheer' : ''}" style="width:${size}px;height:${size}px" role="img" aria-label="${label}">
    <svg viewBox="0 0 120 120" width="${size}" height="${size}" aria-hidden="true">
      <clipPath id="${clip}"><circle cx="60" cy="60" r="60"/></clipPath>
      <g clip-path="url(#${clip})">
        <circle cx="60" cy="60" r="60" fill="${bg}"/>
        <ellipse class="av-shadow" cx="60" cy="110" rx="30" ry="5" fill="rgba(0,0,0,0.1)"/>
        <g class="av-bob">
          ${arms}
          <path d="M60 27 C88 27 101 49 101 73 C101 97 84 107 60 107 C36 107 19 97 19 73 C19 49 32 27 60 27 Z" fill="${body}"/>
          <ellipse cx="60" cy="88" rx="23" ry="15" fill="#fff" opacity="0.22"/>
          <ellipse cx="45" cy="105" rx="10" ry="5" fill="${shade(body, -0.22)}"/>
          <ellipse cx="75" cy="105" rx="10" ry="5" fill="${shade(body, -0.22)}"/>
          <circle cx="36" cy="73" r="6" fill="#ff6f8a" opacity="0.35"/>
          <circle cx="84" cy="73" r="6" fill="#ff6f8a" opacity="0.35"/>
          <g class="av-eyes">${eyes(eyeStyle)}</g>
          ${mouth(mouthStyle)}
          ${accessory(a.accessory, body)}
        </g>
      </g>
    </svg></span>`;
}
