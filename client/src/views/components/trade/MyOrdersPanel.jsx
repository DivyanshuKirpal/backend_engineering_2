// MyOrdersPanel (section 5; board Trade, YOUR ORDERS; board Trade · phone):
// your open orders as a strip of buttons, the picked one's lifecycle beside the
// ledger entries it wrote, and a cancel button. On a phone it is a short list
// with a link to the Orders page.

import { cx } from '../../cx.js';
import { OrderTimeline } from '../orders/OrderTimeline.jsx';
import { LedgerTable } from '../wallet/LedgerTable.jsx';

function Head() {
  return <div className="panel-head"><h2 className="panel-label" id="my-orders-title">Your orders</h2></div>;
}

function Picked({ picked, actions }) {
  if (picked.status === 'error') {
    return <div className="orders-state"><p>This order didn&apos;t load.</p><button type="button" className="btn btn-secondary btn-sm" onClick={actions.retry}>Try again</button></div>;
  }
  if (picked.status === 'loading') return <div className="orders-state" role="status"><span className="spinner" aria-hidden="true" />Loading the order…</div>;
  return (
    <div className="orders-body">
      <div className="orders-timeline"><OrderTimeline items={picked.timeline} label={`Lifecycle of ${picked.title}`} /></div>
      <div className="orders-ledger">
        <h3 className="panel-label">Ledger entries for this order</h3>
        <LedgerTable rows={picked.ledger} caption={`Ledger entries for ${picked.title}`} />
        <p className="ledger-note">Every balance change writes one of these lines. Your wallet is their sum.</p>
      </div>
    </div>
  );
}

function Desk({ vm, actions }) {
  const picked = vm.picked;
  return (
    <>
      <div className="panel-head orders-head">
        <h2 className="panel-label" id="my-orders-title">Your orders</h2>
        {vm.strip.length
          ? (
            <div className="order-strip" role="group" aria-label="Open orders: pick one to see its lifecycle">
              {vm.strip.map((o) => (
                <button key={o.key} type="button" className={cx('order-chip', { current: o.current })} aria-pressed={String(o.current)} onClick={() => actions.pick(o.key)}>{o.label}</button>
              ))}
            </div>
          )
          : null}
        {picked?.canCancel
          ? (
            <div className="orders-cancel-row">
              <button type="button" className="btn btn-secondary btn-xs orders-cancel" disabled={picked.cancelling} onClick={actions.cancel}>{picked.cancelling ? 'Cancelling…' : 'Cancel this order'}</button>
            </div>
          )
          : null}
      </div>
      {picked ? <Picked picked={picked} actions={actions} /> : <div className="orders-state"><p>{vm.empty}</p></div>}
    </>
  );
}

function Phone({ vm }) {
  return (
    <>
      <div className="panel-head orders-head-phone">
        <h2 className="panel-label" id="my-orders-title">{`Your orders · ${vm.count}`}</h2>
        <a className="link" href="/orders">See all</a>
      </div>
      {vm.rows.length
        ? (
          <ul className="plain orders-list">
            {vm.rows.map((r) => (
              <li key={r.key} className="orders-list-row">
                <span className={`orders-side tone-${r.tone}`}>{r.side}</span>
                <span className="orders-what t-mono">{r.text}</span>
                <span className={`orders-status tone-${r.statusTone}`}>{r.status}</span>
              </li>
            ))}
          </ul>
        )
        : <p className="orders-state">{vm.empty ?? 'No open orders on this market.'}</p>}
    </>
  );
}

function Content({ vm, actions, phone }) {
  if (vm.status === 'guest') {
    return (
      <>
        <Head />
        <div className="orders-state">
          <p>Log in to see your orders, each one&apos;s lifecycle and the ledger lines it wrote.</p>
          <a className="btn btn-secondary btn-sm" href={`/login?next=${encodeURIComponent(vm.next)}`}>Log in</a>
        </div>
      </>
    );
  }
  if (vm.status !== 'ready') {
    return (
      <>
        <Head />
        {vm.status === 'error'
          ? <div className="orders-state"><p>Your orders didn&apos;t load.</p><button type="button" className="btn btn-secondary btn-sm" onClick={actions.retry}>Try again</button></div>
          : <div className="orders-state" role="status"><span className="spinner" aria-hidden="true" />Loading your orders…</div>}
      </>
    );
  }
  return phone ? <Phone vm={vm} /> : <Desk vm={vm} actions={actions} />;
}

/** vm: the my-orders presenter's vm. `phone` picks the short list. */
export function MyOrdersPanel({ vm, actions, phone = false }) {
  return (
    <section className="panel orders-panel" aria-labelledby="my-orders-title">
      <Content vm={vm} actions={actions} phone={phone} />
    </section>
  );
}
