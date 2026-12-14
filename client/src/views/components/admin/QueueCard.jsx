// QueueCard (section 5; board Admin · Dashboard): how many are waiting, the
// first three, oldest first, with how long each has waited (the oldest in
// brass), and a way to the full queue.

import { cx } from '../../cx.js';

/** q: { title, count, href, rows: [{ key, name, detail, mono, waited, oldest }], empty } */
export function QueueCard({ q, id }) {
  return (
    <section className="panel queue-card" aria-labelledby={`${id}-title`}>
      <div className="queue-head">
        <h2 className="queue-title" id={`${id}-title`}>{q.title}</h2>
        <span className="queue-count">{q.count}</span>
      </div>
      {q.rows.length
        ? (
          <ul className="plain queue-list">
            {q.rows.map((r) => (
              <li key={r.key} className="queue-row">
                <span className="queue-name">{r.name}</span>
                <span className={cx('queue-detail', { 't-mono': r.mono })}>{r.detail}</span>
                <span className={cx('queue-wait t-mono', { 'queue-wait-oldest': r.oldest })}><span className="sr-only">{'waited '}</span>{r.waited}</span>
              </li>
            ))}
          </ul>
        )
        : <p className="queue-empty">{q.empty}</p>}
      <div className="queue-foot"><a className="btn btn-primary" href={q.href}>Review the queue</a></div>
    </section>
  );
}
