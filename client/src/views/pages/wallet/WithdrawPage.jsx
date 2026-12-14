// WithdrawPage (section 5; board Withdraw): the form, or the way to KYC until
// it is approved; beside it the identity check, pending withdrawals (each with
// Cancel) and the fees and minimums. ?asset= picks the asset: the presenter
// gets the first one when it's made, and each later change.

import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { usePresenter } from '../../../presenters/shared/usePresenter.js';
import { createWithdrawPresenter } from '../../../presenters/wallet/withdraw.presenter.js';
import { KycStatusCard } from '../../components/account/KycStatusCard.jsx';
import { ErrorState, Skeleton } from '../../components/ui/EmptyState.jsx';
import { ConfirmDialog } from '../../components/ui/Overlay.jsx';
import { FeesTable, RecentTransactions } from '../../components/wallet/FundsParts.jsx';
import { KycRequiredNotice } from '../../components/wallet/KycRequiredNotice.jsx';
import { WithdrawForm } from '../../components/wallet/WithdrawForm.jsx';
import { useQueryChange } from '../../useQueryChange.js';

export const styles = ['/styles/pages/funds.css'];
export const title = () => 'Withdraw';

const withdrawFor = (asset) => createWithdrawPresenter({ asset });

function Main({ vm, actions }) {
  if (vm.status === 'error') return <ErrorState title="This page didn't load" body="The asset list is missing." onRetry={() => window.location.reload()} />;
  if (vm.status !== 'ready') return <Skeleton lines={6} label="Loading" />;
  // Each pending withdrawal in the side list gets its Cancel button
  const pending = vm.pending.status === 'ready'
    ? {
      ...vm.pending,
      rows: vm.pending.rows.map((r) => ({
        ...r,
        action: <button type="button" className="link" disabled={r.cancelling} onClick={() => actions.cancelPending(r.key)}>{r.cancelling ? 'Cancelling…' : 'Cancel'}</button>,
      })),
    }
    : vm.pending;
  return (
    <div className="funds-grid">
      <section className="panel funds-card" aria-label="Withdrawal">
        {vm.approved ? <WithdrawForm vm={vm} actions={actions} /> : <div className="funds-section"><KycRequiredNotice vm={vm.kycNotice} /></div>}
      </section>
      <div className="funds-side">
        {vm.kycCard ? <KycStatusCard vm={vm.kycCard} /> : null}
        <RecentTransactions
          id="pending-withdrawals"
          title="Pending withdrawals"
          href="/wallet/history?tab=withdrawals"
          list={pending}
          empty="Nothing waiting for review. Requests show here until an admin decides."
        />
        <FeesTable id="withdraw-fees" title="Fees and minimums" rows={vm.fees} />
      </div>
      {vm.confirm
        ? (
          <ConfirmDialog
            title={vm.confirm.title}
            titleId="withdraw-confirm-title"
            body={vm.confirm.body}
            confirmLabel="Request withdrawal"
            cancelLabel="Go back"
            busy={vm.confirm.busy}
            onConfirm={actions.confirm}
            onCancel={actions.cancelConfirm}
          />
        )
        : null}
    </div>
  );
}

export default function WithdrawPage() {
  const [query] = useSearchParams();
  const asset = query.get('asset') ?? undefined;
  const [first] = useState(asset);
  const { vm, actions } = usePresenter(withdrawFor, [first]);
  useQueryChange(asset, actions.syncAsset);
  return (
    <div className="container page funds-page">
      <nav className="crumbs" aria-label="Breadcrumb">
        <a className="link" href="/wallet">Wallet</a>
        <span className="crumbs-sep" aria-hidden="true">/</span>
        <span aria-current="page">Withdraw</span>
      </nav>
      <div className="page-head">
        <h1 className="t-title">Withdraw</h1>
        <p>Send demo funds to another simulated address. An admin approves every withdrawal before it leaves.</p>
      </div>
      <Main vm={vm} actions={actions} />
    </div>
  );
}
