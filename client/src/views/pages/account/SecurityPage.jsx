// SecurityPage (section 5; board Account · Security): two-factor, changing
// the password, the signed-in devices and recent activity.

import { createSecurityPresenter } from '../../../presenters/account/security.presenter.js';
import { usePresenter } from '../../../presenters/shared/usePresenter.js';
import { ActivityTable } from '../../components/account/ActivityTable.jsx';
import { ChangePasswordForm } from '../../components/account/ChangePasswordForm.jsx';
import { SessionList } from '../../components/account/SessionList.jsx';
import { TwoFactorCard } from '../../components/account/TwoFactorCard.jsx';
import { TwoFactorSetupModal } from '../../components/account/TwoFactorSetupModal.jsx';
import { Skeleton } from '../../components/ui/EmptyState.jsx';
import { Panel } from '../../components/ui/Panel.jsx';

export const styles = ['/styles/pages/account.css'];
export const title = () => 'Security';

export default function SecurityPage() {
  const { vm, actions } = usePresenter(createSecurityPresenter);
  if (vm.status !== 'ready') {
    return <div className="account-page security-page"><h1 className="t-title">Security</h1><Skeleton lines={8} label="Loading" /></div>;
  }
  return (
    <div className="account-page security-page">
      <h1 className="t-title">Security</h1>
      <TwoFactorCard tf={vm.twoFactor} openTwoFactor={actions.openTwoFactor} />
      {vm.password
        ? <ChangePasswordForm pw={vm.password} actions={actions} />
        : <Panel label="Change password" labelId="change-password-label"><p className="panel-note">You sign in with Google, so there&apos;s no password here to change.</p></Panel>}
      <SessionList devices={vm.devices} signOut={actions.signOut} signOutOthers={actions.signOutOthers} retryDevices={actions.retryDevices} />
      <ActivityTable activity={vm.activity} loadMoreActivity={actions.loadMoreActivity} retryActivity={actions.retryActivity} />
      {vm.dialog ? <TwoFactorSetupModal d={vm.dialog} actions={actions} /> : null}
    </div>
  );
}
