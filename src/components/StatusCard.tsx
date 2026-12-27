import type { RefObject } from 'react';
import { positions } from '../domain/format';
import type { Order } from '../domain/order';
import type { OrderView } from '../domain/orderView';
import type { ProcessingStatus } from '../domain/status';
import { DownloadInvoice } from './DownloadInvoice';
import { PipeProgress } from './PipeProgress';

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

      <div className={view.required ? 'todo todo--required' : 'todo'}>
        <p className="todo__text">
          {view.required ? (
            <>
              <span className="todo__label">Нужно от вас</span>
              {view.required}
            </>
          ) : (
            'От вас сейчас ничего не требуется'
          )}
        </p>
        {view.actions.length > 0 && (
          <div className="todo__actions">
            {view.actions.map((action) => {
              switch (action) {
                case 'proceed':
                  return (
                    <button key={action} type="button" className="button button--quiet" onClick={() => onMove('approval')}>
                      Не ждать, оформить {positions(view.offeredCount)}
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

      <PipeProgress stages={view.stages} />

      <p className="status__next">
        <strong>Что дальше.</strong> {view.next}
      </p>
    </section>
  );
}
