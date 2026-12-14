// OrdersPage (section 5; board Orders · detail drawer open): Open, History and
// Trades tabs (?tab=) across every market, the market and side filters,
// Cancel all with a confirmation, and the order drawer (?order=). The
// presenter gets the address's query when it's made, and each later change.

import { useCallback, useState } from 'react';
import { useLocation } from 'react-router';
import { createOrdersPresenter } from '../../../presenters/orders/orders.presenter.js';
import { usePresenter } from '../../../presenters/shared/usePresenter.js';
import { OrderDetailDrawer } from '../../components/orders/OrderDetailDrawer.jsx';
import { OrderFilters } from '../../components/orders/OrderFilters.jsx';
import { OpenOrdersTable, OrderHistoryTable, TradeHistoryTable } from '../../components/orders/OrderTables.jsx';
import { ErrorState, Skeleton } from '../../components/ui/EmptyState.jsx';
import { ConfirmDialog } from '../../components/ui/Overlay.jsx';
import { Tabs } from '../../components/ui/Tabs.jsx';
import { useQueryChange } from '../../useQueryChange.js';

export const styles = ['/styles/components/orders.css', '/styles/pages/orders.css'];
export const title = () => 'Orders';

const queryOf = (search) => Object.fromEntries(new URLSearchParams(search));

function Foot({ text, hasMore, loadingMore, onMore }) {
  return (
    <div className="orders-foot">
      <p>{text}</p>
      {hasMore ? <button type="button" className="btn btn-secondary" disabled={loadingMore} onClick={onMore}>{loadingMore ? 'Loading…' : 'Load older'}</button> : null}
    </div>
  );
}

function Body({ vm, actions }) {
  const data = vm.open ?? vm.history ?? vm.trades;
  if (data.status === 'error') return <ErrorState title="Your orders didn't load" body="Check the connection and try again." onRetry={actions.retry} />;
  if (data.status !== 'ready') return <Skeleton lines={6} label="Loading your orders" />;
  if (vm.open) return <div className="table-wrap"><OpenOrdersTable list={vm.open} onCancel={actions.cancel} /></div>;
  const history = Boolean(vm.history);
  return (
    <>
      <div className="table-wrap">{history ? <OrderHistoryTable list={vm.history} /> : <TradeHistoryTable list={vm.trades} />}</div>
      <Foot
        text={history ? 'Filled, cancelled and rejected orders, newest first.' : 'Every fill of your orders, newest first. A fee is charged on what you receive.'}
        hasMore={data.hasMore}
        loadingMore={data.loadingMore}
        onMore={actions.loadMore}
      />
    </>
  );
}

export default function OrdersPage() {
  const { search } = useLocation();
  const [first] = useState(() => queryOf(search));
  const { vm, actions } = usePresenter(createOrdersPresenter, [first]);
  const sync = useCallback((next) => actions.sync(queryOf(next)), [actions]);
  useQueryChange(search, sync);
  return (
    <div className="container page orders-page">
      <div className="page-head">
        <h1 className="t-title">Orders</h1>
        <p>Every order you&apos;ve placed, across all four markets.</p>
      </div>
      <div className="orders-tools">
        <Tabs items={vm.tabs} onSelect={actions.setTab} label="Orders" />
        <div className="orders-actions">
          <OrderFilters filters={vm.filters} onMarket={actions.setMarket} onSide={actions.setSide} />
          {vm.cancelAll
            ? <button type="button" className="btn btn-quiet cancel-all" disabled={vm.cancelAll.disabled} onClick={actions.askCancelAll}>Cancel all</button>
            : null}
        </div>
      </div>
      <section className="panel orders-panel" id="orders-panel" role="tabpanel" aria-label={vm.tabs.find((t) => t.current).label}>
        <Body vm={vm} actions={actions} />
      </section>
      {vm.open
        ? <p className="orders-note">Pending means the API has accepted the order and the matching engine hasn&apos;t queued it yet. It usually takes a fraction of a second.</p>
        : <p className="undesigned-note orders-note">Not drawn yet: this tab&apos;s table follows the Open tab.</p>}
      {vm.drawer
        ? <OrderDetailDrawer d={vm.drawer} onClose={actions.closeDrawer} onCancel={() => actions.cancel(vm.drawer.key)} onRetry={actions.retryDrawer} />
        : null}
      {vm.confirm
        ? (
          <ConfirmDialog
            title={vm.confirm.title}
            titleId="cancel-all-title"
            body={vm.confirm.body}
            confirmLabel={vm.confirm.confirmLabel}
            cancelLabel={vm.confirm.cancelLabel}
            tone="danger"
            busy={vm.confirm.busy}
            onConfirm={actions.confirmCancelAll}
            onCancel={actions.dismissCancelAll}
          />
        )
        : null}
    </div>
  );
}
