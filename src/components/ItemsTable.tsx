import type { ReactNode } from 'react';
import { formatEta, formatMoney, positions } from '../domain/format';
import type { LineView, OrderView } from '../domain/orderView';

/*
 * Одна разметка на все экраны: на узких строка таблицы превращается в карточку.
 * CSS display сбрасывает табличную семантику, поэтому роли заданы явно.
 */
export function ItemsTable({ view }: { view: OrderView }) {
  const { lines, offeredCount, totalCount, totalKopecks, totalIsFinal, deliveryGroups } = view;
  const without = lines.filter((line) => line.kind !== 'offered').map((line) => line.item.id);

  return (
    <section className="items" aria-labelledby="items-title">
      <div className="items__head">
        <h2 id="items-title">Товары в заявке</h2>
        {offeredCount > 0 && (
          <p className="muted">
            Названия у поставщика могут отличаться от ваших: Ду и DN — одно и то же обозначение диаметра, 3&nbsp;м и
            3000&nbsp;мм — одна длина.
          </p>
        )}
      </div>

      {deliveryGroups.length > 0 && view.processing !== 'shipped' && (
        <ul className="delivery" aria-label="Сроки отгрузки">
          {deliveryGroups.map(({ eta, ids }) => (
            <li key={eta}>
              <strong>{positions(ids.length)}</strong> — отгрузка {eta}
            </li>
          ))}
        </ul>
      )}

      <div className="table" role="table" aria-labelledby="items-title">
        <div className="table__header" role="row">
          {['№', 'Вы просили', 'Предлагаем', 'Кол-во', 'Цена', 'Сумма', 'Отгрузка'].map((title) => (
            <span key={title} role="columnheader">
              {title}
            </span>
          ))}
        </div>
        {lines.map((line) => (
          <Line key={line.item.id} line={line} />
        ))}
      </div>

      {totalKopecks !== null && (
        <div className="items__total">
          <p>
            {totalIsFinal ? 'Итого' : 'Предварительный итог'} за {positions(offeredCount)}
            {!totalIsFinal && ` из ${totalCount}`}
            {without.length > 0 && (
              <span className="muted">
                {totalIsFinal
                  ? `Позиция ${without.join(', ')} не входит в заказ`
                  : `Позиция ${without.join(', ')} не учтена: цены пока нет`}
              </span>
            )}
          </p>
          <strong>{formatMoney(totalKopecks)}</strong>
        </div>
      )}
    </section>
  );
}

function Line({ line }: { line: LineView }) {
  const { item } = line;
  return (
    <div className={`line line--${line.kind}`} role="row">
      <span className="line__number" role="cell">
        {item.id}
      </span>
      <Cell name="client" label="Вы просили">
        {item.clientName}
      </Cell>
      <Cell name="supplier" label="Предлагаем">
        <Offer line={line} />
      </Cell>
      <Cell name="quantity" label="Кол-во">
        {item.quantity}&nbsp;{item.unit}
      </Cell>
      {line.kind === 'offered' ? (
        <>
          <Cell name="price" label="Цена">
            {formatMoney(line.item.unitPriceKopecks)}
          </Cell>
          <Cell name="sum" label="Сумма">
            {formatMoney(line.item.lineTotalKopecks)}
          </Cell>
          <Cell name="eta" label="Отгрузка">
            {line.shipment === 'shipped' ? (
              <span className="shipped">Отгружено</span>
            ) : line.item.shippingEta ? (
              formatEta(line.item.shippingEta)
            ) : (
              'Срок уточняется'
            )}
          </Cell>
        </>
      ) : (
        <Cell name="no-price" label="Цена и срок">
          {line.kind === 'waiting' ? 'Цена и срок появятся после подбора' : 'Не входит в заказ и сумму'}
        </Cell>
      )}
    </div>
  );
}

function Offer({ line }: { line: LineView }) {
  if (line.kind === 'offered') {
    return (
      <>
        <span className="line__offer">{line.item.supplierName}</span>
        <span className="line__sku">Артикул {line.item.supplierSku}</span>
      </>
    );
  }
  if (line.kind === 'excluded') return <>Оформили заказ без этой позиции</>;
  return line.started ? <span className="searching">Ещё подбираем товар</span> : <span className="muted">В очереди на подбор</span>;
}

function Cell({ name, label, children }: { name: string; label: string; children: ReactNode }) {
  return (
    <div className={`line__${name}`} role="cell" aria-colspan={name === 'no-price' ? 3 : undefined}>
      <span className="line__label" aria-hidden="true">
        {label}
      </span>
      <span className="line__value">{children}</span>
    </div>
  );
}
