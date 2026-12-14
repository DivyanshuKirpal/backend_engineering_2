// PreferencesForm (section 5; board Account · Profile, "Preferences"): the
// theme and hiding small balances, saved together.

import { Checkbox, Select } from '../ui/Field.jsx';
import { Panel } from '../ui/Panel.jsx';

/** prefs: { theme, themeOptions, hideSmall, saving }. */
export function PreferencesForm({ prefs, actions }) {
  const submit = (e) => {
    e.preventDefault();
    actions.savePrefs();
  };
  const foot = <button type="submit" className="btn btn-primary" disabled={prefs.saving}>{prefs.saving ? 'Saving…' : 'Save preferences'}</button>;
  return (
    <Panel as="form" label="Preferences" labelId="profile-prefs-label" className="prefs-panel" onSubmit={submit} foot={foot}>
      <Select id="prefs-theme" label="Theme" value={prefs.theme} options={prefs.themeOptions} onChange={actions.setTheme} />
      <Checkbox
        id="prefs-hide-small"
        label="Hide small balances"
        checked={prefs.hideSmall}
        hint="Assets worth less than 1 USDT drop out of the wallet table."
        onChange={actions.setHideSmall}
      />
    </Panel>
  );
}
