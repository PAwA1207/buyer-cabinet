import { findOrderProblems, type Order } from '../domain/order';

/** Путь относительно места публикации: "/materials/x.pdf" → "./materials/x.pdf". */
export const assetUrl = (path: string): string =>
  import.meta.env.BASE_URL + path.replace(/^\//, '');

/**
 * Единственная точка доступа к данным. Сейчас это статический JSON;
 * при появлении бэкенда меняется только адрес запроса.
 */
export async function fetchOrder(signal?: AbortSignal): Promise<Order> {
  const response = await fetch(assetUrl('data/order.json'), { signal });
  if (!response.ok) throw new Error(`Не удалось загрузить заявку: HTTP ${response.status}`);

  const order = (await response.json()) as Order;
  const problems = findOrderProblems(order);
  if (problems.length > 0) throw new Error(problems.join('; '));
  return order;
}
