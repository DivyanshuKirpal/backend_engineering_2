// OrderDetailDrawer (section 5; board Orders · detail drawer open): what the
// order is and how much has filled, its average, proceeds, fee and what it
// still locks, the client order id, its lifecycle, the ledger lines it wrote,
// and cancelling the rest while it is open.

import { ErrorState, Skeleton } from '../ui/EmptyState.jsx';
import { Drawer } from '../ui/Overlay.jsx';
import { LedgerTable } from '../wallet/LedgerTable.jsx';
import { OrderTimeline } from './OrderTimeline.jsx';

/** The filled share as a bar; the label beside it says the same in words. */
function FillBar({ value }) {
  return (
    <div className="fill-bar" aria-hidden="true">
      {value > 0 ? <span className="fill-bar-done" style={{ '--fill': value / 100 }} /> : null}
      {value < 100 ? <span className="fill-bar-rest" /> : null}
    </div>
  );
}

function Body({ d, onCancel, onRetry }) {
  if (d.status === 'error') {
    return <div className="drawer-section"><ErrorState title="This order didn't load" body="Check the connection and try again." onRetry={onRetry} /></div>;
  }
  if (d.status !== 'ready') return <div className="drawer-section"><Skeleton lines={8} label="Loading the order" /></div>;
  return (
    <>
      <section className="drawer-section order-summary" aria-label="Summary">
        <p className="order-kind"><strong className={`tone-${d.kind.tone}`}>{d.kind.label}</strong>{d.context}</p>
        <p className="order-headline">{d.headline}</p>
        <div className="order-progress">
          <FillBar value={d.progress.value} />
          <span className="order-progress-label">{d.progress.label}</span>
        </div>
      </section>
      <section className="drawer-section order-facts-section" aria-label="Fills and fees">
        <dl className="order-facts">
          {d.facts.map((f) => <div key={f.key} className="order-fact"><dt>{f.label}</dt><dd className="t-mono">{f.value}</dd></div>)}
          <div className="order-fact order-fact-wide"><dt>Client order id</dt><dd className="t-mono order-client-id">{d.clientOrderId}</dd></div>
        </dl>
      </section>
      <section className="drawer-section order-lifecycle" aria-labelledby="order-lifecycle-label">
        <h3 className="panel-label" id="order-lifecycle-label">Lifecycle</h3>
        <OrderTimeline items={d.timeline} label={`Lifecycle of order ${d.id}`} />
      </section>
      <section className="drawer-section order-ledger" aria-labelledby="order-ledger-label">
        <h3 className="panel-label" id="order-ledger-label">Ledger entries</h3>
        <LedgerTable rows={d.ledger} caption={`Ledger entries for order ${d.id}`} heads={['Entry', 'Asset', 'Free', 'Locked']} />
      </section>
      {d.cancel
        ? (
          <div className="drawer-section order-cancel">
            <button type="button" className="btn btn-danger-outline btn-block" disabled={d.cancel.busy} onClick={onCancel}>{d.cancel.label}</button>
            <p>{d.cancel.note}</p>
          </div>
        )
        : null}
    </>
  );
}

/** d: the orders presenter's drawer vm. */
export function OrderDetailDrawer({ d, onClose, onCancel, onRetry }) {
  return (
    <Drawer
      title="Order"
      titleId="order-drawer-title"
      labelExtra={<>{' '}<span className="order-drawer-id t-mono">{d.id}</span></>}
      onClose={onClose}
      className="order-drawer"
      closeLabel="Close the order"
    >
      <Body d={d} onCancel={onCancel} onRetry={onRetry} />
    </Drawer>
  );
}
