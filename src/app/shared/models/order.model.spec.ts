import { Timestamp } from 'firebase/firestore';

import { Order, newestFirst, orderSortValue } from './order.model';

const order = (id: string, overrides: Partial<Order> = {}): Order => ({
  id,
  userId: 'u1',
  userName: 'Anna Blume',
  bouquetId: 'b1',
  bouquetName: 'Rosen',
  price: 10,
  orderDate: 'Fri Dec 11 2026',
  pickUpDate: 'Sat Dec 12 2026',
  ...overrides,
});

describe('newestFirst', () => {
  it('sorts by date, not by the weekday text, for old and new formats', () => {
    const sorted = newestFirst([
      order('old', { orderDate: 'Wed Jan 01 2020' }),
      order('friday', { orderDate: 'Fri Dec 11 2026' }),
      order('new-late', { orderDate: '2026-12-15T18:00:00.000Z' }),
      order('new-early', { orderDate: '2026-12-15T08:00:00.000Z' }),
    ]);

    expect(sorted.map((o) => o.id)).toEqual(['new-late', 'new-early', 'friday', 'old']);
  });

  it('puts orders without a valid date last', () => {
    expect(newestFirst([order('broken', { orderDate: '?' }), order('ok')]).map((o) => o.id)).toEqual(['ok', 'broken']);
  });

  it('turns a pick-up date stored as Timestamp into text the date pipe can show', () => {
    const date = new Date(2020, 4, 3);
    const stored = order('ts', { pickUpDate: Timestamp.fromDate(date) as unknown as string });

    expect(newestFirst([stored])[0].pickUpDate).toBe(date.toDateString());
  });
});

describe('orderSortValue', () => {
  it('uses the time for date columns and numbers for prices', () => {
    expect(orderSortValue(order('a'), 'pickUpDate')).toBe(Date.parse('Sat Dec 12 2026'));
    expect(orderSortValue(order('a', { price: '12.5' as unknown as number }), 'price')).toBe(12.5);
    expect(orderSortValue(order('a'), 'bouquetName')).toBe('rosen');
  });
});
