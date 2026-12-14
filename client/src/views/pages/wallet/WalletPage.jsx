// WalletPage (section 5; board Wallet).

import { usePresenter } from '../../../presenters/shared/usePresenter.js';
import { createWalletPresenter } from '../../../presenters/wallet/wallet.presenter.js';
import { AllocationBar } from '../../components/charts/AllocationBar.jsx';
import { ErrorState, Skeleton } from '../../components/ui/EmptyState.jsx';
import { AssetBalanceTable } from '../../components/wallet/AssetBalanceTable.jsx';
import { BalanceOverviewCard } from '../../components/wallet/BalanceOverviewCard.jsx';

export const styles = ['/styles/pages/wallet.css'];
export const title = () => 'Wallet';

function Body({ vm, actions }) {
  if (vm.status === 'error') return <ErrorState title="The wallet didn't load" body={vm.error} onRetry={actions.retry} />;
  if (vm.status !== 'ready') return <Skeleton lines={6} label="Loading your balances" />;
  return (
    <>
      <div className="wallet-top">
        <BalanceOverviewCard vm={vm.overview} />
        <AllocationBar vm={vm.allocation} />
      </div>
      <AssetBalanceTable vm={vm} actions={actions} />
    </>
  );
}

export default function WalletPage() {
  const { vm, actions } = usePresenter(createWalletPresenter);
  return (
    <div className="container page wallet-page">
      <div className="page-head wallet-head">
        <div>
          <h1 className="t-title">Wallet</h1>
          <p>Every balance, valued at live prices.</p>
        </div>
        <div className="wallet-head-actions">
          <a className="btn btn-primary btn-md" href="/wallet/deposit">Deposit</a>
          <a className="btn btn-secondary btn-md" href="/wallet/withdraw">Withdraw</a>
          <a className="btn btn-quiet-flat history-btn" href="/wallet/history">History</a>
        </div>
      </div>
      <Body vm={vm} actions={actions} />
    </div>
  );
}
