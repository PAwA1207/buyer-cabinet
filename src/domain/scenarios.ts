import type { PaymentStatus } from './order';
import type { ProcessingStatus } from './status';

/**
 * Состояния для демонстрации. Каждое — снимок двух независимых осей.
 * Товары, цены и итог всегда берутся из order.json, здесь их нет намеренно.
 */
export interface Scenario {
  id: ProcessingStatus;
  label: string;
  payment: PaymentStatus;
  /** Позиции, которые в этом состоянии уже отгружены. */
  shippedItemIds: 'none' | 'all' | readonly number[];
}

export const SCENARIOS: readonly Scenario[] = [
  { id: 'received', label: 'Заявка принята', payment: 'unpaid', shippedItemIds: 'none' },
  { id: 'matching', label: 'Идёт подбор, 9 из 10 (исходные данные)', payment: 'unpaid', shippedItemIds: 'none' },
  { id: 'approval', label: 'Нужно решение покупателя', payment: 'unpaid', shippedItemIds: 'none' },
  { id: 'approved', label: 'Согласовано, ждём оплату', payment: 'unpaid', shippedItemIds: 'none' },
  { id: 'preparing', label: 'Оплачено, готовим отгрузку', payment: 'paid', shippedItemIds: 'none' },
  // Позиции 1–7 отгружаются за 2–3 дня, 8 и 9 — за 5–7, поэтому отгрузка частями неизбежна.
  { id: 'partiallyShipped', label: 'Отгружено частично', payment: 'paid', shippedItemIds: [1, 2, 3, 4, 5, 6, 7] },
  { id: 'shipped', label: 'Заявка выполнена', payment: 'paid', shippedItemIds: 'all' },
];

export const isScenarioId = (value: string | null): value is ProcessingStatus =>
  SCENARIOS.some((scenario) => scenario.id === value);

export function getScenario(id: ProcessingStatus): Scenario {
  const scenario = SCENARIOS.find((candidate) => candidate.id === id);
  if (!scenario) throw new Error(`Неизвестное состояние: ${id}`);
  return scenario;
}
