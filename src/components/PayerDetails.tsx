import type { Order } from '../domain/order';

export function PayerDetails({ payer }: { payer: Order['payer'] }) {
  const rows = [
    ['Организация', payer.name],
    ['ИНН', payer.inn],
    ['КПП', payer.kpp],
    ['Адрес', payer.address],
    ['Почта', payer.email],
  ] as const;

  return (
    <section className="card payer" aria-labelledby="payer-title">
      <h2 id="payer-title">Покупатель и плательщик</h2>
      <dl>
        {rows.map(([term, value]) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
