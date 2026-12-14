// TwoFactorPrompt (section 5; board Log in · 2FA code): the six-digit code,
// the tries left on the ticket, and a way back to a different account. The
// login page renders it instead of the form when the presenter's step is
// 'code' (conditional rendering); when it appears, the caret goes into the code.

import { useEffect, useRef } from 'react';
import { OtpInput } from '../ui/OtpInput.jsx';

/** vm: { code, codeError, attempts, signingInAs, busy }. */
export function TwoFactorPrompt({ vm, actions }) {
  const input = useRef(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() => input.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, []);
  const submit = (ev) => {
    ev.preventDefault();
    actions.submitCode();
  };
  return (
    <section className="auth-card auth-card-code" aria-labelledby="auth-title">
      <h1 className="auth-title" id="auth-title">Enter your code</h1>
      <p className="auth-sub auth-sub-long">
        {'Open your authenticator app and type the 6-digit code for Orichal. Signing in as '}
        <strong>{vm.signingInAs}</strong>
        {'.'}
      </p>
      <form className="auth-form" noValidate onSubmit={submit}>
        <div className="otp-lg">
          <OtpInput
            id="login-code"
            label="Authenticator code"
            value={vm.code}
            error={vm.codeError}
            disabled={vm.busy}
            onInput={actions.setCode}
            inputRef={input}
            hint={<><span>{vm.attempts}</span><span>Paste works too</span></>}
          />
        </div>
        <button type="submit" className="btn btn-primary btn-lg btn-block auth-submit" disabled={vm.busy || vm.code.length !== 6}>
          {vm.busy ? 'Checking…' : 'Verify and log in'}
        </button>
      </form>
      <p className="auth-switch">{'Not you? '}<button type="button" className="link" onClick={actions.differentAccount}>Use a different account</button></p>
    </section>
  );
}
