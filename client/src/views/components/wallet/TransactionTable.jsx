// TransactionTable (section 5): deposits or withdrawals with time, asset,
// amount, status and the address and hash, each copyable. A pending
// withdrawal has Cancel; a rejected one shows the reason.

import { CopyButton } from '../ui/CopyButton.jsx';
import { StatusMarker } from '../ui/StatusMarker.jsx';

const NUMERIC = new Set(['Amount', 'Fee', 'They receive']);

/** The shortened text and a button that copies the whole, or a dash. */
function Copyable({ short, full, label }) {
  return full ? <>{short}{' '}<CopyButton value={full} iconOnly label={label} /></> : '—';
}

/** list: the transactions presenter's list vm. onCancel(id) for pending withdrawals. */
export function TransactionTable({ list, onCancel }) {
  const withdrawals = list.kind === 'withdrawals';
  const head = withdrawals
    ? ['Time', 'Asset', 'Amount', 'Fee', 'They receive', 'To', 'Status', '']
    : ['Time', 'Asset', 'Amount', 'Method', 'Address', 'Hash', 'Status'];
  return (
    <table className={`table transactions-table transactions-${list.kind}`}>
      <caption className="sr-only">{withdrawals ? 'Your withdrawals, newest first' : 'Your deposits, newest first'}</caption>
      <thead>
        <tr>
          {head.map((label) => (
            <th key={label || 'actions'} scope="col" className={NUMERIC.has(label) ? 'num' : undefined}>{label || <span className="sr-only">Actions</span>}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {list.rows.length
          ? list.rows.map((r) => (
            <tr key={r.key}>
              <td className="t-mono">{r.time}</td>
              <td>{r.asset}</td>
              <td className={`num t-mono tone-${r.tone}`}>{r.amount}</td>
              {withdrawals
                ? (
                  <>
                    <td className="num t-mono">{r.fee}</td>
                    <td className="num t-mono">{r.receive ?? '—'}</td>
                    <td className="t-mono"><Copyable short={r.address} full={r.addressFull} label="Copy the address" /></td>
                    <td><StatusMarker status={r.status} />{r.reason ? <span className="transaction-reason">{r.reason}</span> : null}</td>
                    <td className="num">
                      {r.canCancel
                        ? <button type="button" className="link" disabled={r.cancelling} onClick={() => onCancel(r.key)}>{r.cancelling ? 'Cancelling…' : 'Cancel'}</button>
                        : null}
                    </td>
                  </>
                )
                : (
                  <>
                    <td>{r.method}</td>
                    <td className="t-mono"><Copyable short={r.address} full={r.addressFull} label="Copy the address" /></td>
                    <td className="t-mono"><Copyable short={r.hash} full={r.hashFull} label="Copy the hash" /></td>
                    <td><StatusMarker status={r.status} /></td>
                  </>
                )}
            </tr>
          ))
          : <tr><td colSpan={head.length} className="transactions-empty">{list.empty}</td></tr>}
      </tbody>
    </table>
  );
}

const ACCOUNT_HEAD = [['Time'], ['Type'], ['Asset'], ['Amount', 'num'], ['Fee', 'num'], ['Address'], ['Status']];

/** Deposits and withdrawals together, newest first, read-only (Admin · User). list: { rows, empty }. */
export function AccountTransactionTable({ list }) {
  return (
    <table className="table transactions-table transactions-account">
      <caption className="sr-only">Their deposits and withdrawals, newest first</caption>
      <thead>
        <tr>{ACCOUNT_HEAD.map(([label, cls]) => <th key={label} scope="col" className={cls}>{label}</th>)}</tr>
      </thead>
      <tbody>
        {list.rows.length
          ? list.rows.map((r) => (
            <tr key={r.key}>
              <td className="t-mono">{r.time}</td>
              <td>{r.type}</td>
              <td>{r.asset}</td>
              <td className={`num t-mono tone-${r.tone}`}>{r.amount}</td>
              <td className="num t-mono">{r.fee}</td>
              <td className="t-mono"><Copyable short={r.address} full={r.addressFull} label="Copy the address" /></td>
              <td><StatusMarker status={r.status} />{r.reason ? <span className="transaction-reason">{r.reason}</span> : null}</td>
            </tr>
          ))
          : <tr><td colSpan={ACCOUNT_HEAD.length} className="transactions-empty">{list.empty}</td></tr>}
      </tbody>
    </table>
  );
}
