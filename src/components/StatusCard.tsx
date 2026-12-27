import type { RefObject } from 'react';
import { positions } from '../domain/format';
import type { Order } from '../domain/order';
import type { OrderView } from '../domain/orderView';
import type { ProcessingStatus } from '../domain/status';
import { DownloadInvoice } from './DownloadInvoice';
import { Progress } from './Progress';

interface Props {
  view: OrderView;
  invoice: Order['invoice'];
  headlineRef: RefObject<HTMLHeadingElement | null>;
  onMove: (next: ProcessingStatus) => void;
}

export function StatusCard({ view, invoice, headlineRef, onMove }: Props) {
  return (
    <section className="card status" aria-labelledby="status-headline">
      <div aria-live="polite">
        <h2 id="status-headline" className="status__headline" ref={headlineRef} tabIndex={-1}>
          {view.headline}
        </h2>
        <p className="status__description">{view.description}</p>
      </div>

      <Progress stages={view.stages} />

      <div className={view.required ? 'todo todo--required' : 'todo'}>
        <div>
          <p className="todo__text">{view.required ?? 'От вас сейчас ничего не требуется'}</p>
          {view.next && <p className="muted">{view.next}</p>}
        </div>
        {view.actions.length > 0 && (
          <div className="todo__actions">
            {view.actions.map((action) => {
              switch (action) {
                case 'proceed':
                  return (
                    <button key={action} type="button" className="button button--quiet" onClick={() => onMove('approval')}>
                      Оформить {positions(view.offeredCount)} сейчас
                    </button>
                  );
                case 'approve':
                  return (
                    <button key={action} type="button" className="button button--primary" onClick={() => onMove('approved')}>
                      Согласовать {positions(view.offeredCount)}
                    </button>
                  );
                case 'keepSearching':
                  return (
                    <button key={action} type="button" className="button button--secondary" onClick={() => onMove('matching')}>
                      Подождать подбор
                    </button>
                  );
                case 'downloadInvoice':
                  return <DownloadInvoice key={action} invoice={invoice} primary />;
              }
            })}
          </div>
        )}
      </div>
    </section>
  );
}
