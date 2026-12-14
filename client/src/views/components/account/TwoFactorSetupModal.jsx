// TwoFactorSetupModal (section 5): turning two-factor on (scan the QR code or
// type the key, then enter a code) or off (the password and a code). Not
// drawn yet: they follow the confirm dialog and the login code step.

import { CopyButton } from '../ui/CopyButton.jsx';
import { ErrorState, Skeleton } from '../ui/EmptyState.jsx';
import { Field } from '../ui/Field.jsx';
import { OtpInput } from '../ui/OtpInput.jsx';
import { Modal } from '../ui/Overlay.jsx';
import { QrCode } from '../ui/QrCode.jsx';

function CodeInput({ d, actions }) {
  const hint = <><span>{d.demoHint}</span>{' '}<button type="button" className="link" onClick={actions.useDemoCode}>Use the demo code</button></>;
  return <OtpInput id="twofa-code" label="Code from your app" value={d.code} error={d.codeError} disabled={d.busy} onInput={actions.setCode} hint={hint} />;
}

function Setup({ d, actions }) {
  if (d.failed) return <ErrorState title="Setup didn't start" body="Check the connection and try again." onRetry={actions.retrySetup} />;
  if (d.loading) return <Skeleton lines={4} label="Making your key" />;
  return (
    <div className="twofa-setup">
      <QrCode text={d.qr} size={132} label="QR code for your authenticator app" />
      <div className="twofa-key">
        <p className="field-label">Or type this key</p>
        <p className="twofa-key-value t-mono">{d.manualKey}{' '}<CopyButton value={d.manualKey.replace(/\s/g, '')} iconOnly label="Copy the key" /></p>
      </div>
    </div>
  );
}

/** d: the security presenter's dialog vm. */
export function TwoFactorSetupModal({ d, actions }) {
  const enable = d.mode === 'enable';
  const submit = (e) => {
    e.preventDefault();
    actions.confirmTwoFactor();
  };
  return (
    <Modal title={d.title} titleId="twofa-dialog-title" onClose={actions.closeTwoFactor} className="twofa-dialog">
      <form className="dialog-form" noValidate onSubmit={submit}>
        <div className="dialog-body">
          {enable
            ? (
              <>
                <p>Scan the code with an authenticator app, then enter the six digits it shows.</p>
                <Setup d={d} actions={actions} />
                {d.loading || d.failed ? null : <CodeInput d={d} actions={actions} />}
              </>
            )
            : (
              <>
                <p>{d.body}</p>
                {d.askPassword
                  ? <Field id="twofa-password" label="Password" type="password" value={d.password} error={d.passwordError} autocomplete="current-password" disabled={d.busy} onInput={actions.setDialogPassword} />
                  : null}
                <CodeInput d={d} actions={actions} />
              </>
            )}
        </div>
        <div className="dialog-actions">
          <button type="button" className="btn btn-secondary" onClick={actions.closeTwoFactor}>{enable ? 'Not now' : 'Keep it on'}</button>
          <button type="submit" className={enable ? 'btn btn-primary' : 'btn btn-danger-outline'} disabled={d.busy || (enable && (d.loading || d.failed))}>
            {d.busy ? 'Checking…' : d.confirm}
          </button>
        </div>
      </form>
    </Modal>
  );
}
