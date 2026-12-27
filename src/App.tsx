import { OrderPage } from './components/OrderPage';
import { useOrder } from './useOrder';

export function App() {
  const { state, retry } = useOrder();

  if (state.phase === 'ready') return <OrderPage order={state.order} />;

  return (
    <main className="page page--message">
      {state.phase === 'loading' ? (
        <p role="status">Загружаем заявку…</p>
      ) : (
        <div role="alert">
          <h1>Не получилось открыть заявку</h1>
          <p>Проверьте соединение и попробуйте ещё раз. Данные заявки не потеряны.</p>
          <p className="muted">{state.message}</p>
          <button className="button button--primary" type="button" onClick={retry}>
            Загрузить снова
          </button>
        </div>
      )}
    </main>
  );
}
