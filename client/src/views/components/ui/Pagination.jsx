// Pagination (section 5; Admin · Users): Previous, numbered pages, Next. On
// a phone the numbers give way to "1 of 6".

import { cx } from '../../cx.js';

export function Pagination({ pages, current, onPage, label = 'Pages' }) {
  if (pages <= 1) return null;
  const numbers = Array.from({ length: pages }, (_, i) => i + 1);
  return (
    <nav className="pagination" aria-label={label}>
      <button type="button" className="page-btn page-step" disabled={current <= 1} onClick={() => onPage(current - 1)}>Previous</button>
      <ul className="plain">
        {numbers.map((n) => (
          <li key={n}>
            <button type="button" className={cx('page-btn', { current: n === current })} aria-current={n === current ? 'page' : undefined} aria-label={`Page ${n}`} onClick={() => onPage(n)}>{String(n)}</button>
          </li>
        ))}
      </ul>
      <span className="page-of" aria-hidden="true">{`${current} of ${pages}`}</span>
      <button type="button" className="page-btn page-step page-next" disabled={current >= pages} onClick={() => onPage(current + 1)}>Next</button>
    </nav>
  );
}
