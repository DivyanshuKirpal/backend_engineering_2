// Parts the Deposit and Withdraw pages share (section 5): AssetSelect,
// DepositAddressCard, SimulateDepositForm, RecentTransactions (the side list
// that TransactionTable becomes beside a form) and the per-asset limits table.

import { cx } from '../../cx.js';
import { AssetIcon } from '../market/AssetIcon.jsx';
import { CopyButton } from '../ui/CopyButton.jsx';
import { NumberField, Select } from '../ui/Field.jsx';
import { Icon } from '../ui/Icon.jsx';
import { QrCode } from '../ui/QrCode.jsx';
import { StatusMarker } from '../ui/StatusMarker.jsx';

/** A select of assets with the picked one's tile inside it. */
export function AssetSelect({ id, label, value, options, tile, onChange }) {
  return <Select id={id} label={label} value={value} options={options} onChange={onChange} leading={<AssetIcon tile={tile} />} />;
}

/** The address, its QR code and the warning not to send real coins. */
export function DepositAddressCard({ vm }) {
  if (vm.addressStatus === 'error') {
    return <div className="funds-section deposit-address"><p className="funds-error">The address didn&apos;t load.</p></div>;
  }
  if (!vm.address) {
    return (
      <div className="funds-section deposit-address" role="status">
        <span className="spinner" aria-hidden="true" />
        <span className="sr-only">Loading the address</span>
      </div>
    );
  }
  return (
    <div className="funds-section deposit-address">
      <div className="qr-box"><QrCode text={vm.address.text} label={`QR code of the ${vm.code} deposit address`} /></div>
      <div className="deposit-address-body">
        <p className="field-label" id="deposit-address-label">{vm.address.label}</p>
        <div className="address-field" role="group" aria-labelledby="deposit-address-label">
          <span className="address-text t-mono">{vm.address.text}</span>
          <CopyButton value={vm.address.text} className="address-copy" />
        </div>
        <p className="funds-warning"><Icon name="warning" size={16} className="funds-warning-icon" />{vm.warning}</p>
      </div>
    </div>
  );
}

/** The simulated deposit: an amount up to the asset's limit. */
export function SimulateDepositForm({ form, actions }) {
  const submit = (e) => {
    e.preventDefault();
    actions.submit();
  };
  return (
    <form className="funds-section deposit-form" noValidate aria-labelledby="simulate-title" onSubmit={submit}>
      <h2 className="funds-title" id="simulate-title">Simulate a deposit</h2>
      <NumberField
        id="deposit-amount"
        label="Amount"
        labelOutside
        unit={form.unit}
        value={form.value}
        placeholder={form.placeholder}
        error={form.error}
        hint={form.note}
        disabled={form.disabled}
        onInput={actions.setAmount}
        beside={<button type="submit" className="btn btn-primary deposit-submit" disabled={form.busy || form.disabled}>{form.busy ? 'Depositing…' : 'Simulate deposit'}</button>}
      />
    </form>
  );
}

/** A short list of transactions beside a form; "All history" opens the full table. */
export function RecentTransactions({ id, title, href, list, empty, note = null }) {
  let body;
  if (list.status === 'error') body = <p className="recent-state">These didn&apos;t load.</p>;
  else if (list.status !== 'ready') body = <p className="recent-state" role="status">Loading…</p>;
  else if (!list.rows.length) body = <p className="recent-state">{empty}</p>;
  else {
    body = (
      <ul className="plain recent-list">
        {list.rows.map((r) => (
          <li key={r.key} className="recent-row">
            <p className="recent-line">
              <strong className="recent-asset">{r.asset}</strong>
              <span className={cx('recent-amount t-mono', r.tone ? `tone-${r.tone}` : 'tone-buy')}>{r.amount}</span>
              <span className="recent-status"><StatusMarker status={r.status} /></span>
            </p>
            <p className="recent-line recent-meta">
              <span>{r.when}</span>
              {r.action ?? <span className="t-mono recent-hash" title={r.hashFull}>{r.hash}</span>}
            </p>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <section className="panel recent-panel" aria-labelledby={id}>
      <div className="panel-head">
        <h2 className="panel-label" id={id}>{title}</h2>
        <a className="link" href={href}>All history</a>
      </div>
      {body}
      {note ? <p className="recent-note">{note}</p> : null}
    </section>
  );
}

/** One row of per-asset limits: MOST PER DEPOSIT, or fees and minimums. */
export function LimitsTable({ id, title, cells }) {
  return (
    <section className="panel limits-panel" aria-labelledby={id}>
      <div className="panel-head"><h2 className="panel-label" id={id}>{title}</h2></div>
      <dl className="limits">
        {cells.map((c) => <div key={c.key} className="limit"><dt>{c.code}</dt><dd className="t-mono">{c.value}</dd></div>)}
      </dl>
    </section>
  );
}

/** Withdrawal fees and minimums per asset, from the assets list. */
export function FeesTable({ id, title, rows }) {
  return (
    <section className="panel limits-panel fees-panel" aria-labelledby={id}>
      <div className="panel-head"><h2 className="panel-label" id={id}>{title}</h2></div>
      <table className="fees-table">
        <caption className="sr-only">Withdrawal fee and minimum per asset</caption>
        <thead>
          <tr>
            <th scope="col">Asset</th>
            <th scope="col" className="num">Fee</th>
            <th scope="col" className="num">Minimum</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key}>
              <th scope="row">{r.code}</th>
              <td className="num t-mono">{r.fee}</td>
              <td className="num t-mono">{r.min}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
