// WithdrawalQueueTable (section 5; board Admin · Withdrawals): each request
// with when it came and how long it has waited, who sent it and their
// identity check, the amounts, the address (copyable) and the decision.

import { cx } from '../../cx.js';
import { CopyButton } from '../ui/CopyButton.jsx';
import { StatusMarker } from '../ui/StatusMarker.jsx';

function Decision({ r, completed }) {
  return (
    <td className="num col-decision">
      <span className="t-mono">{r.decided ?? '—'}</span>
      {completed
        ? (r.hash ? <span className="wd-sub t-mono" title={r.hashFull}>{r.hash}</span> : null)
        : (r.reason ? <span className="wd-sub wd-reason">{r.reason}</span> : null)}
    </td>
  );
}

/** vm: the withdrawals presenter's vm; askApprove(id), startReject(id). */
export function WithdrawalQueueTable({ vm, askApprove, startReject }) {
  const pending = vm.tab === 'pending';
  const completed = vm.tab === 'completed';
  return (
    <table className="table withdrawals-table">
      <caption className="sr-only">{pending ? 'Withdrawals waiting, oldest first' : `${completed ? 'Completed' : 'Rejected'} withdrawals, newest first`}</caption>
      <thead>
        <tr>
          <th scope="col" className="col-requested">Requested</th>
          <th scope="col" className="col-user">User</th>
          <th scope="col" className="col-asset">Asset</th>
          <th scope="col" className="num col-amount">Amount</th>
          <th scope="col" className="num col-fee">Fee</th>
          <th scope="col" className="num col-receive">They receive</th>
          <th scope="col" className="col-address">To address</th>
          <th scope="col" className="num col-decision">{pending ? 'Decision' : completed ? 'Sent' : 'Rejected'}</th>
        </tr>
      </thead>
      <tbody>
        {vm.rows.length
          ? vm.rows.map((r) => (
            <tr key={r.key}>
              <td className="col-requested">
                <span className="t-mono">{r.requested}</span>
                {r.waited ? <span className={cx('wd-sub', { 'queue-wait-oldest': r.oldest })}>{r.waited}</span> : null}
              </td>
              <th scope="row" className="col-user">
                <span>{r.user}</span>
                <StatusMarker status={r.kyc} size="sm" className="wd-kyc" />
              </th>
              <td className="wd-asset">{r.asset}</td>
              <td className="num t-mono">{r.amount}</td>
              <td className="num t-mono">{r.fee}</td>
              <td className="num t-mono wd-receive">{r.receive}</td>
              <td className="col-address">
                <span className="t-mono">{r.address}</span>
                {r.addressFull ? <CopyButton value={r.addressFull} iconOnly label="Copy the address" /> : null}
              </td>
              {pending
                ? (
                  <td className="num col-decision">
                    <div className="wd-actions">
                      <button type="button" className="btn btn-buy btn-sm" disabled={r.busy} aria-label={`Approve ${r.user}'s withdrawal`} onClick={() => askApprove(r.key)}>Approve</button>
                      <button type="button" className="btn btn-danger-outline btn-sm" disabled={r.busy} aria-label={`Reject ${r.user}'s withdrawal`} onClick={() => startReject(r.key)}>Reject</button>
                    </div>
                  </td>
                )
                : <Decision r={r} completed={completed} />}
            </tr>
          ))
          : <tr><td colSpan={8} className="wd-empty">{vm.empty}</td></tr>}
      </tbody>
    </table>
  );
}
