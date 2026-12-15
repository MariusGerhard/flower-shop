// Draws the bouquet pictures: node scripts/draw-bouquets.mjs
// Every kind of flower in every color, as small SVG files. src/app/shared/bouquet-picture.ts picks one.
import { mkdirSync, writeFileSync } from 'node:fs';

const OUT = new URL('../public/assets/bouquets/', import.meta.url);

/** dark, middle and light tone of the petals */
const TONES = {
  red: ['#a3122f', '#d42a48', '#ee6077'],
  pink: ['#c64a83', '#ea7fae', '#f9b7d1'],
  yellow: ['#d99100', '#f6bd27', '#ffdf7a'],
  white: ['#b9bfd4', '#e6e9f3', '#ffffff'],
  purple: ['#6a3fa0', '#9468cc', '#c3a3ea'],
};
const COLORS = {
  ...Object.fromEntries(Object.entries(TONES).map(([name, tone]) => [name, [tone]])),
  rainbow: [TONES.red, TONES.yellow, TONES.purple, TONES.pink, TONES.white],
};
const BACKGROUNDS = { red: '#fdebe7', pink: '#fdeaf3', yellow: '#fff5d9', white: '#dfe7f5', purple: '#f0e9fb', rainbow: '#e6f4ee' };
const PAPER = { red: '#f3d9b8', pink: '#f7efe2', yellow: '#cfe3d0', white: '#b9cbe8', purple: '#f3e3c3', rainbow: '#f5e2c8' };

const repeat = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join('');
const turn = (angle, content) => `<g transform="rotate(${+angle.toFixed(1)})">${content}</g>`;

// Every flower is drawn around 0,0 with a radius of about 36
const FLOWERS = {
  rose: ([dark, mid, light]) =>
    repeat(5, (i) => turn(i * 72, `<circle cy="-17" r="20" fill="${mid}" stroke="${dark}" stroke-opacity=".35"/>`)) +
    repeat(5, (i) => turn(i * 72 + 36, `<circle cy="-10" r="15" fill="${light}" stroke="${dark}" stroke-opacity=".35"/>`)) +
    `<circle r="14" fill="${mid}"/>` +
    `<path d="M-10 3A10 10 0 1 1 8 7M-5 6A7 7 0 1 1 6 -2M-2 3A3.5 3.5 0 1 1 3 1" fill="none" stroke="${dark}" stroke-width="2.4" stroke-linecap="round"/>`,

  tulip: ([dark, mid, light]) =>
    `<path d="M0 -36C14 -22 16 0 0 22C-16 0 -14 -22 0 -36Z" fill="${dark}"/>` +
    `<path d="M-25 -30C-6 -22 4 2 0 30C-24 30 -34 2 -25 -30Z" fill="${mid}"/>` +
    `<path d="M25 -30C6 -22 -4 2 0 30C24 30 34 2 25 -30Z" fill="${mid}"/>` +
    `<path d="M0 -20C15 -8 17 16 0 31C-17 16 -15 -8 0 -20Z" fill="${light}"/>` +
    `<path d="M0 -8V22" stroke="${mid}" stroke-width="2" stroke-linecap="round"/>`,

  lily: ([dark, mid, light]) =>
    repeat(3, (i) => turn(i * 120 + 60, `<path d="M0 0C-16 -12 -14 -28 0 -40C14 -28 16 -12 0 0Z" fill="${mid}" stroke="${dark}" stroke-opacity=".35"/>`)) +
    repeat(3, (i) =>
      turn(i * 120, `<path d="M0 0C-17 -12 -15 -28 0 -42C15 -28 17 -12 0 0Z" fill="${light}" stroke="${dark}" stroke-opacity=".35"/><path d="M0 -6V-31" stroke="${mid}" stroke-width="3" stroke-linecap="round"/>`),
    ) +
    repeat(6, (i) => turn(i * 60 + 30, '<path d="M0 0V-14" stroke="#9bb35a" stroke-width="1.6"/><ellipse cy="-16" rx="3.4" ry="2" fill="#a4541c"/>')),

  daisy: ([dark, mid, light], yellow) =>
    repeat(14, (i) => turn((i * 360) / 14, `<ellipse cy="-22" rx="6.5" ry="14" fill="${i % 2 ? mid : light}" stroke="${dark}" stroke-opacity=".3"/>`)) +
    `<circle r="11" fill="${yellow ? '#8a5216' : '#f3b21b'}"/><circle cx="-2" cy="-2" r="6" fill="${yellow ? '#a96a24' : '#ffd056'}"/>`,
};

/** x, y and size of the flowers, from the back to the front */
const PLACES = [
  [240, 60, 0.95], [176, 80, 1], [304, 80, 1], [126, 126, 0.95], [354, 126, 0.95],
  [212, 116, 1.05], [274, 120, 1.05], [164, 160, 1.05], [318, 160, 1.05], [240, 168, 1.15],
];

const leaf = (x, y, angle, size = 1, fill = '#4c9a56') =>
  `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${size})"><path d="M0 0C-17 -18 -13 -46 0 -62C13 -46 17 -18 0 0Z" fill="${fill}"/><path d="M0 -4V-50" stroke="#fff" stroke-opacity=".35" stroke-width="1.6"/></g>`;

// Green behind the flowers, so that no background shows between them
const foliage = '<ellipse cx="240" cy="128" rx="116" ry="62" fill="#357a42"/>';

const leaves = [[130, 170, -68], [350, 170, 68], [140, 110, -48], [340, 110, 48], [196, 70, -24], [284, 70, 24], [150, 190, -88], [330, 190, 88]]
  .map(([x, y, angle], i) => leaf(x, y, angle, 1, i % 2 ? '#3d8549' : '#5bab63'))
  .join('');

/** Laurel has no flowers, but twigs with berries */
const laurel = [-58, -36, -14, 12, 34, 56]
  .map(
    (angle, n) =>
      `<g transform="translate(240 225) rotate(${angle})"><path d="M0 0V-165" stroke="#6b5a35" stroke-width="3"/>` +
      repeat(6, (i) => leaf(0, -38 - i * 23, -48, 0.72, n % 2 ? '#3d8549' : '#58a05c') + leaf(0, -48 - i * 23, 48, 0.72, n % 2 ? '#4c9a56' : '#34733f')) +
      leaf(0, -155, 0, 0.7, '#58a05c') +
      repeat(3, (i) => `<circle cx="${i % 2 ? 8 : -8}" cy="${-62 - i * 40}" r="6.5" fill="#2c2f5b"/><circle cx="${i % 2 ? 6 : -10}" cy="${-64 - i * 40}" r="2" fill="#8d92c9"/>`) +
      '</g>',
  )
  .join('');

function picture(content, color) {
  const paper = PAPER[color];
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 360">` +
    `<rect width="480" height="360" fill="${BACKGROUNDS[color]}"/><circle cx="240" cy="165" r="158" fill="#fff" opacity=".5"/>` +
    // Stems below the ribbon, then the back of the paper
    repeat(5, (i) => `<path d="M${232 + i * 4} 280L${214 + i * 13} 345" stroke="${i % 2 ? '#3d8549' : '#5bab63'}" stroke-width="6" stroke-linecap="round"/>`) +
    `<path d="M92 128L388 128L256 292H224Z" fill="${paper}"/><path d="M92 128L388 128L256 292H224Z" fill="#000" opacity=".12"/>` +
    content +
    // Front of the paper: two sides that overlap, and the ribbon
    `<path d="M92 128C120 190 190 214 300 226L256 292H224Z" fill="${paper}"/>` +
    `<path d="M388 128C360 190 300 212 212 238L224 292H256Z" fill="${paper}"/><path d="M388 128C360 190 300 212 212 238L224 292H256Z" fill="#fff" opacity=".3"/>` +
    `<g fill="#c2123a"><path d="M240 284C214 262 196 270 200 284C196 300 216 304 240 286Z"/><path d="M240 284C266 262 284 270 280 284C284 300 264 304 240 286Z"/><path d="M236 288L218 326L230 322L236 332L243 290ZM244 288L262 326L250 322L244 332L238 290Z"/></g>` +
    `<rect x="220" y="279" width="40" height="11" rx="5" fill="#a30f30"/><circle cx="240" cy="284" r="8" fill="#dc3656"/></svg>\n`
  );
}

function bouquet(kind, color) {
  const tones = COLORS[color];
  const flowers = PLACES.map(([x, y, size], i) => {
    const kinds = kind === 'mixed' ? ['daisy', 'rose', 'tulip', 'lily'] : [kind];
    const name = kinds[(i * 3) % kinds.length];
    const tone = tones[(i * 2) % tones.length];
    // Tulips lean outwards, the others are only turned a little, so they do not look copied
    const angle = name === 'tulip' ? (x - 240) * 0.28 : i * 47;
    return `<g transform="translate(${x} ${y}) rotate(${+angle.toFixed(1)}) scale(${size})">${FLOWERS[name](tone, tone === TONES.yellow)}</g>`;
  }).join('');
  return picture(leaves + foliage + flowers, color);
}

mkdirSync(OUT, { recursive: true });
for (const kind of [...Object.keys(FLOWERS), 'mixed']) {
  for (const color of Object.keys(COLORS)) {
    writeFileSync(new URL(`${kind}-${color}.svg`, OUT), bouquet(kind, color));
  }
}
writeFileSync(new URL('laurel.svg', OUT), picture(laurel, 'rainbow'));
