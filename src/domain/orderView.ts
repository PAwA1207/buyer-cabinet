import { positions } from './format';
import { isMatched, type MatchedItem, type Order, type OrderItem, type PaymentStatus } from './order';
import type { Scenario } from './scenarios';
import { invoiceStageOf, STAGES, type InvoiceStage, type ProcessingStatus } from './status';

export type LineView =
  | { kind: 'offered'; item: MatchedItem; shipment: 'planned' | 'shipped' }
  /** Предложения пока нет: ждёт очереди или идёт подбор. */
  | { kind: 'waiting'; item: OrderItem; started: boolean }
  /** Покупатель решил оформить заказ без этой позиции. */
  | { kind: 'excluded'; item: OrderItem };

export interface StageView {
  title: string;
  state: 'done' | 'current' | 'blocked' | 'upcoming';
  caption: string;
  /** Доля выполненной работы на этапе, 0–1. */
  fill: number;
}

export type BuyerAction = 'proceed' | 'approve' | 'keepSearching' | 'downloadInvoice';

export interface OrderView {
  processing: ProcessingStatus;
  headline: string;
  description: string;
  /** Следующий шаг. null — заявка завершена. */
  next: string | null;
  /** Что требуется от покупателя. null — ничего. */
  required: string | null;
  actions: BuyerAction[];
  stages: StageView[];
  lines: LineView[];
  offeredCount: number;
  totalCount: number;
  /** null — оценённых позиций ещё нет, показывать «0 ₽» нельзя. */
  totalKopecks: number | null;
  totalIsFinal: boolean;
  payment: PaymentStatus;
  invoiceStage: InvoiceStage;
}

/** Собирает всё, что видит покупатель, из данных заявки и состояния. Чистая функция. */
export function buildOrderView(order: Order, scenario: Scenario): OrderView {
  const processing = scenario.id;
  const invoiceStage = invoiceStageOf(processing);

  const lines = order.items.map((item): LineView => {
    if (processing === 'received') return { kind: 'waiting', item, started: false };
    if (isMatched(item)) {
      return { kind: 'offered', item, shipment: isShipped(item.id, scenario) ? 'shipped' : 'planned' };
    }
    return invoiceStage === 'final'
      ? { kind: 'excluded', item }
      : { kind: 'waiting', item, started: true };
  });

  const offered = lines.flatMap((line) => (line.kind === 'offered' ? [line] : []));
  const missing = lines.filter((line) => line.kind === 'waiting').map((line) => line.item);
  const total = offered.reduce((sum, line) => sum + line.item.lineTotalKopecks, 0);
  const shipped = offered.filter((line) => line.shipment === 'shipped').length;

  return {
    processing,
    ...describe(processing, {
      offered: offered.length,
      all: lines.length,
      shipped,
      missing,
    }),
    stages: buildStages(processing, { offered: offered.length, all: lines.length, shipped }),
    lines,
    offeredCount: offered.length,
    totalCount: lines.length,
    totalKopecks: offered.length > 0 ? total : null,
    totalIsFinal: invoiceStage === 'final',
    payment: scenario.payment,
    invoiceStage,
  };
}

function isShipped(id: number, { shippedItemIds }: Scenario): boolean {
  if (shippedItemIds === 'none') return false;
  return shippedItemIds === 'all' || shippedItemIds.includes(id);
}

interface Facts {
  offered: number;
  all: number;
  shipped: number;
  missing: OrderItem[];
}

type Copy = Pick<OrderView, 'headline' | 'description' | 'next' | 'required' | 'actions'>;

function describe(processing: ProcessingStatus, facts: Facts): Copy {
  const { offered, all, shipped, missing } = facts;
  const missingNames = missing
    .map((item) => `«${item.clientName}», ${item.quantity}\u00a0${item.unit}`)
    .join('; ');

  switch (processing) {
    case 'received':
      return {
        headline: 'Заявка принята',
        description: `Получили ${positions(all)}. Цены и сроки появятся здесь.`,
        next: 'Дальше подберём товары и посчитаем стоимость.',
        required: null,
        actions: [],
      };
    case 'matching':
      return {
        headline: `Подобрали ${offered} из ${positions(all)}`,
        description: `Ещё ищем: ${missingNames}`,
        next: 'Дальше попросим вас проверить состав и цены.',
        required: null,
        actions: ['proceed'],
      };
    case 'approval':
      return {
        headline: 'Проверьте предложение',
        description: `Пока не нашли: ${missingNames} Можно оформить заказ без этой позиции или подождать.`,
        next: 'После согласования счёт можно будет оплатить.',
        required: 'Сверьте товары и согласуйте состав',
        actions: ['approve', 'keepSearching'],
      };
    case 'approved':
      return {
        headline: 'Состав согласован, ждём оплату',
        description: `В заказе ${positions(offered)}. Сумма больше не изменится.`,
        next: 'После оплаты начнём готовить отгрузку.',
        required: 'Скачайте счёт и передайте его в оплату',
        actions: ['downloadInvoice'],
      };
    case 'preparing':
      return {
        headline: 'Готовим товары к отгрузке',
        description: `Оплата получена. Собираем ${positions(offered)}, заказ может уйти частями.`,
        next: 'Отметим в списке каждую отгруженную позицию.',
        required: null,
        actions: [],
      };
    case 'partiallyShipped':
      return {
        headline: `Отгрузили ${shipped} из ${positions(offered)}`,
        description: 'Остальные готовим, у них срок отгрузки дольше.',
        next: 'Дальше отгрузим оставшиеся позиции и закроем заявку.',
        required: null,
        actions: [],
      };
    case 'shipped':
      return {
        headline: 'Заявка выполнена',
        description: `Все ${positions(offered)} отгружены.`,
        next: null,
        required: null,
        actions: [],
      };
  }
}

function buildStages(
  processing: ProcessingStatus,
  { offered, all, shipped }: { offered: number; all: number; shipped: number },
): StageView[] {
  const current: Record<ProcessingStatus, Omit<StageView, 'title'> & { index: number }> = {
    received: { index: 0, state: 'current', caption: 'Передаём на подбор', fill: 0.5 },
    matching: { index: 1, state: 'current', caption: `${offered} из ${all}`, fill: offered / all },
    approval: { index: 2, state: 'current', caption: 'Ждём вас', fill: 0.5 },
    approved: { index: 3, state: 'blocked', caption: 'После оплаты', fill: 0 },
    preparing: { index: 3, state: 'current', caption: 'Собираем заказ', fill: 0.15 },
    partiallyShipped: {
      index: 3,
      state: 'current',
      caption: `${shipped} из ${offered}`,
      fill: offered ? shipped / offered : 0,
    },
    // Индекс за последним этапом: все этапы пройдены.
    shipped: { index: STAGES.length, state: 'done', caption: '', fill: 1 },
  };
  const { index: active, ...activeStage } = current[processing];

  return STAGES.map((title, index) => {
    if (index < active) return { title, state: 'done', caption: '', fill: 1 };
    if (index === active) return { title, ...activeStage };
    return { title, state: 'upcoming', caption: '', fill: 0 };
  });
}
