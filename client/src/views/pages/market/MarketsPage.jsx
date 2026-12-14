// MarketsPage (section 5; board Markets): the tabs, the search (a controlled
// input) and the sortable table, all from the markets presenter.

import { createMarketsPresenter } from '../../../presenters/market/markets.presenter.js';
import { usePresenter } from '../../../presenters/shared/usePresenter.js';
import { MarketTable } from '../../components/market/MarketTable.jsx';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/EmptyState.jsx';
import { SearchInput } from '../../components/ui/Field.jsx';
import { Tabs } from '../../components/ui/Tabs.jsx';

export const styles = ['/styles/pages/markets.css'];
export const title = () => 'Markets';

function Body({ vm, actions }) {
  if (vm.status === 'error') return <ErrorState title="The markets didn't load" body={vm.error} onRetry={actions.retry} />;
  if (vm.status !== 'ready') return <Skeleton lines={5} label="Loading the markets" />;
  if (vm.empty) {
    return (
      <EmptyState
        title={vm.empty.title}
        body={vm.empty.body}
        action={vm.empty.action ? <a className="btn btn-primary btn-sm" href={vm.empty.action.href}>{vm.empty.action.label}</a> : null}
      />
    );
  }
  return <MarketTable vm={vm} actions={actions} />;
}

export default function MarketsPage() {
  const { vm, actions } = usePresenter(createMarketsPresenter);
  return (
    <div className="container page markets-page">
      <div className="page-head">
        <h1 className="t-title">Markets</h1>
        <p>Four spot markets, all priced in USDT. Prices update live.</p>
      </div>
      <div className="markets-tools">
        <Tabs label="Filter markets" items={vm.tabs} onSelect={actions.setTab} className="markets-tabs" />
        <SearchInput id="market-search" label="Search markets" value={vm.query} placeholder="Search by name or code" onInput={actions.setQuery} />
      </div>
      <section className="panel markets-panel" aria-label="Markets"><Body vm={vm} actions={actions} /></section>
      <div className="markets-foot">
        {vm.footnote ? <p className="markets-note">{vm.footnote}</p> : <span />}
        <a className="link" href="/fees">Fees, tick sizes and minimum orders</a>
      </div>
    </div>
  );
}
