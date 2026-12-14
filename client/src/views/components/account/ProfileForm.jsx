// ProfileForm (section 5; board Account · Profile, "You"): the display name,
// then the email with whether it is confirmed, Google sign-in and the join
// date; Discard and Save changes.

import { Field } from '../ui/Field.jsx';
import { Panel } from '../ui/Panel.jsx';
import { StatusMarker } from '../ui/StatusMarker.jsx';

function Fact({ label, children }) {
  return <div className="profile-fact"><dt className="field-label">{label}</dt><dd>{children}</dd></div>;
}

/** vm: the profile presenter's vm. */
export function ProfileForm({ vm, actions }) {
  const submit = (e) => {
    e.preventDefault();
    actions.saveName();
  };
  const foot = (
    <>
      <button type="button" className="btn btn-quiet" onClick={actions.discard}>Discard</button>
      <button type="submit" className="btn btn-primary" disabled={vm.name.saving}>{vm.name.saving ? 'Saving…' : 'Save changes'}</button>
    </>
  );
  return (
    <Panel as="form" label="You" labelId="profile-you-label" className="profile-panel" onSubmit={submit} foot={foot}>
      <Field
        id="profile-name"
        label="Display name"
        value={vm.name.value}
        hint={vm.name.hint}
        error={vm.name.error}
        autocomplete="nickname"
        maxlength={40}
        onInput={actions.setName}
      />
      <dl className="profile-facts">
        <Fact label="Email"><span className="profile-email">{vm.email}</span>{' '}<StatusMarker status={vm.emailStatus} /></Fact>
        <Fact label="Google sign-in">{vm.google}</Fact>
        <Fact label="Member since">{vm.since}</Fact>
      </dl>
    </Panel>
  );
}
