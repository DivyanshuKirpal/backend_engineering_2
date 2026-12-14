// AdminUsersPage (section 5; board Admin · Users): search and filter people,
// ten to a page, each with a link to their page.

import { createPortal } from 'react-dom';
import { useOutletContext } from 'react-router';
import { createAdminUsersPresenter } from '../../../presenters/admin/users.presenter.js';
import { usePresenter } from '../../../presenters/shared/usePresenter.js';
import { UserFilters, UserTable } from '../../components/admin/UserTable.jsx';
import { ErrorState, Skeleton } from '../../components/ui/EmptyState.jsx';
import { Pagination } from '../../components/ui/Pagination.jsx';

export const styles = ['/styles/pages/admin.css'];
export const title = () => 'Users';

function Topbar({ vm }) {
  return <><h1 className="admin-title">Users</h1>{vm.subtitle ? <p className="admin-subtitle">{vm.subtitle}</p> : null}</>;
}

function Body({ vm, actions }) {
  if (vm.status === 'error') return <ErrorState title="The people didn't load" body="Check the connection and try again." onRetry={actions.retry} />;
  if (vm.status !== 'ready') return <Skeleton lines={10} label="Loading people" />;
  return (
    <>
      <div className="table-wrap"><UserTable rows={vm.rows} empty={vm.empty} /></div>
      <div className="list-foot">
        <p>{vm.summary}</p>
        <Pagination pages={vm.pagination.pages} current={vm.pagination.current} onPage={actions.setPage} label="Pages of people" />
      </div>
    </>
  );
}

export default function AdminUsersPage() {
  const { vm, actions } = usePresenter(createAdminUsersPresenter);
  const { topbar } = useOutletContext();
  return (
    <>
      {createPortal(<Topbar vm={vm} />, topbar)}
      <div className="admin-page users-page">
        <UserFilters f={vm.filters} setSearch={actions.setSearch} setRole={actions.setRole} setStatus={actions.setStatus} />
        <section className="panel users-panel" aria-label="People"><Body vm={vm} actions={actions} /></section>
      </div>
    </>
  );
}
