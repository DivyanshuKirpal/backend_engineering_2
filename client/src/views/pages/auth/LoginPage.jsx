// LoginPage (section 5; boards Log in and Log in · 2FA code): the form, then
// the code step when the account has two-factor on, by conditional rendering
// on the presenter's step. The brand panel's words follow the step: the page
// draws them into AuthLayout's aside, which it gets from the outlet context.
// A demo sign-in helper sits under the card.

import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useOutletContext, useSearchParams } from 'react-router';
import { createLoginPresenter } from '../../../presenters/auth/login.presenter.js';
import { usePresenter } from '../../../presenters/shared/usePresenter.js';
import { DemoSignIn, LoginAside, TwoFactorAside } from '../../components/auth/AuthParts.jsx';
import { LoginForm } from '../../components/auth/LoginForm.jsx';
import { TwoFactorPrompt } from '../../components/auth/TwoFactorPrompt.jsx';

export const styles = ['/styles/pages/auth.css'];
export const title = () => 'Log in';

// One presenter for each ?next= address
const loginFor = (next) => createLoginPresenter({ next });

export default function LoginPage() {
  const [query] = useSearchParams();
  const { vm, actions } = usePresenter(loginFor, [query.get('next') ?? undefined]);
  const { aside } = useOutletContext() ?? {};
  const coding = vm.step === 'code';

  // Back from the code step: the caret goes to the password, which is now empty
  const step = useRef(vm.step);
  useEffect(() => {
    if (step.current === 'code' && vm.step === 'password') document.getElementById('login-password')?.focus();
    step.current = vm.step;
  }, [vm.step]);

  return (
    <div className="auth-stack">
      {coding ? <TwoFactorPrompt vm={vm} actions={actions} /> : <LoginForm vm={vm} actions={actions} />}
      <DemoSignIn accounts={vm.demo} onUse={actions.useDemo} code={coding ? vm.demoCode : null} onUseCode={actions.useDemoCode} />
      {aside ? createPortal(coding ? <TwoFactorAside /> : <LoginAside facts={vm.facts} />, aside) : null}
    </div>
  );
}
