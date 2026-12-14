// UserProfileCard, UserActionsPanel and UserBalancesTable (section 5,
// AdminUserDetailPage). Not drawn yet: set like the KYC review panel and the
// wallet's balances.

import { cx } from '../../cx.js';
import { AssetIcon } from '../market/AssetIcon.jsx';
import { Select } from '../ui/Field.jsx';
import { StatusMarker } from '../ui/StatusMarker.jsx';

/** p: the presenter's profile { initials, admin, name, email, facts: [{ key, label, value?, marker?, mono? }] } */
export function UserProfileCard({ p }) {
  return (
    <section className="panel user-profile" aria-labelledby="user-profile-name">
      <div className="user-profile-head">
        <span className={cx('user-tile', { 'user-tile-admin': p.admin })} aria-hidden="true">{p.initials}</span>
        <div>
          <h2 className="user-profile-name" id="user-profile-name">{p.name}</h2>
          <p className="user-profile-email">{p.email}</p>
        </div>
      </div>
      <dl className="user-facts">
        {p.facts.map((f) => (
          <div key={f.key} className={`user-fact user-fact-${f.key}`}>
            <dt>{f.label}</dt>
            <dd className={cx({ 't-mono': f.mono }) || undefined}>{f.marker ? <StatusMarker status={f.marker} /> : f.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** a: the presenter's actions vm; handlers: { startStatusChange, setRole, askRoleChange } */
export function UserActionsPanel({ a, startStatusChange, setRole, askRoleChange }) {
  const submit = (e) => {
    e.preventDefault();
    askRoleChange();
  };
  return (
    <section className="panel user-actions" aria-label="What you can do">
      <div className="user-action">
        <div className="user-action-head">
          <h2 id="user-status-title">Account</h2>
          <StatusMarker status={a.status} />
        </div>
        <p className="user-action-note">{a.statusNote}</p>
        <button
          type="button"
          className={cx('btn', a.frozen ? 'btn-secondary' : 'btn-danger-outline')}
          disabled={a.statusDisabled}
          aria-describedby={a.statusDisabledNote ? 'user-status-why' : undefined}
          onClick={startStatusChange}
        >
          {a.statusButton}
        </button>
        {a.statusDisabledNote ? <p className="user-action-why" id="user-status-why">{a.statusDisabledNote}</p> : null}
      </div>
      <form className="user-action" noValidate onSubmit={submit}>
        <div className="user-action-head">
          <h2>Role</h2>
          {a.isAdmin ? <span className="role-tag">{a.roleLabel}</span> : <span className="user-role-now">{a.roleLabel}</span>}
        </div>
        <div className="user-role-row">
          <Select id="user-role" label="Change to" value={a.role} options={a.roleOptions} onChange={setRole} disabled={a.roleDisabled} hint={a.roleNote} />
          <button type="submit" className="btn btn-primary" disabled={a.roleDisabled || !a.roleChanged}>Change role</button>
        </div>
      </form>
    </section>
  );
}

/** b: { rows: [{ key, tile, code, name, total, free, held, value }], empty } */
export function UserBalancesTable({ b }) {
  return (
    <table className="table user-balances">
      <caption className="sr-only">Their balances, valued in USDT</caption>
      <thead>
        <tr>
          <th scope="col">Asset</th>
          <th scope="col" className="num">Total</th>
          <th scope="col" className="num">Free</th>
          <th scope="col" className="num">In orders</th>
          <th scope="col" className="num">Value · USDT</th>
        </tr>
      </thead>
      <tbody>
        {b.rows.length
          ? b.rows.map((r) => (
            <tr key={r.key}>
              <th scope="row"><span className="user-asset"><AssetIcon tile={r.tile} size="sm" />{r.code}<span className="user-asset-name">{r.name}</span></span></th>
              <td className="num t-mono">{r.total}</td>
              <td className="num t-mono">{r.free}</td>
              <td className="num t-mono">{r.held}</td>
              <td className="num t-mono user-value">{r.value}</td>
            </tr>
          ))
          : <tr><td colSpan={5} className="user-empty">{b.empty}</td></tr>}
      </tbody>
    </table>
  );
}
