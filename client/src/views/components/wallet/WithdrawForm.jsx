// WithdrawForm and WithdrawalSummary (section 5; board Withdraw): the asset
// with what is free, a simulated address, the amount with the fee included
// (and Max), what leaves the wallet, the fee and what they receive, the 2FA
// code when two-factor is on, and the request button. Controlled inputs.

import { Field, NumberField } from '../ui/Field.jsx';
import { OtpInput } from '../ui/OtpInput.jsx';
import { AssetSelect } from './FundsParts.jsx';

/** What leaves the wallet, the network fee, and what the address receives. */
export function WithdrawalSummary({ s }) {
  return (
    <dl className="withdraw-summary">
      <div className="withdraw-summary-row"><dt>Leaves your wallet</dt><dd className="t-mono">{s.leaves}</dd></div>
      <div className="withdraw-summary-row"><dt>Network fee</dt><dd className="t-mono">{s.fee}</dd></div>
      <div className="withdraw-summary-row withdraw-summary-total"><dt>They receive</dt><dd className="t-mono">{s.receive}</dd></div>
    </dl>
  );
}

/** vm: the withdraw presenter's vm (status 'ready', KYC approved). */
export function WithdrawForm({ vm, actions }) {
  const submit = (e) => {
    e.preventDefault();
    actions.submit();
  };
  return (
    <form className="funds-section withdraw-form" noValidate aria-label={`Withdraw ${vm.code}`} aria-describedby={vm.formError ? 'withdraw-error' : undefined} onSubmit={submit}>
      {vm.formError ? <p className="auth-error withdraw-error" id="withdraw-error" role="alert">{vm.formError}</p> : null}
      <div className="withdraw-asset">
        <AssetSelect id="withdraw-asset" label="Asset" value={vm.code} options={vm.options} tile={vm.tile} onChange={actions.pick} />
        <p className="withdraw-free">{'Free '}<span className="t-mono withdraw-free-amount">{vm.free.amount}</span>{' '}{vm.free.asset}</p>
      </div>
      <Field
        id="withdraw-address"
        label="To address"
        value={vm.address.value}
        mono
        autocomplete="off"
        error={vm.address.error}
        hint={vm.address.hint}
        onInput={actions.setAddress}
      />
      <NumberField
        id="withdraw-amount"
        label="Amount, fee included"
        labelOutside
        unit={vm.code}
        value={vm.amount.value}
        placeholder={vm.amount.placeholder}
        error={vm.amount.error}
        onInput={actions.setAmount}
        trailing={<button type="button" className="max-btn" onClick={actions.max} aria-label={`Use all your free ${vm.code}`}>Max</button>}
      />
      <WithdrawalSummary s={vm.summary} />
      {vm.twoFactor
        ? (
          <div className="withdraw-code">
            <OtpInput id="withdraw-code" label="Authenticator code" value={vm.otp.value} error={vm.otp.error} hint={vm.otp.hint} onInput={actions.setCode} />
          </div>
        )
        : null}
      <button type="submit" className="btn btn-primary btn-lg btn-block withdraw-submit" disabled={vm.button.disabled}>{vm.button.label}</button>
      <p className="withdraw-note">{vm.note}</p>
    </form>
  );
}
