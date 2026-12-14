// VerificationPage (section 5; board Account · Verification): the identity
// check's status and steps, then the form, or what was sent.

import { createVerificationPresenter } from '../../../presenters/account/verification.presenter.js';
import { usePresenter } from '../../../presenters/shared/usePresenter.js';
import { KycStatusPanel } from '../../components/account/KycStatusCard.jsx';
import { KycApplication, KycForm } from '../../components/account/KycForm.jsx';
import { ErrorState, Skeleton } from '../../components/ui/EmptyState.jsx';

export const styles = ['/styles/pages/account.css'];
export const title = () => 'Verification';

function Body({ vm, actions }) {
  if (vm.status === 'error') return <ErrorState title="Your identity check didn't load" body="Check the connection and try again." onRetry={actions.retry} />;
  if (vm.status !== 'ready') return <Skeleton lines={8} label="Loading" />;
  return (
    <>
      <KycStatusPanel vm={vm} />
      {vm.form ? <KycForm f={vm.form} actions={actions} /> : null}
      {vm.application ? <KycApplication app={vm.application} /> : null}
    </>
  );
}

export default function VerificationPage() {
  const { vm, actions } = usePresenter(createVerificationPresenter);
  return (
    <div className="account-page verification-page">
      <h1 className="t-title">Verification</h1>
      <p className="account-intro">Withdrawals open once an admin approves your identity check. Orichal is a simulator, so use a sample document, not your real ID.</p>
      <Body vm={vm} actions={actions} />
    </div>
  );
}
