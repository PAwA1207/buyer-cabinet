import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { shortEta, formatMoney, positions } from './format';
import { findOrderProblems, type Order } from './order';
import { buildOrderView } from './orderView';
import { getScenario, SCENARIOS } from './scenarios';
import { canTransition, deriveProcessing } from './status';

const order = JSON.parse(readFileSync('public/data/order.json', 'utf8')) as Order;
const view = (id: Parameters<typeof getScenario>[0]) => buildOrderView(order, getScenario(id));

describe('данные заявки', () => {
  it('суммы сходятся, итог 131 786 ₽', () => {
    expect(findOrderProblems(order)).toEqual([]);
    expect(order.totalKopecks).toBe(13_178_600);
  });

  it('расхождение суммы обнаруживается', () => {
    expect(findOrderProblems({ ...order, totalKopecks: 1 })).toHaveLength(1);
  });

  it('исходная заявка находится на подборе', () => {
    expect(deriveProcessing(order)).toBe('matching');
  });
});

describe('представление для покупателя', () => {
  it('во всех состояниях после начала подбора итог совпадает со счётом', () => {
    for (const { id } of SCENARIOS.filter((scenario) => scenario.id !== 'received')) {
      expect(view(id).totalKopecks).toBe(order.totalKopecks);
      expect(view(id).offeredCount).toBe(9);
    }
  });

  it('до подбора итога нет, а не ноль', () => {
    expect(view('received').totalKopecks).toBeNull();
    expect(view('received').invoiceStage).toBe('none');
  });

  it('позиция 10 ожидает подбора, а после согласования не входит в заказ', () => {
    expect(view('matching').lines[9]?.kind).toBe('waiting');
    expect(view('matching').totalIsFinal).toBe(false);
    expect(view('approved').lines[9]?.kind).toBe('excluded');
    expect(view('approved').totalIsFinal).toBe(true);
  });

  it('действие требуется только при согласовании и оплате', () => {
    const waiting = SCENARIOS.filter(({ id }) => view(id).required).map(({ id }) => id);
    expect(waiting).toEqual(['approval', 'approved']);
  });

  it('все сроки в заявке отсчитываются от оплаты, как сказано в заголовке колонки', () => {
    const etas = order.items.flatMap(({ shippingEta }) => shippingEta ?? []);
    expect(etas.every((eta) => eta.endsWith(' после оплаты'))).toBe(true);
  });

  it('частичная отгрузка отмечает 7 позиций из 9', () => {
    const shipped = view('partiallyShipped').lines.filter(
      (line) => line.kind === 'offered' && line.shipment === 'shipped',
    );
    expect(shipped).toHaveLength(7);
  });
});

describe('переходы', () => {
  it('отгрузка невозможна без оплаты', () => {
    expect(canTransition('approved', 'preparing', 'unpaid')).toBe(false);
    expect(canTransition('approved', 'preparing', 'paid')).toBe(true);
  });

  it('с согласования можно вернуться к подбору', () => {
    expect(canTransition('approval', 'matching', 'unpaid')).toBe(true);
    expect(canTransition('shipped', 'matching', 'paid')).toBe(false);
  });
});

describe('форматирование', () => {
  it('деньги, склонения и сроки', () => {
    expect(formatMoney(13_178_600).replace(/\s/g, ' ')).toBe('131 786 ₽');
    expect(formatMoney(150).replace(/\s/g, ' ')).toBe('1,50 ₽');
    expect([1, 3, 10].map(positions)).toEqual(['1\u00a0позиция', '3\u00a0позиции', '10\u00a0позиций']);
    expect(shortEta('5-7 рабочих дней после оплаты')).toBe('5–7\u00a0рабочих дней');
    expect(shortEta('по запросу')).toBe('по запросу');
  });
});
