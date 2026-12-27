import { useRef } from 'react';
import type { Order } from '../domain/order';
import { buildOrderView } from '../domain/orderView';
import { getScenario } from '../domain/scenarios';
import { canTransition, deriveProcessing, type ProcessingStatus } from '../domain/status';
import { useScenario } from '../useScenario';
import { DemoBar } from './DemoBar';
import { InvoiceCard } from './InvoiceCard';
import { ItemsTable } from './ItemsTable';
import { PayerDetails } from './PayerDetails';
import { StatusCard } from './StatusCard';

export function OrderPage({ order }: { order: Order }) {
  const [scenarioId, selectScenario] = useScenario(deriveProcessing(order));
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const scenario = getScenario(scenarioId);
  const view = buildOrderView(order, scenario);

  /** Действие покупателя: проверяем допустимость перехода и возвращаем взгляд к статусу. */
  const moveTo = (next: ProcessingStatus) => {
    if (!canTransition(scenarioId, next, scenario.payment)) return;
    selectScenario(next);
    headlineRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  };

  return (
    <>
      <DemoBar current={scenarioId} onSelect={selectScenario} />
      <header className="site-header">
        <div className="site-header__inner">
          <span className="brand">
            <img src="./favicon.svg" alt="" width="28" height="28" />
            Кабинет покупателя
          </span>
          <span className="site-header__payer">{order.payer.name}</span>
        </div>
      </header>
      <main className="page">
        <h1 className="order-number">Заявка №&nbsp;{order.number}</h1>
        <div className="overview">
          <StatusCard view={view} invoice={order.invoice} headlineRef={headlineRef} onMove={moveTo} />
          <InvoiceCard view={view} invoice={order.invoice} />
        </div>
        <ItemsTable view={view} />
        <PayerDetails payer={order.payer} />
      </main>
      <footer className="site-footer">Учебный прототип. Реквизиты и счёт вымышленные, оплачивать их нельзя.</footer>
    </>
  );
}
