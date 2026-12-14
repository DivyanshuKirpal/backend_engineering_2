// The demo panel behind the header's "Simulator · demo funds" badge. Not on
// the boards: it explains that the app is a mock and holds the demo controls.

/** A callback ref: focus goes to the panel's first button when it opens. */
function focusFirstButton(el) {
  if (!el || el.__focused) return;
  el.__focused = true;
  el.querySelector('button')?.focus();
}

export function DemoControls({ actions }) {
  return (
    <div className="popover demo-panel" role="dialog" aria-label="Demo controls" ref={focusFirstButton} onKeyDown={(e) => e.key === 'Escape' && actions.close()}>
      <h2 className="t-label">This is a simulator</h2>
      <p>Orichal runs on demo data inside your browser. No real money moves, and signing in is a mock: nothing is checked against a server.</p>
      <dl className="demo-accounts">
        <dt>Trader</dt>
        <dd className="t-mono">demo@orichal.app · orichal-demo · 2FA 123456</dd>
        <dt>Admin</dt>
        <dd className="t-mono">admin@orichal.app · orichal-demo</dd>
      </dl>
      <div className="demo-actions">
        <button className="btn btn-secondary btn-sm" type="button" onClick={actions.dropConnection}>Drop the live connection for 5 s</button>
        <button className="btn btn-secondary btn-sm" type="button" onClick={actions.failNextRequest}>Make the next request fail</button>
        <button className="btn btn-danger-outline btn-sm" type="button" onClick={actions.resetDemo}>Reset demo data</button>
      </div>
      <p className="undesigned-note">Not drawn yet: demo-only panel.</p>
    </div>
  );
}
