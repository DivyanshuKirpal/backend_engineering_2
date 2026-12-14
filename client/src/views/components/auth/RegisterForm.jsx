// RegisterForm (section 5, RegisterPage; board Register): display name,
// email, password with the strength meter, the tick for the Terms and the Risk
// notice, Create account, then Google below a rule. Controlled inputs, each
// with its error from the vm beside it.

import { Checkbox, Field } from '../ui/Field.jsx';
import { GoogleButton, OrRule, PasswordField, PasswordStrengthMeter } from './AuthParts.jsx';

export function RegisterForm({ vm, actions }) {
  const e = vm.errors;
  const submit = (ev) => {
    ev.preventDefault();
    actions.submit();
  };
  return (
    <section className="auth-card auth-card-wide" aria-labelledby="auth-title">
      <h1 className="auth-title" id="auth-title">Create a demo account</h1>
      <p className="auth-sub">{'Already have one? '}<a className="link" href={vm.loginHref}>Log in</a></p>
      <form className="auth-form" noValidate aria-describedby={e.form ? 'register-error' : undefined} onSubmit={submit}>
        {e.form ? <p className="auth-error" id="register-error" role="alert">{e.form}</p> : null}
        <Field id="register-name" label="Display name" value={vm.displayName} autocomplete="nickname" maxlength={40} error={e.displayName} onInput={actions.setDisplayName} />
        <Field id="register-email" label="Email" type="email" value={vm.email} autocomplete="email" inputmode="email" error={e.email} onInput={actions.setEmail} />
        <div className="auth-password">
          <PasswordField
            id="register-password"
            value={vm.password}
            show={vm.showPassword}
            autocomplete="new-password"
            error={e.password}
            onInput={actions.setPassword}
            onToggle={actions.toggleShow}
            describedBy="register-password-strength"
          />
          <PasswordStrengthMeter meter={vm.meter} id="register-password-strength" />
        </div>
        <Checkbox id="register-agree" checked={vm.agreed} error={e.agreed} onChange={actions.setAgreed}>
          {'I\'ve read the '}
          <a className="link" href="/legal/terms" target="_blank" rel="noopener">Terms</a>
          {' and the '}
          <a className="link" href="/legal/risk" target="_blank" rel="noopener">Risk notice</a>
          {', and I understand Orichal is a simulated exchange.'}
        </Checkbox>
        <button type="submit" className="btn btn-primary btn-lg btn-block auth-submit" disabled={vm.busy} aria-busy={vm.busy ? 'true' : undefined}>
          {vm.busy ? 'Creating…' : 'Create account'}
        </button>
      </form>
      <OrRule />
      <GoogleButton label="Sign up with Google" onClick={actions.google} />
    </section>
  );
}
