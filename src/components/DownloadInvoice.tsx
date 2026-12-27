import { assetUrl } from '../api/orderApi';
import type { Order } from '../domain/order';

interface Props {
  invoice: Order['invoice'];
  primary?: boolean;
}

export function DownloadInvoice({ invoice, primary = false }: Props) {
  return (
    <a
      className={`button ${primary ? 'button--primary' : 'button--secondary'}`}
      href={assetUrl(invoice.url)}
      download={`Счёт ${invoice.number}.pdf`}
    >
      Скачать счёт, PDF
    </a>
  );
}
