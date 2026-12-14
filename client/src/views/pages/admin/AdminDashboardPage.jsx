// AdminDashboardPage (section 5; board Admin · Dashboard): six numbers, the
// traded volume of the last fourteen days, and the KYC and withdrawal queues.
// The title goes into AdminLayout's top bar, through a portal into the slot
// the layout gives in the outlet context.

import { createPortal } from 'react-dom';
import { useOutletContext } from 'react-router';
import { createAdminDashboardPresenter } from '../../../presenters/admin/dashboard.presenter.js';
import { usePresenter } from '../../../presenters/shared/usePresenter.js';
import { QueueCard } from '../../components/admin/QueueCard.jsx';
import { StatCard } from '../../components/admin/StatCard.jsx';
import { VolumeBarChart } from '../../components/charts/VolumeBarChart.jsx';
import { ErrorState, Skeleton } from '../../components/ui/EmptyState.jsx';

export const styles = ['/styles/pages/admin.css'];
export const title = () => 'Dashboard';

function Topbar({ vm }) {
  return <><h1 className="admin-title">Dashboard</h1>{vm.updated ? <p className="admin-subtitle">{vm.updated}</p> : null}</>;
}

function DashboardView({ vm, actions }) {
  if (vm.status === 'error') return <ErrorState title="The dashboard didn't load" body="Check the connection and try again." onRetry={actions.retry} />;
  if (vm.status !== 'ready') return <Skeleton lines={8} label="Loading the dashboard" />;
  return (
    <div className="admin-page dashboard-page">
      <div className="stat-grid">{vm.cards.map((c) => <StatCard key={c.key} c={c} />)}</div>
      <VolumeBarChart v={vm.volume} onView={actions.setView} />
      <div className="queue-grid">
        <QueueCard q={vm.queues[0]} id="kyc-queue" />
        <QueueCard q={vm.queues[1]} id="withdrawal-queue" />
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  const { vm, actions } = usePresenter(createAdminDashboardPresenter);
  const { topbar } = useOutletContext();
  return <>{createPortal(<Topbar vm={vm} />, topbar)}<DashboardView vm={vm} actions={actions} /></>;
}
