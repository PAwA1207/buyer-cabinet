import type { Order, PaymentStatus } from './order';

/** Ось 1: что происходит с заявкой. Об оплате эти статусы не говорят. */
export type ProcessingStatus =
  | 'received'
  | 'matching'
  | 'approval'
  | 'approved'
  | 'preparing'
  | 'partiallyShipped'
  | 'shipped';

/** Готовность счёта выводится из обработки, а факт оплаты приходит отдельно. */
export type InvoiceStage = 'none' | 'preliminary' | 'final';

/** Четыре крупных этапа, которые покупатель видит на шкале. */
export const STAGES = [
  'Заявка получена',
  'Подбор товаров',
  'Согласование состава',
  'Подготовка и отгрузка',
] as const;

export const TRANSITIONS: Record<ProcessingStatus, readonly ProcessingStatus[]> = {
  received: ['matching'],
  matching: ['approval'],
  approval: ['approved', 'matching'],
  approved: ['preparing'],
  preparing: ['partiallyShipped', 'shipped'],
  partiallyShipped: ['shipped'],
  shipped: [],
};

/** Статусы, в которые нельзя попасть без оплаты: сроки отгрузки считаются от неё. */
const REQUIRES_PAYMENT: readonly ProcessingStatus[] = ['preparing', 'partiallyShipped', 'shipped'];

export function canTransition(
  from: ProcessingStatus,
  to: ProcessingStatus,
  payment: PaymentStatus,
): boolean {
  return TRANSITIONS[from].includes(to) && (payment === 'paid' || !REQUIRES_PAYMENT.includes(to));
}

export function invoiceStageOf(processing: ProcessingStatus): InvoiceStage {
  if (processing === 'received') return 'none';
  if (processing === 'matching' || processing === 'approval') return 'preliminary';
  return 'final';
}

/** Статус исходной заявки: он не хранится в order.json, поэтому выводим его из счётчиков. */
export function deriveProcessing(order: Order): ProcessingStatus {
  if (order.processedCount === 0) return 'received';
  return order.processedCount < order.totalCount ? 'matching' : 'approval';
}
