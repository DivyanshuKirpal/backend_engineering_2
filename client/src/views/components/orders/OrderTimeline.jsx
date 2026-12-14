// OrderTimeline (section 5; section 7, Order lifecycle): placed, on the book,
// each fill, then waiting, filled or cancelled. A solid dot is a step done, a
// half dot a part fill, a hollow dot where the order waits now; the rule
// turns dotted on the way to "now".

import { cx } from '../../cx.js';

/** items: [{ key, time, title, body, state: 'done' | 'part' | 'now' | 'stopped' }] */
export function OrderTimeline({ items, label = 'Order lifecycle' }) {
  return (
    <ol className="timeline" aria-label={label}>
      {items.map((item, i) => (
        <li key={item.key} className={cx('timeline-item', `timeline-${item.state}`, { 'timeline-to-now': items[i + 1]?.state === 'now' })}>
          <span className="timeline-dot" aria-hidden="true" />
          <span className="timeline-time t-mono">{item.time}</span>
          <p className="timeline-text"><strong>{item.title}</strong>{' '}{item.body}</p>
        </li>
      ))}
    </ol>
  );
}
