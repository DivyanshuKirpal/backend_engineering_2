// OpenOrdersTable, OrderHistoryTable and TradeHistoryTable (section 5): one
// row per order or fill across every market. An order id links to its
// drawer, and the row the drawer shows carries an ink bar.

import { cx } from '../../cx.js';
import { EmptyState } from '../ui/EmptyState.jsx';
import { StatusMarker } from '../ui/StatusMarker.jsx';

/** [label, class] per column; a null label is a column only screen readers name. */
function Head({ columns }) {
  return (
    <thead>
      <tr>
        {columns.map(([label, cls]) => <th key={cls} scope="col" className={cls}>{label ?? <span className="sr-only">Actions</span>}</th>)}
      </tr>
    </thead>
  );
}

function EmptyRow({ span, empty }) {
  const action = empty.action ? <a className="btn btn-secondary btn-sm" href={empty.action.href}>{empty.action.label}</a> : null;
  return (
    <tr>
      <td colSpan={span} className="table-empty"><EmptyState {...empty} action={action} className="orders-empty" /></td>
    </tr>
  );
}

function OrderLink({ r, what = 'order' }) {
  const id = r.id ?? r.order;
  if (!r.href) return <span className="order-link t-mono">{id}</span>;
  return <a className="link order-link t-mono" href={r.href} aria-label={`Open ${what} ${id}`} aria-current={r.current ? 'true' : undefined}>{id}</a>;
}

const SideType = ({ r }) => <><strong className={`side-word tone-${r.tone}`}>{r.side}</strong>{` · ${r.type}`}</>;

const OPEN_COLUMNS = [
  ['Placed', 'col-placed'], ['Order', 'col-order'], ['Market', 'col-market'], ['Side · type', 'col-side'],
  ['Price', 'num col-price'], ['Amount', 'num col-amount'], ['Filled', 'num col-filled'], ['Total · USDT', 'num col-total'],
  ['Status', 'col-status'], [null, 'col-actions'],
];

/**
 * list: { rows, empty }. onCancel(id) cancels one order. `readOnly` (Admin ·
 * User) drops the Cancel column; rows without an href show the id as text.
 */
export function OpenOrdersTable({ list, onCancel, readOnly = false, caption = 'Your open orders, newest first' }) {
  const columns = readOnly ? OPEN_COLUMNS.slice(0, -1) : OPEN_COLUMNS;
  return (
    <table className="table orders-table orders-open">
      <caption className="sr-only">{caption}</caption>
      <Head columns={columns} />
      <tbody>
        {list.rows.length
          ? list.rows.map((r) => (
            <tr key={r.key} className={cx({ current: r.current }) || undefined}>
              <td className="t-mono col-placed">{r.placed}</td>
              <td className="col-order"><OrderLink r={r} /></td>
              <td className="col-market">{r.market}</td>
              <td className="col-side"><SideType r={r} /></td>
              <td className="num t-mono">{r.price}</td>
              <td className="num t-mono">{r.amount}</td>
              <td className="num t-mono">{r.filled}</td>
              <td className="num t-mono">{r.total}</td>
              <td className="col-status"><StatusMarker status={r.status} /></td>
              {readOnly ? null : (
                <td className="num col-actions">
                  <button
                    type="button"
                    className="btn btn-quiet btn-sm"
                    disabled={r.cancelling}
                    aria-label={r.cancelling ? `Cancelling order ${r.id}` : `Cancel order ${r.id}`}
                    onClick={() => onCancel(r.key)}
                  >
                    {r.cancelling ? 'Cancelling…' : 'Cancel'}
                  </button>
                </td>
              )}
            </tr>
          ))
          : <EmptyRow span={columns.length} empty={list.empty} />}
      </tbody>
    </table>
  );
}

const HISTORY_COLUMNS = [
  ['Placed', 'col-placed'], ['Order', 'col-order'], ['Market', 'col-market'], ['Side · type', 'col-side'],
  ['Price', 'num col-price'], ['Amount', 'num col-amount'], ['Filled', 'num col-filled-qty'], ['Average', 'num col-avg'],
  ['Total · USDT', 'num col-total'], ['Status', 'col-status'],
];

/** list: { rows, empty }. A cancelled or rejected order shows why under its status. */
export function OrderHistoryTable({ list }) {
  return (
    <table className="table orders-table orders-history">
      <caption className="sr-only">Your closed orders, newest first</caption>
      <Head columns={HISTORY_COLUMNS} />
      <tbody>
        {list.rows.length
          ? list.rows.map((r) => (
            <tr key={r.key} className={cx({ current: r.current }) || undefined}>
              <td className="t-mono col-placed">{r.placed}</td>
              <td className="col-order"><OrderLink r={r} /></td>
              <td className="col-market">{r.market}</td>
              <td className="col-side"><SideType r={r} /></td>
              <td className="num t-mono">{r.price}</td>
              <td className="num t-mono">{r.amount}</td>
              <td className="num t-mono">{r.filled}</td>
              <td className="num t-mono">{r.avg}</td>
              <td className="num t-mono">{r.total}</td>
              <td className="col-status"><StatusMarker status={r.status} />{r.reason ? <span className="order-reason">{r.reason}</span> : null}</td>
            </tr>
          ))
          : <EmptyRow span={HISTORY_COLUMNS.length} empty={list.empty} />}
      </tbody>
    </table>
  );
}

const TRADE_COLUMNS = [
  ['Time', 'col-placed'], ['Order', 'col-order'], ['Market', 'col-market'], ['Side', 'col-side'], ['Role', 'col-role'],
  ['Price', 'num col-price'], ['Amount', 'num col-amount'], ['Total · USDT', 'num col-total'], ['Fee', 'num col-fee'],
];

/** list: { rows, empty }: your fills, each with the order it filled. */
export function TradeHistoryTable({ list }) {
  return (
    <table className="table orders-table orders-trades">
      <caption className="sr-only">Your trades, newest first</caption>
      <Head columns={TRADE_COLUMNS} />
      <tbody>
        {list.rows.length
          ? list.rows.map((r) => (
            <tr key={r.key} className={cx({ current: r.current }) || undefined}>
              <td className="t-mono col-placed">{r.time}</td>
              <td className="col-order"><OrderLink r={r} /></td>
              <td className="col-market">{r.market}</td>
              <td className="col-side"><strong className={`side-word tone-${r.tone}`}>{r.side}</strong></td>
              <td className="col-role">{r.role}</td>
              <td className="num t-mono">{r.price}</td>
              <td className="num t-mono">{r.amount}</td>
              <td className="num t-mono">{r.total}</td>
              <td className="num t-mono">{r.fee}</td>
            </tr>
          ))
          : <EmptyRow span={TRADE_COLUMNS.length} empty={list.empty} />}
      </tbody>
    </table>
  );
}
