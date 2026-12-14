// AdminMarketsPage (section 5): every market's fees and limits, with editing,
// halt and resume, and the form for a new market. Not drawn yet: built from
// the admin pages' panels and the Fees table.

import { createPortal } from 'react-dom';
import { useOutletContext } from 'react-router';
import { createAdminMarketsPresenter } from '../../../presenters/admin/markets.presenter.js';
import { usePresenter } from '../../../presenters/shared/usePresenter.js';
import { MarketAdminTable, MarketFormModal } from '../../components/admin/MarketAdmin.jsx';
import { ErrorState, Skeleton } from '../../components/ui/EmptyState.jsx';
import { Checkbox } from '../../components/ui/Field.jsx';
import { Icon } from '../../components/ui/Icon.jsx';
import { ConfirmDialog } from '../../components/ui/Overlay.jsx';

export const styles = ['/styles/pages/admin.css'];
export const title = () => 'Markets';

function Topbar({ vm, actions }) {
  return (
    <>
      <h1 className="admin-title">Markets</h1>
      {vm.subtitle ? <p className="admin-subtitle">{vm.subtitle}</p> : null}
      <button type="button" className="btn btn-secondary btn-sm admin-topbar-action" onClick={actions.startCreate}><Icon name="plus" size={12} />New market</button>
    </>
  );
}

function Body({ vm, actions }) {
  if (vm.status === 'error') return <ErrorState title="The markets didn't load" body="Check the connection and try again." onRetry={actions.retry} />;
  if (vm.status !== 'ready') return <Skeleton lines={5} label="Loading markets" />;
  return (
    <>
      <section className="panel" aria-label="Markets">
        <div className="table-wrap"><MarketAdminTable rows={vm.rows} startEdit={actions.startEdit} askHalt={actions.askHalt} askResume={actions.askResume} /></div>
      </section>
      <div className="wd-explain market-admin-notes">
        <section className="panel wd-card">
          <h2>Halt and resume</h2>
          <p>A halt stops new orders and pulls the market maker&apos;s ladder; orders on the book can still be cancelled, or cancelled all at once. Tick and step change only while halted with no open orders.</p>
        </section>
        <section className="panel wd-card market-create-note">
          <h2>{vm.create.title}</h2>
          <p>{vm.create.body}</p>
        </section>
      </div>
      <p className="undesigned-note">Not drawn yet: built from the admin pages&apos; panels and the Fees table.</p>
    </>
  );
}

export default function AdminMarketsPage() {
  const { vm, actions } = usePresenter(createAdminMarketsPresenter);
  const { topbar } = useOutletContext();
  return (
    <>
      {createPortal(<Topbar vm={vm} actions={actions} />, topbar)}
      <div className="admin-page markets-admin-page">
        <Body vm={vm} actions={actions} />
        {vm.form ? <MarketFormModal form={vm.form} setField={actions.setField} submitForm={actions.submitForm} closeForm={actions.closeForm} /> : null}
        {vm.confirm
          ? (
            <ConfirmDialog
              title={vm.confirm.title}
              titleId="market-confirm-title"
              body={vm.confirm.body}
              confirmLabel={vm.confirm.confirmLabel}
              cancelLabel={vm.confirm.cancelLabel}
              tone={vm.confirm.tone}
              busy={vm.confirm.busy}
              onConfirm={actions.runConfirm}
              onCancel={actions.cancelConfirm}
            >
              {vm.confirm.kind === 'halt'
                ? <Checkbox id="halt-cancel-orders" label={vm.confirm.cancelOrdersLabel} checked={vm.confirm.cancelOrders} onChange={actions.setCancelOrders} />
                : null}
            </ConfirmDialog>
          )
          : null}
      </div>
    </>
  );
}
