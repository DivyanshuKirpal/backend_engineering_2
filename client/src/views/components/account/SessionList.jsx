// SessionList (section 5; board Account · Security): each signed-in device
// with when it was last used and from where; any but this one can be
// signed out, or all the others at once.

import { ErrorState, Skeleton } from '../ui/EmptyState.jsx';
import { Icon } from '../ui/Icon.jsx';
import { Panel } from '../ui/Panel.jsx';

function Body({ devices, signOut, retryDevices }) {
  if (devices.status === 'error') return <ErrorState title="Your devices didn't load" body="Check the connection and try again." onRetry={retryDevices} />;
  if (devices.status !== 'ready') return <Skeleton lines={3} label="Loading your devices" />;
  return (
    <ul className="plain device-list">
      {devices.rows.map((d) => (
        <li key={d.key} className="device-row">
          <Icon name={d.kind} size={18} className="device-icon" />
          <div className="device-text">
            <p className="device-name">{d.name}{d.current ? <span className="device-tag">This device</span> : null}</p>
            <p className="device-meta">{`${d.when} · `}<span className="t-mono">{d.ip}</span></p>
          </div>
          {d.current ? null : (
            <button type="button" className="btn btn-quiet btn-sm" disabled={d.busy} aria-label={`Sign out ${d.name}`} onClick={() => signOut(d.key)}>
              {d.busy ? 'Signing out…' : 'Sign out'}
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

/** devices: the security presenter's devices vm. */
export function SessionList({ devices, signOut, signOutOthers, retryDevices }) {
  const aside = (
    <button type="button" className="btn btn-danger-outline btn-sm" disabled={!devices.canSignOutOthers} onClick={signOutOthers}>
      {devices.signingOutOthers ? 'Signing out…' : 'Sign out all other devices'}
    </button>
  );
  return (
    <Panel label={devices.title} labelId="devices-label" className="devices-panel" flush aside={aside}>
      <Body devices={devices} signOut={signOut} retryDevices={retryDevices} />
    </Panel>
  );
}
