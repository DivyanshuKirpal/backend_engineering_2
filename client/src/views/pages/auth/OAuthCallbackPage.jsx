// OAuthCallbackPage (section 5): where Google sends people back. Google
// sign-in isn't part of this build, so it shows any error Google sent, says
// so, and offers logging in by email. Not drawn yet: built from the sign-in cards.

import { createPortal } from 'react-dom';
import { useLocation, useOutletContext, useSearchParams } from 'react-router';
import { createOAuthCallbackPresenter } from '../../../presenters/auth/oauthCallback.presenter.js';
import { usePresenter } from '../../../presenters/shared/usePresenter.js';
import { AuthMessage, OAuthAside } from '../../components/auth/AuthParts.jsx';

export const styles = ['/styles/pages/auth.css'];
export const title = () => 'Signing in with Google';

const callbackFor = (error, hash, path) => createOAuthCallbackPresenter({ error, hash, path });

export default function OAuthCallbackPage() {
  const [query] = useSearchParams();
  const location = useLocation();
  const { vm } = usePresenter(callbackFor, [query.get('error') ?? undefined, location.hash, location.pathname]);
  const { aside } = useOutletContext() ?? {};
  return (
    <div className="auth-stack auth-stack-plain">
      <AuthMessage m={vm} />
      <p className="undesigned-note">Not drawn yet: built from the sign-in cards.</p>
      {aside ? createPortal(<OAuthAside />, aside) : null}
    </div>
  );
}
