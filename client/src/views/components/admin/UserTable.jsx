// UserFilters and UserTable (section 5; board Admin · Users): search by name
// or email with the role and status filters, then one row per person with
// their account and identity-check status and a link to their page.

import { cx } from '../../cx.js';
import { SearchInput, Select } from '../ui/Field.jsx';
import { StatusMarker } from '../ui/StatusMarker.jsx';

/** f: { search, role, roleOptions, status, statusOptions } */
export function UserFilters({ f, setSearch, setRole, setStatus }) {
  return (
    <div className="users-filters">
      <SearchInput id="users-search" label="Search by name or email" value={f.search} placeholder="Search by name or email" onInput={setSearch} />
      <Select id="users-role" label="Role" value={f.role} options={f.roleOptions} onChange={setRole} inline />
      <Select id="users-status" label="Status" value={f.status} options={f.statusOptions} onChange={setStatus} inline />
    </div>
  );
}

/** rows: the users presenter's rows; empty: what to say when there are none. */
export function UserTable({ rows, empty }) {
  return (
    <table className="table users-table">
      <caption className="sr-only">People, newest first</caption>
      <thead>
        <tr>
          <th scope="col" className="col-name">Name</th>
          <th scope="col" className="col-email">Email</th>
          <th scope="col" className="col-role">Role</th>
          <th scope="col" className="col-status">Status</th>
          <th scope="col" className="col-kyc">KYC</th>
          <th scope="col" className="col-joined">Joined</th>
          <th scope="col" className="col-login">Last login</th>
          <th scope="col" className="col-open"><span className="sr-only">Open</span></th>
        </tr>
      </thead>
      <tbody>
        {rows.length
          ? rows.map((r) => (
            <tr key={r.key}>
              <th scope="row" className="col-name">
                <span className={cx('user-tile', { 'user-tile-admin': r.admin })} aria-hidden="true">{r.initials}</span>
                {r.name}
              </th>
              <td>{r.email}</td>
              <td>{r.admin ? <span className="role-tag">{r.role}</span> : r.role}</td>
              <td><StatusMarker status={r.status} /></td>
              <td><StatusMarker status={r.kyc} /></td>
              <td className="t-mono">{r.joined}</td>
              <td className="t-mono">{r.lastLogin}</td>
              <td className="num"><a className="link" href={r.href} aria-label={`Open ${r.name}`}>Open</a></td>
            </tr>
          ))
          : <tr><td colSpan={8} className="users-empty">{empty}</td></tr>}
      </tbody>
    </table>
  );
}
