import { Timestamp } from 'firebase/firestore';

import { TranslationKey } from '../../i18n/i18n.types';

export interface Order {
  /** Firestore document id (not stored in the document) */
  id?: string;
  userId: string;
  userName: string;
  bouquetId: string;
  bouquetName: string;
  price: number;
  /** ISO date and time; older orders contain e.g. "Thu Nov 12 2020" */
  orderDate: string;
  /** Day without time, e.g. "Thu Nov 12 2020" */
  pickUpDate: string;
  event?: string;
  message?: string;
}

/** Special events for an order: `value` is stored (English, unchanged), `label` is translated. */
export const ORDER_EVENTS: readonly { value: string; label: TranslationKey }[] = [
  { value: 'Birthday', label: 'bouquets.events.birthday' },
  { value: 'Mothers Day', label: 'bouquets.events.mothersDay' },
  { value: 'Christmas', label: 'bouquets.events.christmas' },
  { value: 'Easter', label: 'bouquets.events.easter' },
];

/** Translation key for a stored event value, or null for unknown values. */
export function orderEventLabel(value: string): TranslationKey | null {
  return ORDER_EVENTS.find((e) => e.value === value)?.label ?? null;
}

const time = (value: string) => Date.parse(value) || 0;

/** Newest orders first. Sorted here, because Firestore would sort the stored dates as text ("Wed" before "Tue"). */
export function newestFirst(orders: Order[]): Order[] {
  return orders
    .map((order) => {
      // At least one old order has its pick-up date stored as Timestamp
      const pickUp: unknown = order.pickUpDate;
      return pickUp instanceof Timestamp ? { ...order, pickUpDate: pickUp.toDate().toDateString() } : order;
    })
    .sort((a, b) => time(b.orderDate) - time(a.orderDate));
}

/** Value for sorting a table column of orders: dates by time, prices as numbers, text case-insensitive. */
export function orderSortValue(order: Order, column: string): string | number {
  switch (column) {
    case 'orderDate':
    case 'pickUpDate':
      return time(order[column]);
    case 'price':
      return Number(order.price);
    default:
      return String(order[column as keyof Order] ?? '').toLowerCase();
  }
}
