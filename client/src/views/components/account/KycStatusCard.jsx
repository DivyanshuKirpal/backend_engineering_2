// KycStatusCard (section 5): the account's identity check. On Withdraw (board
// "Identity verified") it is a card with its marker, a title and what it
// means there. On Verification the board draws it as a panel: the status,
// then the three steps with the one you are at marked "now".

import { cx } from '../../cx.js';
import { Icon } from '../ui/Icon.jsx';
import { StatusMarker } from '../ui/StatusMarker.jsx';

/** vm: { status: { label, marker, tone }, title, body } */
export function KycStatusCard({ vm }) {
  return (
    <section className={cx('panel kyc-card', `kyc-card-${vm.status.tone}`)} aria-labelledby="kyc-card-title">
      <span className="kyc-card-mark" aria-hidden="true">{vm.status.marker === 'tick' ? <Icon name="check" size={16} /> : null}</span>
      <div>
        <h2 className="kyc-card-title" id="kyc-card-title">{vm.title}<span className="sr-only">{`: ${vm.status.label}`}</span></h2>
        <p className="kyc-card-body">{vm.body}</p>
      </div>
    </section>
  );
}

/** vm: { badge, steps: [{ key, number, title, body, state, when }], rejected?, approved? } */
export function KycStatusPanel({ vm }) {
  return (
    <section className="panel kyc-panel" aria-labelledby="kyc-status-label">
      <div className="panel-head kyc-panel-head">
        <h2 className="panel-label" id="kyc-status-label">Status</h2>
        <StatusMarker status={vm.badge} />
      </div>
      <ol className="kyc-steps">
        {vm.steps.map((s) => (
          <li key={s.key} className={cx('kyc-step', `kyc-step-${s.state}`)} aria-current={s.state === 'now' ? 'step' : undefined}>
            <p className="kyc-step-number t-mono">{s.when ? `${s.number} · ${s.when}` : s.number}</p>
            <h3 className="kyc-step-title">{s.title}</h3>
            <p className="kyc-step-body">{s.body}</p>
          </li>
        ))}
      </ol>
      {vm.rejected ? <p className="kyc-panel-note tone-sell">{vm.rejected}</p> : null}
      {vm.approved
        ? <p className="kyc-panel-note">{`${vm.approved.text} `}<a className="link" href={vm.approved.href}>{vm.approved.label}</a></p>
        : null}
    </section>
  );
}
