import { isScenarioId, SCENARIOS } from '../domain/scenarios';
import type { ProcessingStatus } from '../domain/status';

interface Props {
  current: ProcessingStatus;
  onSelect: (id: ProcessingStatus) => void;
}

/** Инструмент проверяющего, а не часть кабинета: намеренно выглядит иначе. */
export function DemoBar({ current, onSelect }: Props) {
  const index = SCENARIOS.findIndex(({ id }) => id === current);
  const previous = SCENARIOS[index - 1];
  const following = SCENARIOS[index + 1];

  return (
    <div className="demo-bar" role="region" aria-label="Демонстрация состояний">
      <div className="demo-bar__inner">
        <label htmlFor="demo-state">
          <span className="demo-bar__long">Демо: состояние заявки</span>
          <span className="demo-bar__short">Демо</span>
        </label>
        <select
          id="demo-state"
          value={current}
          onChange={({ target }) => isScenarioId(target.value) && onSelect(target.value)}
        >
          {SCENARIOS.map(({ id, label }, position) => (
            <option key={id} value={id}>
              {position + 1}. {label}
            </option>
          ))}
        </select>
        <button
          type="button"
          aria-label="Предыдущее состояние"
          disabled={!previous}
          onClick={() => previous && onSelect(previous.id)}
        >
          ←
        </button>
        <button
          type="button"
          aria-label="Следующее состояние"
          disabled={!following}
          onClick={() => following && onSelect(following.id)}
        >
          →
        </button>
      </div>
    </div>
  );
}
