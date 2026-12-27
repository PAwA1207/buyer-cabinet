import { formatMoney, positions } from '../domain/format';
import type { Order } from '../domain/order';
import type { OrderView } from '../domain/orderView';
import { DownloadInvoice } from './DownloadInvoice';
import { PaymentQr } from './PaymentQr';

interface Props {
  view: OrderView;
  invoice: Order['invoice'];
}

const paymentLabel = ({ payment, invoiceStage }: OrderView): string => {
  if (payment === 'paid') return 'Оплачено';
  if (invoiceStage === 'none') return 'Счёта ещё нет';
  return invoiceStage === 'final' ? 'Ждёт оплаты' : 'Не оплачено';
};

export function InvoiceCard({ view, invoice }: Props) {
  const { totalKopecks, totalIsFinal, offeredCount, totalCount, payment } = view;

  return (
    <section className="card invoice" aria-labelledby="invoice-title">
      <div className="invoice__head">
        <h2 id="invoice-title">Счёт и оплата</h2>
        <span className={`badge badge--${payment}`}>{paymentLabel(view)}</span>
      </div>

      {totalKopecks === null ? (
        <>
          <p className="invoice__empty">Стоимость ещё не рассчитана</p>
          <p className="muted">Счёт появится после подбора товаров.</p>
        </>
      ) : (
        <>
          <p className="invoice__total">{formatMoney(totalKopecks)}</p>
          <p className="invoice__scope">
            {totalIsFinal ? `За ${positions(offeredCount)}` : `За ${offeredCount} из ${positions(totalCount)}`}
          </p>
          {/* Когда скачать счёт — главное действие, кнопка уже есть в блоке статуса. */}
          {!view.actions.includes('downloadInvoice') && <DownloadInvoice invoice={invoice} />}
          {view.invoiceStage === 'final' && payment === 'unpaid' && (
            <PaymentQr invoiceNumber={invoice.number} totalKopecks={totalKopecks} />
          )}
          {!totalIsFinal && (
            <p className="muted invoice__note">
              Счёт предварительный: сумма вырастет, если подберём последнюю позицию. Пока не оплачивайте его.
            </p>
          )}
        </>
      )}
    </section>
  );
}
