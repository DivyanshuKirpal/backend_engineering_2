// ChangePasswordForm (section 5; board Account · Security): the current
// password, the new one with its strength meter, and the new one again.

import { PasswordStrengthMeter } from '../auth/AuthParts.jsx';
import { Field } from '../ui/Field.jsx';
import { Panel } from '../ui/Panel.jsx';

/** pw: { current, next, repeat, errors, meter, busy }. */
export function ChangePasswordForm({ pw, actions }) {
  const submit = (e) => {
    e.preventDefault();
    actions.changePassword();
  };
  const foot = (
    <>
      <p className="panel-foot-note">Changing it signs you out on every other device.</p>
      <button type="submit" className="btn btn-primary" disabled={pw.busy}>{pw.busy ? 'Changing…' : 'Change password'}</button>
    </>
  );
  return (
    <Panel as="form" label="Change password" labelId="change-password-label" className="password-panel" onSubmit={submit} foot={foot}>
      <div className="password-grid">
        <Field id="pw-current" label="Current password" type="password" value={pw.current} error={pw.errors.current} autocomplete="current-password" onInput={actions.setCurrent} />
        <div className="password-new">
          <Field id="pw-new" label="New password" type="password" value={pw.next} error={pw.errors.next} autocomplete="new-password" describedBy="pw-new-strength" onInput={actions.setNext} />
          <PasswordStrengthMeter meter={pw.meter} id="pw-new-strength" />
        </div>
        <Field id="pw-repeat" label="Repeat new password" type="password" value={pw.repeat} error={pw.errors.repeat} autocomplete="new-password" onInput={actions.setRepeat} />
      </div>
    </Panel>
  );
}
