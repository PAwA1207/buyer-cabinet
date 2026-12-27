import type { CSSProperties } from 'react';
import type { StageView } from '../domain/orderView';

const STATE_TEXT: Record<StageView['state'], string> = {
  done: 'пройден',
  current: 'текущий',
  blocked: 'ожидает',
  upcoming: 'впереди',
};

/** Шкала этапов. Кольцо текущего этапа заполнено на долю выполненной работы. */
export function Progress({ stages }: { stages: StageView[] }) {
  const activeIndex = stages.findIndex(({ state }) => state === 'current' || state === 'blocked');
  const active = stages[activeIndex];

  return (
    <div className="progress">
      <ol className="progress__stages" aria-label="Этапы обработки заявки">
        {stages.map(({ title, state, caption, fill }, index) => (
          <li
            key={title}
            className={`stage stage--${state}`}
            style={{ '--fill': fill } as CSSProperties}
            aria-current={state === 'current' ? 'step' : undefined}
          >
            <span className="stage__node" aria-hidden="true">
              {state === 'done' ? (
                <svg viewBox="0 0 16 16" width="16" height="16">
                  <path d="m3.5 8.5 3 3 6-6.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : (
                index + 1
              )}
            </span>
            <span className="stage__text">
              <span className="stage__title">{title}</span>
              <span className="visually-hidden">, {STATE_TEXT[state]}</span>
              {caption && <span className="stage__caption">{caption}</span>}
            </span>
          </li>
        ))}
      </ol>
      {/* На телефоне подписи под каждым этапом не помещаются, остаётся только текущий. */}
      <p className="progress__now" aria-hidden="true">
        {active ? (
          <>
            <strong>{active.title}</strong>
            {active.caption && <span>{active.caption}</span>}
          </>
        ) : (
          <strong>Все этапы пройдены</strong>
        )}
      </p>
    </div>
  );
}
