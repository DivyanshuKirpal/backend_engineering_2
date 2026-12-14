// AdminWithdrawalsPage (section 5; board Admin · Withdrawals): Pending,
// Completed and Rejected in the topbar, the requests in a table, and what
// approving or rejecting writes to the ledger.

import { createPortal } from 'react-dom';
import { useOutletContext } from 'react-router';
import { createAdminWithdrawalsPresenter } from '../../../presenters/admin/withdrawals.presenter.js';
import { usePresenter } from '../../../presenters/shared/usePresenter.js';
import { RejectReasonModal } from '../../components/admin/RejectReasonModal.jsx';
import { WithdrawalQueueTable } from '../../components/admin/WithdrawalQueueTable.jsx';
import { ErrorState, Skeleton } from '../../components/ui/EmptyState.jsx';
import { ConfirmDialog } from '../../components/ui/Overlay.jsx';
import { Pagination } from '../../components/ui/Pagination.jsx';
import { Tabs } from '../../components/ui/Tabs.jsx';

export const styles = ['/styles/pages/admin.css'];
export const title = () => 'Withdrawals';

const REASONS = ['The address looks wrong', 'Unusual for this account', 'Asked by the account holder'];

function Topbar({ vm, actions }) {
  return <><h1 className="admin-title">Withdrawals</h1><Tabs items={vm.tabs} onSelect={actions.setTab} label="Withdrawals" className="admin-tabs" /></>;
}

function Body({ vm, actions }) {
  if (vm.status === 'error') return <ErrorState title="The withdrawals didn't load" body="Check the connection and try again." onRetry={actions.retry} />;
  if (vm.status !== 'ready') return <Skeleton lines={4} label="Loading withdrawals" />;
  return (
    <>
      <div className="table-wrap"><WithdrawalQueueTable vm={vm} askApprove={actions.askApprove} startReject={actions.startReject} /></div>
      <div className="list-foot">
        <p>{vm.summary}</p>
        <Pagination pages={vm.pagination.pages} current={vm.pagination.current} onPage={actions.setPage} label="Pages of withdrawals" />
      </div>
    </>
  );
}

/** What approving and rejecting write, beside the pending queue. */
function Explain() {
  return (
    <div className="wd-explain">
      <section className="panel wd-card">
        <h2 className="tone-buy">Approve</h2>
        <p>{'Completes the transfer, sets a transaction hash and writes '}<code className="t-mono">withdrawal</code>{' and '}<code className="t-mono">withdrawal_fee</code>{' entries to the user\'s ledger.'}</p>
      </section>
      <section className="panel wd-card">
        <h2 className="tone-sell">Reject</h2>
        <p>{'Asks for a reason the user will see, then unlocks the full amount with a '}<code className="t-mono">withdrawal_unlock</code>{' entry.'}</p>
      </section>
    </div>
  );
}

export default function AdminWithdrawalsPage() {
  const { vm, actions } = usePresenter(createAdminWithdrawalsPresenter);
  const { topbar } = useOutletContext();
  return (
    <>
      {createPortal(<Topbar vm={vm} actions={actions} />, topbar)}
      <div className="admin-page withdrawals-page">
        <section className="panel withdrawals-panel" id="withdrawals-list" role="tabpanel" aria-label={vm.tabs.find((t) => t.current).label}>
          <Body vm={vm} actions={actions} />
        </section>
        {vm.tab === 'pending' ? <Explain /> : null}
        {vm.confirm
          ? (
            <ConfirmDialog
              title={vm.confirm.title}
              titleId="approve-title"
              body={vm.confirm.body}
              confirmLabel="Approve"
              cancelLabel="Not yet"
              tone="buy"
              busy={vm.confirm.busy}
              onConfirm={actions.confirmApprove}
              onCancel={actions.cancelApprove}
            />
          )
          : null}
        {vm.reject
          ? (
            <RejectReasonModal
              r={{ ...vm.reject, title: `Reject ${vm.reject.name}'s withdrawal?`, hint: 'They see this reason, and the full amount goes back to their wallet.', suggestions: REASONS }}
              onInput={actions.setReason}
              onConfirm={actions.confirmReject}
              onCancel={actions.cancelReject}
            />
          )
          : null}
      </div>
    </>
  );
}
