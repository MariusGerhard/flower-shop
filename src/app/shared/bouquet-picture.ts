import { Bouquet } from './models/bouquet.model';

// The pictures are drawn by scripts/draw-bouquets.mjs
const FLOWERS: readonly [RegExp, string][] = [
  [/lorbeer|loorbeer|laurel/, 'laurel'],
  [/g(ä|ae)nsebl|daisy|daisies|margerite/, 'daisy'],
  [/tulip|tulpe/, 'tulip'],
  [/lil(y|ie)/, 'lily'],
  [/rose/, 'rose'],
];

const COLORS: readonly [RegExp, string][] = [
  [/rainbow|regenbogen|bunt/, 'rainbow'],
  [/gold|yellow|gelb|sunshine|sonne/, 'yellow'],
  [/silver|silber|white|wei(ß|ss)/, 'white'],
  [/pink|rosa|princess|prinzessin/, 'pink'],
  [/purple|violet|lila/, 'purple'],
  [/\bred\b|\brote?\b/, 'red'],
];

/** Colors to choose from when the name of the bouquet does not mention one. */
const FALLBACK_COLORS: Record<string, readonly string[]> = {
  daisy: ['white'],
  lily: ['white', 'pink', 'yellow'],
  rose: ['red', 'pink', 'purple', 'white', 'rainbow'],
  tulip: ['red', 'pink', 'yellow', 'purple', 'rainbow'],
  mixed: ['rainbow', 'pink', 'purple', 'yellow', 'red'],
};

const find = (entries: readonly [RegExp, string][], text: string) =>
  entries.find(([pattern]) => pattern.test(text))?.[1];

/** A drawn picture that matches the flower and, if the name mentions one, the color. Always the same for a bouquet. */
export function bouquetPicture({ id, name, flower }: Pick<Bouquet, 'id' | 'name' | 'flower'>): string {
  const flowerText = (flower ?? '').toLowerCase();
  const text = `${flowerText} ${(name ?? '').toLowerCase()}`;
  const kind = find(FLOWERS, flowerText) ?? find(FLOWERS, text) ?? 'mixed';
  if (kind === 'laurel') {
    return '/assets/bouquets/laurel.svg';
  }
  const colors = FALLBACK_COLORS[kind];
  const color = find(COLORS, text) ?? colors[checksum(id) % colors.length];
  return `/assets/bouquets/${kind}-${color}.svg`;
}

function checksum(text: string): number {
  return Array.from(text).reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 100_003, 7);
}
