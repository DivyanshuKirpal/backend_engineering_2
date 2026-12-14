// Pieces the sign-in pages share (section 5, Auth pages): GoogleButton, the
// "or" rule, PasswordField with its Show button, PasswordStrengthMeter, the
// brand panel's words for each page, the message card, and the demo sign-in
// helper, which isn't on the boards and says so.

import { cx } from '../../cx.js';
import { Field } from '../ui/Field.jsx';

/** Google's button, text only until Google sign-in works (section 8). */
export function GoogleButton({ label, onClick }) {
  return <button type="button" className="btn btn-secondary btn-lg btn-block google-btn" onClick={onClick}>{label}</button>;
}

export function OrRule() {
  return <div className="auth-or" role="separator" aria-label="or"><span aria-hidden="true">or</span></div>;
}

/** A password field whose Show button reveals what was typed. */
export function PasswordField({ id, value, show, onInput, onToggle, error, autocomplete, labelExtra = null, hint, describedBy = null }) {
  return (
    <Field
      id={id}
      label="Password"
      type={show ? 'text' : 'password'}
      value={value}
      autocomplete={autocomplete}
      error={error}
      hint={hint}
      labelExtra={labelExtra}
      describedBy={describedBy}
      onInput={onInput}
      trailing={(
        <button type="button" className="input-trailing" aria-controls={id} aria-pressed={String(show)} aria-label={show ? 'Hide the password' : 'Show the password'} onClick={onToggle}>
          {show ? 'Hide' : 'Show'}
        </button>
      )}
    />
  );
}

const BARS = ['bar-1', 'bar-2', 'bar-3', 'bar-4'];

/** Four bars, a word and a hint (section 5, PasswordStrengthMeter). */
export function PasswordStrengthMeter({ meter, id }) {
  return (
    <div className={cx('strength', `strength-${meter.tone}`)} id={id}>
      <div className="strength-bars" aria-hidden="true">
        {BARS.map((bar, i) => <span key={bar} className={cx('strength-bar', { on: i < meter.bars })} />)}
      </div>
      <p className="strength-text" aria-live="polite">
        {meter.label ? <strong>{`${meter.label} `}</strong> : null}
        {meter.hint}
      </p>
    </div>
  );
}

/** The brand panel on Log in. */
export function LoginAside({ facts }) {
  return (
    <div className="auth-pitch">
      <p className="auth-pitch-title">{'A real matching engine.'}<br />{'Practice money.'}</p>
      <p className="auth-pitch-lede">Trade BTC, ETH, SOL and BNB against USDT on a price-time order book, starting with 10,000 demo USDT.</p>
      <dl className="auth-facts">
        {facts.map((f) => (
          <div key={f.key} className="auth-fact">
            <dt>{f.label}</dt>
            <dd className={f.mono ? 't-mono' : undefined}>{f.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** The brand panel on the code step. */
export function TwoFactorAside() {
  return (
    <div className="auth-pitch">
      <p className="auth-pitch-title">One more step.</p>
      <p className="auth-pitch-lede">Two-factor is on for this account, so a password alone can&apos;t open it. Each code works once and lasts 30 seconds.</p>
    </div>
  );
}

/** The brand panel on the OAuth callback. */
export function OAuthAside() {
  return (
    <div className="auth-pitch">
      <p className="auth-pitch-title">Back from Google.</p>
      <p className="auth-pitch-lede">Google sign-in isn&apos;t part of this build. With it, Google would send you here to finish signing in, or to ask for your two-factor code first.</p>
    </div>
  );
}

/**
 * AuthMessage (section 5): a short card with what happened and where to go,
 * for the OAuth callback and, later, the email and password pages.
 * m: { title, error?, body: [string], note?, actions: [{ key, label, href, primary }] }
 */
export function AuthMessage({ m }) {
  return (
    <section className="auth-card auth-message" aria-labelledby="auth-title">
      <h1 className="auth-title" id="auth-title">{m.title}</h1>
      {m.error ? <p className="auth-error" role="alert">{m.error}</p> : null}
      {m.body.map((text) => <p key={text} className="auth-message-text">{text}</p>)}
      {m.note ? <p className="auth-message-text">{m.note}</p> : null}
      <div className="auth-message-actions">
        {m.actions.map((a) => <a key={a.key} className={cx('btn btn-lg', a.primary ? 'btn-primary' : 'btn-secondary')} href={a.href}>{a.label}</a>)}
      </div>
    </section>
  );
}

/** The brand panel on Register. */
export function RegisterAside() {
  return (
    <div className="auth-pitch auth-pitch-register">
      <p className="auth-credit"><span className="auth-credit-amount">10,000</span>{' '}<span className="auth-credit-asset">USDT</span></p>
      <p className="auth-credit-line">of demo money, ready when your account is.</p>
      <ol className="auth-steps">
        <li><span className="auth-step-no t-mono">01</span>{'Create the account and confirm your email.'}</li>
        <li><span className="auth-step-no t-mono">02</span>{'Place a limit order and watch it join the queue.'}</li>
        <li><span className="auth-step-no t-mono">03</span>{'Read the ledger entries each fill writes.'}</li>
      </ol>
    </div>
  );
}

/**
 * The demo sign-in helper: the mock's accounts and a button to fill each in.
 * `code` shows the trader's code instead, on the code step.
 */
export function DemoSignIn({ accounts, onUse, code = null, onUseCode = null }) {
  return (
    <aside className="demo-signin" aria-labelledby="demo-signin-title">
      <div className="demo-signin-head">
        <h2 className="demo-signin-title" id="demo-signin-title">Demo sign-in</h2>
        <span className="undesigned-note">Not drawn: demo only</span>
      </div>
      <p className="demo-signin-body">This sign-in is a mock: nothing leaves your browser.</p>
      {code
        ? (
          <p className="demo-signin-code">
            <span className="t-mono demo-signin-detail">{`The demo trader's code is ${code}`}</span>
            <button type="button" className="link" onClick={onUseCode}>Fill it in</button>
          </p>
        )
        : (
          <ul className="plain demo-signin-list">
            {accounts.map((a) => (
              <li key={a.key} className="demo-signin-row">
                <strong>{a.label}</strong>
                <span className="t-mono demo-signin-detail">{a.detail}</span>
                <button type="button" className="link" aria-label={`Fill in the ${a.label} account`} onClick={() => onUse(a.key)}>Fill in</button>
              </li>
            ))}
          </ul>
        )}
    </aside>
  );
}
