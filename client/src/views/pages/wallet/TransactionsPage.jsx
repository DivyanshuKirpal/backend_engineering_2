// TransactionsPage (section 5; board History · Ledger tab): Deposits,
// Withdrawals and Ledger tabs (?tab=), the ledger's asset and entry filters,
// and "Load older entries". The presenter gets ?tab=, ?asset= and ?group=
// when it's made, and each later change of tab.

import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { usePresenter } from '../../../presenters/shared/usePresenter.js';
import { createTransactionsPresenter } from '../../../presenters/wallet/transactions.presenter.js';
import { ErrorState, Skeleton } from '../../components/ui/EmptyState.jsx';
import { Select } from '../../components/ui/Field.jsx';
import { Tabs } from '../../components/ui/Tabs.jsx';
import { LedgerHistoryTable } from '../../components/wallet/LedgerTable.jsx';
import { TransactionTable } from '../../components/wallet/TransactionTable.jsx';
import { useQueryChange } from '../../useQueryChange.js';

export const styles = ['/styles/pages/history.css'];
export const title = () => 'History';

const historyFor = (tab, asset, group) => createTransactionsPresenter({ tab, asset, group });

function Foot({ text, hasMore, loadingMore, onMore, label }) {
  return (
    <div className="history-foot">
      <p>{text}</p>
      {hasMore ? <button type="button" className="btn btn-secondary btn-md" disabled={loadingMore} onClick={onMore}>{loadingMore ? 'Loading…' : label}</button> : null}
    </div>
  );
}

function Body({ vm, actions }) {
  const data = vm.ledger ?? vm.list;
  if (data.status === 'error') return <ErrorState title="This list didn't load" body="Check the connection and try again." onRetry={actions.retry} />;
  if (data.status !== 'ready') return <Skeleton lines={8} label="Loading" />;
  if (vm.ledger) {
    return (
      <>
        <div className="table-wrap"><LedgerHistoryTable rows={vm.ledger.rows} empty={vm.ledger.empty} /></div>
        <Foot
          text={`Each row shows your balance right after the change, so any number in your wallet can be traced back to the entries that made it. ${vm.ledger.summary}`}
          hasMore={vm.ledger.hasMore}
          loadingMore={vm.ledger.loadingMore}
          onMore={actions.loadMore}
          label="Load older entries"
        />
      </>
    );
  }
  return (
    <>
      <div className="table-wrap"><TransactionTable list={vm.list} onCancel={actions.cancelWithdrawal} /></div>
      <Foot
        text={vm.list.kind === 'deposits' ? 'Simulated deposits land at once. Card deposits aren\'t part of this build.' : 'An admin approves or rejects each withdrawal; a pending one can still be cancelled.'}
        hasMore={vm.list.hasMore}
        loadingMore={vm.list.loadingMore}
        onMore={actions.loadMore}
        label="Load older"
      />
      <p className="undesigned-note history-note">Not drawn yet: this tab&apos;s table follows the Ledger tab.</p>
    </>
  );
}

export default function TransactionsPage() {
  const [query] = useSearchParams();
  const tab = query.get('tab') ?? undefined;
  const [first] = useState(() => [tab, query.get('asset') ?? undefined, query.get('group') ?? undefined]);
  const { vm, actions } = usePresenter(historyFor, first);
  useQueryChange(tab, actions.syncTab);
  return (
    <div className="container page history-page">
      <nav className="crumbs" aria-label="Breadcrumb">
        <a className="link" href="/wallet">Wallet</a>
        <span className="crumbs-sep" aria-hidden="true">/</span>
        <span aria-current="page">History</span>
      </nav>
      <div className="page-head">
        <h1 className="t-title">History</h1>
        <p>Deposits, withdrawals, and every ledger entry behind your balances.</p>
      </div>
      <div className="history-tools">
        <Tabs items={vm.tabs} onSelect={actions.setTab} label="History" />
        {vm.ledger
          ? (
            <div className="history-filters">
              <Select id="ledger-asset" label="Asset" value={vm.ledger.filters.asset} options={vm.ledger.filters.assetOptions} onChange={actions.setAsset} inline />
              <Select id="ledger-group" label="Entry" value={vm.ledger.filters.group} options={vm.ledger.filters.groupOptions} onChange={actions.setGroup} inline />
            </div>
          )
          : null}
      </div>
      <section className="panel history-panel" id="history-panel" role="tabpanel" aria-label={vm.tabs.find((t) => t.current).label}>
        <Body vm={vm} actions={actions} />
      </section>
    </div>
  );
}
