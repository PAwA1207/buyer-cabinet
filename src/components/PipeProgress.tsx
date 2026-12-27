import type { CSSProperties } from 'react';
import type { StageView } from '../domain/orderView';

/** Шкала этапов в виде трубопровода: участок заполняется по мере выполнения этапа. */
export function PipeProgress({ stages }: { stages: StageView[] }) {
  return (
    <ol className="pipe" aria-label="Этапы обработки заявки">
      {stages.map((stage) => (
        <li
          key={stage.title}
          className={`pipe__stage pipe__stage--${stage.state}`}
          style={{ '--fill': stage.fill } as CSSProperties}
          aria-current={stage.state === 'current' ? 'step' : undefined}
        >
          <span className="pipe__segment" aria-hidden="true" />
          <span className="pipe__text">
            <span className="pipe__title">{stage.title}</span>
            <span className="pipe__caption">{stage.caption}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
