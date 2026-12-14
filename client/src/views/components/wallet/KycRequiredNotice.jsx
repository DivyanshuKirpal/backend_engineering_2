// KycRequiredNotice (section 5; UI kit): shown on Withdraw until KYC is
// approved, with the way to start or finish it.

import { Icon } from '../ui/Icon.jsx';

/** vm: { title, body, actionLabel, href } */
export function KycRequiredNotice({ vm }) {
  return (
    <section className="kyc-notice" aria-label="Identity verification">
      <Icon name="id-card" size={20} className="kyc-notice-icon" />
      <div>
        <p><strong>{`${vm.title} `}</strong>{vm.body}</p>
        {vm.href ? <a className="btn btn-primary btn-md" href={vm.href}>{vm.actionLabel}</a> : null}
      </div>
    </section>
  );
}
