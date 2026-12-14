// AdminSystemPage (section 5; board Admin · System): the stack's health,
// refreshed every 5 seconds, and the engine market by market.

import { createPortal } from 'react-dom';
import { useOutletContext } from 'react-router';
import { createAdminSystemPresenter } from '../../../presenters/admin/system.presenter.js';
import { usePresenter } from '../../../presenters/shared/usePresenter.js';
import { EngineStatusCard, HealthGrid } from '../../components/admin/SystemHealth.jsx';
import { ErrorState, Skeleton } from '../../components/ui/EmptyState.jsx';
import { Icon } from '../../components/ui/Icon.jsx';

export const styles = ['/styles/pages/admin.css'];
export const title = () => 'System';

function Topbar({ vm, actions }) {
  return (
    <>
      <h1 className="admin-title">System</h1>
      {vm.checked ? <p className="admin-subtitle" aria-live="off">{vm.checked}</p> : null}
      <button type="button" className="btn btn-secondary btn-sm admin-topbar-action" onClick={actions.openGrafana}>Open Grafana<Icon name="external" size={12} /></button>
    </>
  );
}

function SystemView({ vm, actions }) {
  if (vm.status === 'error') return <ErrorState title="The health check didn't load" body="Check the connection and try again." onRetry={actions.retry} />;
  if (vm.status !== 'ready') return <Skeleton lines={8} label="Checking the system" />;
  return (
    <div className="admin-page system-page">
      <HealthGrid cards={vm.cards} />
      <EngineStatusCard rows={vm.markets} />
    </div>
  );
}

export default function AdminSystemPage() {
  const { vm, actions } = usePresenter(createAdminSystemPresenter);
  const { topbar } = useOutletContext();
  return <>{createPortal(<Topbar vm={vm} actions={actions} />, topbar)}<SystemView vm={vm} actions={actions} /></>;
}
