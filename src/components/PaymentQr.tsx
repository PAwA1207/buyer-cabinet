import { encode } from 'uqr';

interface Props {
  invoiceNumber: string;
  totalKopecks: number;
}

/**
 * Учебный QR-код. Для настоящего (ГОСТ Р 56042, строка «ST00012|Name=…|PersonalAcc=…|BIC=…»)
 * нужны банковские реквизиты, а в исходных данных их нет, поэтому внутри обычный текст.
 */
export function PaymentQr({ invoiceNumber, totalKopecks }: Props) {
  const rubles = (totalKopecks / 100).toFixed(2).replace('.', ',');
  const text = `Учебный счёт ${invoiceNumber}, сумма ${rubles} руб. Оплатить нельзя: реквизиты вымышленные.`;
  const { data, size } = encode(text, { ecc: 'M', border: 3 });
  const path = data
    .flatMap((row, y) => row.map((filled, x) => (filled ? `M${x} ${y}h1v1h-1z` : '')))
    .join('');

  return (
    <div className="qr">
      {/* Всегда чёрный на белом: инвертированный код читают не все сканеры. */}
      <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`QR-код для оплаты счёта ${invoiceNumber}, учебный`} shapeRendering="crispEdges">
        <rect width={size} height={size} fill="#fff" />
        <path d={path} fill="#000" />
      </svg>
      <p>
        <strong>Оплата по QR</strong>
        <span className="muted">Код учебный, деньги по нему не спишутся.</span>
      </p>
    </div>
  );
}
