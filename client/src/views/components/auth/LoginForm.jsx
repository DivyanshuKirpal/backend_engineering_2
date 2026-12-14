// LoginForm (section 5, LoginPage; board Log in): email, password with its
// Show button and the Forgot password link, Log in, then Google below a rule.
// The inputs are controlled: their values come from the vm, and each change
// goes to an action. Submitting stops the browser's own submit and calls the
// presenter, which checks the fields and puts each error beside its field.

import { Field } from '../ui/Field.jsx';
import { GoogleButton, OrRule, PasswordField } from './AuthParts.jsx';

export function LoginForm({ vm, actions }) {
  const e = vm.errors;
  const submit = (ev) => {
    ev.preventDefault();
    actions.submit();
  };
  return (
    <section className="auth-card" aria-labelledby="auth-title">
      <h1 className="auth-title" id="auth-title">Log in</h1>
      <p className="auth-sub">{'New here? '}<a className="link" href={vm.registerHref}>Create a demo account</a></p>
      <form className="auth-form" noValidate aria-describedby={e.form ? 'login-error' : undefined} onSubmit={submit}>
        {e.form ? <p className="auth-error" id="login-error" role="alert">{e.form}</p> : null}
        <Field id="login-email" label="Email" type="email" value={vm.email} autocomplete="username" inputmode="email" error={e.email} onInput={actions.setEmail} />
        <PasswordField
          id="login-password"
          value={vm.password}
          show={vm.showPassword}
          autocomplete="current-password"
          error={e.password}
          onInput={actions.setPassword}
          onToggle={actions.toggleShow}
          labelExtra={<a className="link auth-forgot" href="/forgot-password">Forgot password?</a>}
        />
        <button type="submit" className="btn btn-primary btn-lg btn-block auth-submit" disabled={vm.busy} aria-busy={vm.busy ? 'true' : undefined}>
          {vm.busy ? 'Logging in…' : 'Log in'}
        </button>
      </form>
      <OrRule />
      <GoogleButton label="Continue with Google" onClick={actions.google} />
      <p className="auth-note">After 5 wrong passwords in a row, sign-in pauses for 15 minutes.</p>
    </section>
  );
}
