// ProfilePage (section 5; board Account · Profile): the profile and the
// preferences, each saved on its own.

import { createProfilePresenter } from '../../../presenters/account/profile.presenter.js';
import { usePresenter } from '../../../presenters/shared/usePresenter.js';
import { PreferencesForm } from '../../components/account/PreferencesForm.jsx';
import { ProfileForm } from '../../components/account/ProfileForm.jsx';
import { Skeleton } from '../../components/ui/EmptyState.jsx';

export const styles = ['/styles/pages/account.css'];
export const title = () => 'Profile';

export default function ProfilePage() {
  const { vm, actions } = usePresenter(createProfilePresenter);
  return (
    <div className="account-page profile-page">
      <h1 className="t-title">Profile</h1>
      {vm.status === 'ready'
        ? <><ProfileForm vm={vm} actions={actions} /><PreferencesForm prefs={vm.prefs} actions={actions} /></>
        : <Skeleton lines={6} label="Loading your profile" />}
    </div>
  );
}
