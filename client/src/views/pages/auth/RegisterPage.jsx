// RegisterPage (section 5; board Register): the sign-up form with the
// password meter, beside the brand panel's "10,000 USDT", which the page
// draws into AuthLayout's aside from the outlet context.

import { createPortal } from 'react-dom';
import { useOutletContext, useSearchParams } from 'react-router';
import { createRegisterPresenter } from '../../../presenters/auth/register.presenter.js';
import { usePresenter } from '../../../presenters/shared/usePresenter.js';
import { RegisterAside } from '../../components/auth/AuthParts.jsx';
import { RegisterForm } from '../../components/auth/RegisterForm.jsx';

export const styles = ['/styles/pages/auth.css'];
export const title = () => 'Create a demo account';

// One presenter for each ?next= address
const registerFor = (next) => createRegisterPresenter({ next });

export default function RegisterPage() {
  const [query] = useSearchParams();
  const { vm, actions } = usePresenter(registerFor, [query.get('next') ?? undefined]);
  const { aside } = useOutletContext() ?? {};
  return (
    <>
      <RegisterForm vm={vm} actions={actions} />
      {aside ? createPortal(<RegisterAside />, aside) : null}
    </>
  );
}
