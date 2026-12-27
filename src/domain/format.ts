const whole = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
const withKopecks = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Деньги хранятся в копейках целым числом, в рубли переводятся только при выводе. */
export function formatMoney(kopecks: number): string {
  const format = kopecks % 100 === 0 ? whole : withKopecks;
  return `${format.format(kopecks / 100)}\u00a0₽`;
}

const rules = new Intl.PluralRules('ru-RU');

/** plural(2, 'позиция', 'позиции', 'позиций') → «позиции» */
export function plural(count: number, one: string, few: string, many: string): string {
  const rule = rules.select(count);
  if (rule === 'one') return one;
  return rule === 'few' ? few : many;
}

export const positions = (count: number): string =>
  `${count}\u00a0${plural(count, 'позиция', 'позиции', 'позиций')}`;

/** «2-3 рабочих дня» → «2–3 рабочих дня» с неразрывной связкой. */
export const formatEta = (eta: string): string =>
  eta.replace(/(\d)-(\d+) /, '$1–$2\u00a0');
