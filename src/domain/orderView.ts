import { formatEta, formatMoney, positions } from './format';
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
  /** Заполненность участка шкалы, 0–1. */
  fill: number;
}

export type BuyerAction = 'proceed' | 'approve' | 'keepSearching' | 'downloadInvoice';

export interface OrderView {
  processing: ProcessingStatus;
  headline: string;
  description: string;
  next: string;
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
  deliveryGroups: { eta: string; ids: number[] }[];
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
      total: formatMoney(total),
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
    deliveryGroups: groupByEta(offered.map((line) => line.item)),
  };
}

function isShipped(id: number, { shippedItemIds }: Scenario): boolean {
  if (shippedItemIds === 'none') return false;
  return shippedItemIds === 'all' || shippedItemIds.includes(id);
}

function groupByEta(items: MatchedItem[]): OrderView['deliveryGroups'] {
  const groups = new Map<string, number[]>();
  for (const item of items) {
    const eta = item.shippingEta ? formatEta(item.shippingEta) : 'в срок, который уточняется';
    groups.set(eta, [...(groups.get(eta) ?? []), item.id]);
  }
  return [...groups].map(([eta, ids]) => ({ eta, ids }));
}

interface Facts {
  total: string;
  offered: number;
  all: number;
  shipped: number;
  missing: OrderItem[];
}

type Copy = Pick<OrderView, 'headline' | 'description' | 'next' | 'required' | 'actions'>;

function describe(processing: ProcessingStatus, facts: Facts): Copy {
  const { total, offered, all, shipped, missing } = facts;
  const missingNames = missing
    .map((item) => `«${item.clientName}», ${item.quantity}\u00a0${item.unit}`)
    .join('; ');

  switch (processing) {
    case 'received':
      return {
        headline: 'Заявка принята',
        description: `Получили список, в нём ${positions(all)}. Цены и сроки появятся на этой странице по мере подбора.`,
        next: 'Подберём товары поставщиков и посчитаем стоимость.',
        required: null,
        actions: [],
      };
    case 'matching':
      return {
        headline: `Подобрали ${offered} из ${positions(all)}`,
        description: `Ещё ищем: ${missingNames} По остальным уже есть цены и сроки отгрузки.`,
        next: 'Закончим подбор и попросим вас проверить состав и цены.',
        required: null,
        actions: ['proceed'],
      };
    case 'approval':
      return {
        headline: 'Проверьте предложение',
        description: `Готово ${positions(offered)} на ${total}. Пока нет предложения на ${missingNames} Можно оформить заказ без этой позиции или подождать.`,
        next: 'После согласования зафиксируем состав, и счёт можно будет оплачивать.',
        required: 'Сверьте товары и подтвердите состав заказа',
        actions: ['approve', 'keepSearching'],
      };
    case 'approved':
      return {
        headline: 'Состав согласован, ждём оплату',
        description: `В заказе ${positions(offered)} на ${total}. Состав и сумма зафиксированы.`,
        next: 'Получим оплату и начнём готовить отгрузку. Сроки считаются от оплаты.',
        required: 'Скачайте счёт и передайте его в оплату',
        actions: ['downloadInvoice'],
      };
    case 'preparing':
      return {
        headline: 'Готовим товары к отгрузке',
        description: `Оплата получена. Собираем ${positions(offered)}: сроки различаются, поэтому заказ может уйти частями.`,
        next: 'Отметим в списке каждую отгруженную позицию.',
        required: null,
        actions: [],
      };
    case 'partiallyShipped':
      return {
        headline: `Отгрузили ${shipped} из ${positions(offered)}`,
        description: 'Остальные готовим: у них более долгий срок отгрузки. В списке видно, что уже в пути.',
        next: 'Отгрузим оставшиеся позиции и закроем заявку.',
        required: null,
        actions: [],
      };
    case 'shipped':
      return {
        headline: 'Заявка выполнена',
        description: `Все ${positions(offered)} отгружены. Счёт и состав заказа остаются доступны на этой странице.`,
        next: 'Больше ничего делать не нужно.',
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
    received: { index: 0, state: 'current', caption: 'Сейчас', fill: 0.5 },
    matching: { index: 1, state: 'current', caption: `Сейчас: ${offered} из ${all}`, fill: offered / all },
    approval: { index: 2, state: 'current', caption: 'Сейчас: ждём вас', fill: 0.5 },
    approved: { index: 3, state: 'blocked', caption: 'Начнём после оплаты', fill: 0 },
    preparing: { index: 3, state: 'current', caption: 'Сейчас: собираем', fill: 0.15 },
    partiallyShipped: {
      index: 3,
      state: 'current',
      caption: `Сейчас: ${shipped} из ${offered}`,
      fill: offered ? shipped / offered : 0,
    },
    // Индекс за последним этапом: все участки пройдены.
    shipped: { index: STAGES.length, state: 'done', caption: '', fill: 1 },
  };
  const { index: active, ...activeStage } = current[processing];

  return STAGES.map((title, index) => {
    if (index < active) return { title, state: 'done', caption: 'Готово', fill: 1 };
    if (index === active) return { title, ...activeStage };
    return { title, state: 'upcoming', caption: 'Впереди', fill: 0 };
  });
}
