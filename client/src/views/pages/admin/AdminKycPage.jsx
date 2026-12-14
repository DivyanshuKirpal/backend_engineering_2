// AdminKycPage (section 5; board Admin · KYC review): Pending, Approved and
// Rejected in the topbar, the list on the left and the open application on
// the right, approved or rejected with a reason.

import { createPortal } from 'react-dom';
import { useOutletContext } from 'react-router';
import { createAdminKycPresenter } from '../../../presenters/admin/kyc.presenter.js';
import { usePresenter } from '../../../presenters/shared/usePresenter.js';
import { KycQueueTable, KycReviewPanel } from '../../components/admin/KycReview.jsx';
import { RejectReasonModal } from '../../components/admin/RejectReasonModal.jsx';
import { ErrorState, Skeleton } from '../../components/ui/EmptyState.jsx';
import { Pagination } from '../../components/ui/Pagination.jsx';
import { Tabs } from '../../components/ui/Tabs.jsx';

export const styles = ['/styles/pages/admin.css'];
export const title = () => 'KYC review';

const REASONS = ['Photo too blurry', 'Name doesn\'t match the document', 'Document has expired'];

function Topbar({ vm, actions }) {
  return <><h1 className="admin-title">KYC review</h1><Tabs items={vm.tabs} onSelect={actions.setTab} label="Applications" className="admin-tabs" /></>;
}

function List({ vm, actions }) {
  if (vm.status === 'error') return <ErrorState title="The applications didn't load" body="Check the connection and try again." onRetry={actions.retry} />;
  if (vm.status !== 'ready') return <Skeleton lines={7} label="Loading applications" />;
  return (
    <>
      <div className="table-wrap"><KycQueueTable vm={vm} open={actions.open} /></div>
      {vm.pagination.pages > 1
        ? (
          <div className="list-foot">
            <p />
            <Pagination pages={vm.pagination.pages} current={vm.pagination.current} onPage={actions.setPage} label="Pages of applications" />
          </div>
        )
        : null}
    </>
  );
}

export default function AdminKycPage() {
  const { vm, actions } = usePresenter(createAdminKycPresenter);
  const { topbar } = useOutletContext();
  return (
    <>
      {createPortal(<Topbar vm={vm} actions={actions} />, topbar)}
      <div className="admin-page kyc-page">
        <section className="panel kyc-list" id="kyc-list" role="tabpanel" aria-labelledby="kyc-list-label">
          <div className="panel-head"><h2 className="panel-label" id="kyc-list-label">{vm.heading}</h2></div>
          <List vm={vm} actions={actions} />
        </section>
        {vm.review
          ? <KycReviewPanel r={vm.review} actions={actions} />
          : <section className="panel kyc-review kyc-review-empty"><p>{vm.status === 'ready' ? 'Pick an application to review it.' : null}</p></section>}
        {vm.reject
          ? (
            <RejectReasonModal
              r={{ ...vm.reject, title: `Reject ${vm.review?.name ?? 'this application'}?`, hint: 'They see this reason and can send their details again.', suggestions: REASONS }}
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
