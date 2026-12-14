// HealthGrid and EngineStatusCard (section 5; board Admin · System): one card
// per part of the stack with its state, and the engine market by market.

import { cx } from '../../cx.js';
import { StatusMarker } from '../ui/StatusMarker.jsx';

/**
 * Body text with { mono } pieces in code type; the board sets a following
 * space wider. A body has one code piece at most, so its text is its key.
 */
function Rich({ parts }) {
  return parts.map((part, i) => (typeof part === 'string'
    ? part
    : <code key={part.mono} className={cx('t-mono', { 'code-spaced': String(parts[i + 1] ?? '').startsWith(' ') })}>{part.mono}</code>));
}

/** cards: the system presenter's cards. */
export function HealthGrid({ cards }) {
  return (
    <div className="health-grid">
      {cards.map((c) => (
        <section key={c.key} className="panel health-card" aria-labelledby={`health-${c.key}`}>
          <div className="health-head">
            <h2 id={`health-${c.key}`}>{c.title}</h2>
            <StatusMarker status={c.state} size="sm" />
          </div>
          <p className="health-body"><Rich parts={c.body} /></p>
          {c.meter
            ? (
              <div className="health-meter">
                <span className="health-bar" aria-hidden="true"><span style={{ width: `${c.meter.value}%` }} /></span>
                <span className="t-mono">{c.meter.label}</span>
              </div>
            )
            : null}
          {c.mono ? <p className="health-mono t-mono">{c.mono}</p> : null}
        </section>
      ))}
    </div>
  );
}

/** rows: the system presenter's market rows. */
export function EngineStatusCard({ rows }) {
  return (
    <section className="panel engine-card" aria-labelledby="engine-title">
      <div className="engine-head">
        <h2 id="engine-title">Engine, market by market</h2>
        <p>One writer per market, one command at a time</p>
      </div>
      <div className="table-wrap">
        <table className="table engine-table">
          <caption className="sr-only">The matching engine, market by market</caption>
          <thead>
            <tr>
              <th scope="col" className="col-market">Market</th>
              <th scope="col" className="col-status">Status</th>
              <th scope="col" className="num col-waiting">Waiting</th>
              <th scope="col" className="col-last">Last command</th>
              <th scope="col" className="num col-levels">Book levels</th>
              <th scope="col" className="col-trade">Last trade</th>
              <th scope="col">Market maker</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key}>
                <th scope="row" className="col-market">{r.market}</th>
                <td><StatusMarker status={r.status} /></td>
                <td className="num t-mono">{r.waiting}</td>
                <td className="t-mono">{r.last}</td>
                <td className="num t-mono">{r.levels}</td>
                <td className="t-mono">{r.lastTrade}</td>
                <td className={cx({ 'engine-quiet': r.makerQuiet }) || undefined}>{r.maker}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="engine-note">{'Prometheus scrapes '}<code className="t-mono">/metrics</code>{' on both API instances and the engine. If the engine stops renewing its lock, a standby rebuilds the books and takes over.'}</p>
    </section>
  );
}
