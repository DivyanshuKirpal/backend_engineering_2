// OrderBook and OrderBookRow (section 5; section 7, Price ladder): prices in
// one cream column down the middle, asks red above and bids green below, size
// bars growing outward, a double rule holding the last price and the spread.
// Your resting amount gets an ink tag in the opposite column. With onPick,
// each price is a button that copies it into the order ticket. The roles are
// spelled out, so the trade page can lay the table out as a flexible ladder
// (asks held to the middle, bids from it) without losing table semantics.
// Rows are keyed by their price, so a level keeps its row as the book moves,
// and memoised (F10): a level whose size, bar and tag didn't change doesn't
// render again when the book next updates.

import { memo } from 'react';
import { cx } from '../../cx.js';
import { sameFields } from '../../sameFields.js';

function Tag({ text }) {
  return text ? <span className="ladder-tag">{text}</span> : null;
}

const Row = memo(function Row({ r, onPick }) {
  const size = (
    <span className="ladder-size">
      <span className="ladder-bar" style={{ width: `${r.bar}%` }} aria-hidden="true" />
      <span className="ladder-size-text t-mono">{r.size}</span>
    </span>
  );
  const price = onPick
    ? (
      <button type="button" className="ladder-pick t-mono" aria-label={`${r.side === 'ask' ? 'Ask' : 'Bid'} ${r.price}, ${r.size} available. Use this price.`} onClick={() => onPick(r.pick)}>
        {r.price}
      </button>
    )
    : <span className="ladder-price-text t-mono">{r.price}</span>;
  return (
    <tr role="row" className={cx('ladder-row', `ladder-row-${r.side}`, { 'ladder-mine': r.mine })}>
      <td role="cell" className="ladder-bid">{r.side === 'bid' ? size : <Tag text={r.mine} />}</td>
      <td role="cell" className="ladder-price">{price}</td>
      <td role="cell" className="ladder-ask">{r.side === 'ask' ? size : <Tag text={r.mine} />}</td>
    </tr>
  );
}, (before, after) => before.onPick === after.onPick && sameFields(before.r, after.r));

/**
 * vm: { asks, bids, middle: { last, arrow, direction, spread: { value, ticks } } }.
 * `caption` names the table for screen readers.
 */
export function OrderBook({ vm, onPick = null, caption, className = '' }) {
  const m = vm.middle;
  return (
    <table className={cx('ladder', className)} role="table">
      <caption className="sr-only">{caption}</caption>
      <thead role="rowgroup">
        <tr role="row">
          <th scope="col" role="columnheader" className="ladder-bid">Bid size</th>
          <th scope="col" role="columnheader" className="ladder-price">Price</th>
          <th scope="col" role="columnheader" className="ladder-ask">Ask size</th>
        </tr>
      </thead>
      <tbody role="rowgroup" className="ladder-asks">
        {vm.asks.map((r) => <Row key={r.key} r={r} onPick={onPick} />)}
      </tbody>
      <tbody role="rowgroup" className="ladder-middle">
        <tr role="row">
          <td role="cell" className="ladder-bid ladder-last-label">
            {'Last '}
            <span className={`ladder-arrow tone-${m.direction}`} aria-label={m.direction === 'up' ? 'up' : 'down'}>{m.arrow}</span>
          </td>
          <td role="cell" className="ladder-price ladder-last t-mono">{m.last}</td>
          <td role="cell" className="ladder-ask ladder-spread">
            {m.spread
              ? (
                <>
                  {'Spread '}
                  <span className="ladder-spread-value t-mono">{m.spread.value}</span>
                  {m.spread.ticks ? ` · ${m.spread.ticks}` : ''}
                </>
              )
              : 'No spread'}
          </td>
        </tr>
      </tbody>
      <tbody role="rowgroup" className="ladder-bids">
        {vm.bids.map((r) => <Row key={r.key} r={r} onPick={onPick} />)}
      </tbody>
    </table>
  );
}
