// VerifyEmailBanner (section 5; as drawn on Account · Profile and the UI kit).

import { Icon } from '../ui/Icon.jsx';

export function VerifyEmailBanner({ banner, actions }) {
  if (!banner) return null;
  return (
    <div className="notice-bar" role="region" aria-label="Email confirmation">
      <div className="container notice-bar-inner">
        <Icon name="mail" size={16} className="notice-bar-icon" />
        <p><strong>{'Confirm your email. '}</strong>{`We sent a link to ${banner.email}. It works for 24 hours.`}</p>
        {banner.sent
          ? <p className="notice-bar-done" role="status">Sent. Check your inbox.</p>
          : (
            <button className="btn btn-secondary btn-sm" type="button" disabled={banner.sending} onClick={actions.resendVerification}>
              {banner.sending ? 'Sending…' : 'Resend link'}
            </button>
          )}
      </div>
    </div>
  );
}
