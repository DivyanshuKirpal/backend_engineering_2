// AdminUserDetailPage (section 5): one person's account, their money and
// their open orders, with freeze and role changes. Not drawn yet: built from
// the admin pages' panels and the shared tables. Once the person has loaded,
// the window's title names them.

import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useOutletContext, useParams } from 'react-router';
import { createAdminUserDetailPresenter } from '../../../presenters/admin/userDetail.presenter.js';
import { usePresenter } from '../../../presenters/shared/usePresenter.js';
import { RejectReasonModal } from '../../components/admin/RejectReasonModal.jsx';
import { UserActionsPanel, UserBalancesTable, UserProfileCard } from '../../components/admin/UserDetail.jsx';
import { OpenOrdersTable } from '../../components/orders/OrderTables.jsx';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/EmptyState.jsx';
import { Icon } from '../../components/ui/Icon.jsx';
import { ConfirmDialog } from '../../components/ui/Overlay.jsx';
import { Panel } from '../../components/ui/Panel.jsx';
import { AccountTransactionTable } from '../../components/wallet/TransactionTable.jsx';

export const styles = ['/styles/pages/admin.css'];
export const title = () => 'User';

const detailFor = (id) => createAdminUserDetailPresenter({ id });

function Topbar({ vm }) {
  if (vm.status !== 'ready') return <h1 className="admin-title">User</h1>;
  return <><h1 className="admin-title">{vm.title}</h1><p className="admin-subtitle">{vm.subtitle}</p></>;
}

function Body({ vm, actions }) {
  if (vm.status === 'missing') {
    return (
      <section className="panel">
        <EmptyState
          title="There's no one with that id"
          body="They may never have existed, or the link is mistyped. Bot accounts have no page."
          action={<a className="btn btn-secondary btn-sm" href="/admin/users">Back to users</a>}
          className="user-missing"
        />
      </section>
    );
  }
  if (vm.status === 'error') return <ErrorState title="This person didn't load" body="Check the connection and try again." onRetry={actions.retry} />;
  if (vm.status !== 'ready') return <Skeleton lines={8} label="Loading this person" />;
  return (
    <>
      <div className="user-detail-top">
        <UserProfileCard p={vm.profile} />
        <UserActionsPanel a={vm.actions} startStatusChange={actions.startStatusChange} setRole={actions.setRole} askRoleChange={actions.askRoleChange} />
      </div>
      <Panel label="Balances" labelId="user-balances-title" className="user-section" flush>
        <div className="table-wrap"><UserBalancesTable b={vm.balances} /></div>
      </Panel>
      <Panel label={vm.openOrders.label} labelId="user-orders-title" className="user-section" flush>
        {vm.openOrders.rows.length
          ? <div className="table-wrap"><OpenOrdersTable list={vm.openOrders} readOnly caption="Their open orders, newest first" /></div>
          : <EmptyState {...vm.openOrders.empty} className="orders-empty" />}
      </Panel>
      <Panel label="Deposits and withdrawals" labelId="user-transactions-title" className="user-section" flush>
        <div className="table-wrap"><AccountTransactionTable list={vm.transactions} /></div>
      </Panel>
      <p className="undesigned-note">Not drawn yet: built from the admin pages&apos; panels and the shared tables.</p>
    </>
  );
}

export default function AdminUserDetailPage() {
  const { id } = useParams();
  const { vm, actions } = usePresenter(detailFor, [id]);
  const { topbar } = useOutletContext();
  const named = vm.status === 'ready' ? vm.title : null;
  useEffect(() => {
    if (named) document.title = `${named} · Users · Orichal`;
  }, [named]);
  return (
    <>
      {createPortal(<Topbar vm={vm} />, topbar)}
      <div className="admin-page user-detail">
        <a className="link user-back" href="/admin/users"><Icon name="chevron-left" size={14} />All users</a>
        <Body vm={vm} actions={actions} />
        {vm.reasonDialog
          ? <RejectReasonModal r={vm.reasonDialog} onInput={actions.setReason} onConfirm={actions.confirmStatusChange} onCancel={actions.cancelStatusChange} />
          : null}
        {vm.roleDialog
          ? (
            <ConfirmDialog
              title={vm.roleDialog.title}
              titleId="role-title"
              body={vm.roleDialog.body}
              confirmLabel={vm.roleDialog.confirmLabel}
              cancelLabel="Not now"
              busy={vm.roleDialog.busy}
              onConfirm={actions.confirmRoleChange}
              onCancel={actions.cancelRoleChange}
            />
          )
          : null}
      </div>
    </>
  );
}
