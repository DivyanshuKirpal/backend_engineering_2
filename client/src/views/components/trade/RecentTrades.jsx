// RecentTrades (section 5; board Trade, the TAPE panel): price, amount and
// time of each print, newest first, the price coloured by the taker's side.
// The side is also written out for screen readers, so colour isn't the only clue.
// Rows are keyed by the trade's id, and memoised: when a new print arrives on
// top, the rows below it keep their elements and don't render again.

import { memo } from 'react';
import { sameFields } from '../../sameFields.js';

const TradeRow = memo(function TradeRow({ r }) {
  return (
    <tr>
      <td className={`tape-price t-mono tone-${r.tone}`}><span className="sr-only">{`${r.side}: `}</span>{r.price}</td>
      <td className="tape-qty t-mono">{r.qty}</td>
      <td className="tape-time t-mono">{r.time}</td>
    </tr>
  );
}, (before, after) => sameFields(before.r, after.r));

/** vm: { status, rows: [{ key, price, qty, time, tone, side }] }. `base` names the amount column. */
export function RecentTrades({ vm, base, onRetry }) {
  if (vm.status === 'error') {
    return <div className="tape-state"><p>The trades didn&apos;t load.</p><button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>Try again</button></div>;
  }
  if (vm.status === 'loading') return <div className="tape-state" role="status"><span className="spinner" aria-hidden="true" />Loading trades…</div>;
  if (vm.status === 'empty') return <div className="tape-state"><p>No trades yet.</p></div>;
  return (
    <table className="tape">
      <caption className="sr-only">Recent trades, newest first</caption>
      <colgroup><col /><col className="tape-col-qty" /><col className="tape-col-time" /></colgroup>
      <thead className="sr-only">
        <tr>
          <th scope="col">Price</th>
          <th scope="col">{`Amount (${base})`}</th>
          <th scope="col">Time</th>
        </tr>
      </thead>
      <tbody>{vm.rows.map((r) => <TradeRow key={r.key} r={r} />)}</tbody>
    </table>
  );
}
