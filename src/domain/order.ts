/** Данные заявки в том виде, в каком их отдаёт учётная система (order.json). */

export interface MatchedItem {
  id: number;
  clientName: string;
  quantity: number;
  unit: string;
  status: 'matched';
  supplierName: string;
  supplierSku: string;
  unitPriceKopecks: number;
  lineTotalKopecks: number;
  shippingEta: string | null;
}

/** У позиции без предложения цены нет вовсе (null), а не «ноль рублей». */
export interface PendingItem {
  id: number;
  clientName: string;
  quantity: number;
  unit: string;
  status: 'pending';
  supplierName: null;
  supplierSku: null;
  unitPriceKopecks: null;
  lineTotalKopecks: null;
  shippingEta: null;
}

export type OrderItem = MatchedItem | PendingItem;

export type PaymentStatus = 'unpaid' | 'paid';

export interface Order {
  number: string;
  paymentStatus: PaymentStatus;
  processedCount: number;
  totalCount: number;
  currency: 'RUB';
  totalKopecks: number;
  payer: {
    name: string;
    inn: string;
    kpp: string;
    address: string;
    email: string;
    note: string;
  };
  invoice: {
    number: string;
    filename: string;
    url: string;
    note: string;
  };
  items: OrderItem[];
}

export const isMatched = (item: OrderItem): item is MatchedItem => item.status === 'matched';

/**
 * Сверяет суммы до показа. На странице с деньгами честная ошибка лучше,
 * чем цифры, которые не сходятся между собой и со счётом.
 */
export function findOrderProblems(order: Order): string[] {
  const problems: string[] = [];
  const matched = order.items.filter(isMatched);

  for (const item of matched) {
    if (item.quantity * item.unitPriceKopecks !== item.lineTotalKopecks) {
      problems.push(`Позиция ${item.id}: цена × количество не равна сумме`);
    }
  }
  if (matched.reduce((sum, item) => sum + item.lineTotalKopecks, 0) !== order.totalKopecks) {
    problems.push('Сумма позиций не равна итогу заявки');
  }
  if (matched.length !== order.processedCount || order.items.length !== order.totalCount) {
    problems.push('Счётчики позиций не совпадают со списком');
  }
  return problems;
}
