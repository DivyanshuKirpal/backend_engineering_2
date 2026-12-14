// DepositPage (section 5; board Deposit): the asset and method, the simulated
// address with its QR code, the simulated deposit form, and beside them the
// recent deposits and the most per deposit. ?asset= picks the asset: the
// presenter gets the first one when it's made, and each later change.

import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { usePresenter } from '../../../presenters/shared/usePresenter.js';
import { createDepositPresenter } from '../../../presenters/wallet/deposit.presenter.js';
import { ErrorState, Skeleton } from '../../components/ui/EmptyState.jsx';
import { Tabs } from '../../components/ui/Tabs.jsx';
import { AssetSelect, DepositAddressCard, LimitsTable, RecentTransactions, SimulateDepositForm } from '../../components/wallet/FundsParts.jsx';
import { useQueryChange } from '../../useQueryChange.js';

export const styles = ['/styles/pages/funds.css'];
export const title = () => 'Deposit';

const depositFor = (asset) => createDepositPresenter({ asset });

function CardDeposit() {
  return (
    <div className="funds-section card-deposit">
      <h2 className="funds-title">Card deposit</h2>
      <p>Card deposits aren&apos;t part of this build. Use a simulated deposit instead.</p>
      <p className="undesigned-note">Not built yet: card deposits (Stretch).</p>
    </div>
  );
}

function Main({ vm, actions }) {
  if (vm.status === 'error') return <ErrorState title="This page didn't load" body="The asset list is missing." onRetry={actions.retry} />;
  if (vm.status !== 'ready') return <Skeleton lines={6} label="Loading" />;
  const methods = vm.methods.map((m) => ({ ...m, label: m.note ? <>{m.label}<span className="tab-note">{` · ${m.note}`}</span></> : m.label }));
  return (
    <div className="funds-grid">
      <section className="panel funds-card" aria-label={`Deposit ${vm.code}`}>
        <div className="funds-section funds-pick">
          <AssetSelect id="deposit-asset" label="Asset" value={vm.code} options={vm.options} tile={vm.tile} onChange={actions.pick} />
          <Tabs items={methods} onSelect={actions.setMethod} label="How to deposit" className="deposit-methods" />
        </div>
        {vm.method === 'card' ? <CardDeposit /> : <><DepositAddressCard vm={vm} /><SimulateDepositForm form={vm.form} actions={actions} /></>}
      </section>
      <div className="funds-side">
        <RecentTransactions
          id="recent-deposits"
          title="Recent deposits"
          href="/wallet/history?tab=deposits"
          list={vm.recent}
          empty="No deposits yet."
          note="Your 10,000 USDT sign-up credit is on the ledger, not listed here."
        />
        <LimitsTable id="deposit-limits" title="Most per deposit" cells={vm.limits.map((l) => ({ key: l.key, code: l.code, value: l.limit }))} />
      </div>
    </div>
  );
}

export default function DepositPage() {
  const [query] = useSearchParams();
  const asset = query.get('asset') ?? undefined;
  const [first] = useState(asset);
  const { vm, actions } = usePresenter(depositFor, [first]);
  useQueryChange(asset, actions.syncAsset);
  return (
    <div className="container page funds-page">
      <nav className="crumbs" aria-label="Breadcrumb">
        <a className="link" href="/wallet">Wallet</a>
        <span className="crumbs-sep" aria-hidden="true">/</span>
        <span aria-current="page">Deposit</span>
      </nav>
      <div className="page-head">
        <h1 className="t-title">Deposit</h1>
        <p>Add demo funds to your wallet. Nothing on this page touches a real blockchain.</p>
      </div>
      <Main vm={vm} actions={actions} />
    </div>
  );
}
