import { bouquetPicture } from './bouquet-picture';

describe('bouquetPicture', () => {
  const picture = (flower: string, name = 'Test', id = 'b1') => bouquetPicture({ id, name, flower });

  it.each([
    ['Lauter Rose', 'rose'],
    ['tulips', 'tulip'],
    ['Tulpe', 'tulip'],
    ['lilie', 'lily'],
    ['gaenseblume', 'daisy'],
    ['Gänseblümchen', 'daisy'],
    ['ZerosAndOnes', 'mixed'],
  ])('%s shows a %s', (flower, kind) => {
    expect(picture(flower)).toMatch(new RegExp(`^/assets/bouquets/${kind}-[a-z]+\\.svg$`));
  });

  it('has one picture for laurel', () => {
    expect(picture('Loorbeere', 'Loorbeerstrauss')).toBe('/assets/bouquets/laurel.svg');
  });

  it('takes the color from the name', () => {
    expect(picture('rose', 'Yellow Storm')).toBe('/assets/bouquets/rose-yellow.svg');
    expect(picture('Silver', 'Silverrain')).toBe('/assets/bouquets/mixed-white.svg');
    expect(picture('Tulip', 'Rainbow Glow')).toBe('/assets/bouquets/tulip-rainbow.svg');
  });

  it('stays the same for a bouquet, but differs between bouquets', () => {
    expect(picture('rose', 'A', 'x1')).toBe(picture('rose', 'A', 'x1'));
    const all = new Set(Array.from({ length: 20 }, (_, i) => picture('rose', 'A', `id-${i}`)));
    expect(all.size).toBeGreaterThan(2);
  });

  it('survives old entries without a flower', () => {
    expect(bouquetPicture({ id: 'b1', name: 'Rose Dream', flower: undefined as unknown as string })).toContain('/rose-');
  });
});
