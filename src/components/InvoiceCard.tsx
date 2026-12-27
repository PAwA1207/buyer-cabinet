import { formatMoney, positions } from '../domain/format';
import type { Order } from '../domain/order';
import type { OrderView } from '../domain/orderView';
import { DownloadInvoice } from './DownloadInvoice';

interface Props {
  view: OrderView;
  invoice: Order['invoice'];
}

const paymentLabel = ({ payment, invoiceStage }: OrderView): string => {
  if (payment === 'paid') return 'Оплачено';
  if (invoiceStage === 'none') return 'Счёта ещё нет';
  return invoiceStage === 'final' ? 'Ждёт оплаты' : 'Не оплачено';
};

function invoiceNote({ payment, invoiceStage, offeredCount, totalCount }: OrderView): string {
  if (payment === 'paid') return 'Оплата получена полностью.';
  if (invoiceStage === 'final') return 'Сумма окончательная. Статус изменится, когда поступит оплата.';
  return `Счёт предварительный: в нём ${positions(offeredCount)} из ${totalCount}. Не оплачивайте его, пока не согласуете состав.`;
}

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
          <p className="muted">Сумма и счёт появятся, когда подберём первые товары.</p>
        </>
      ) : (
        <>
          <p className="invoice__total">{formatMoney(totalKopecks)}</p>
          <p className="invoice__scope">
            {totalIsFinal ? `Итог за ${positions(offeredCount)}` : `Пока за ${offeredCount} из ${positions(totalCount)}`}
          </p>
          {!totalIsFinal && (
            <p className="invoice__may-change">
              Итог может вырасти: когда подберём последнюю позицию, прибавим её стоимость.
            </p>
          )}
          {/* Когда скачать счёт — главное действие, кнопка уже есть в блоке статуса. */}
          {!view.actions.includes('downloadInvoice') && <DownloadInvoice invoice={invoice} />}
          <p className="muted invoice__note">
            № {invoice.number}. {invoiceNote(view)}
          </p>
        </>
      )}
    </section>
  );
}
