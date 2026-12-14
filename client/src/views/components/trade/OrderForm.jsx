// OrderForm, PercentButtons, OrderSummary and LoginToTradeCTA (section 5;
// section 7, Order ticket; board Trade, the ORDER TICKET panel). The form only
// forwards what is typed and clicked; the presenter checks and sends it.
// Controlled inputs: each field shows the presenter's value.

import { cx } from '../../cx.js';
import { NumberField } from '../ui/Field.jsx';
import { Tabs } from '../ui/Tabs.jsx';

/** 25, 50, 75 or 100% of the free balance; lit only when the amount is that share. */
export function PercentButtons({ shares, onShare, disabled }) {
  return (
    <div className="share-group" role="group" aria-label="Share of your free balance">
      {shares.map((s) => (
        <button
          key={s.key}
          type="button"
          className={cx('share-btn', 't-mono', { current: s.current })}
          aria-pressed={String(s.current)}
          aria-label={s.name}
          disabled={disabled}
          onClick={() => onShare(s.key)}
        >
          {s.label}
        </button>
      ))}
    </div>
  );
}

/** What the engine will do, and the most the fee can be. */
export function OrderSummary({ vm }) {
  return (
    <>
      <div className="engine-box">
        <h3 className="engine-title">What the engine will do</h3>
        <p className="engine-text">{vm.engine}</p>
      </div>
      <p className="ticket-fee"><span>Fee, at most</span><span className="t-mono">{vm.fee ?? '—'}</span></p>
    </>
  );
}

/** In place of the form when logged out. Not drawn on the boards. */
export function LoginToTradeCTA({ vm }) {
  return (
    <div className="login-cta">
      <p className="login-cta-title">{`Log in to trade ${vm.pair}`}</p>
      <p className="login-cta-body">Demo accounts start with 10,000 USDT of simulated money. Nothing here is real.</p>
      <a className="btn btn-primary btn-block" href={`/login?next=${encodeURIComponent(vm.next)}`}>Log in</a>
      <a className="btn btn-secondary btn-block" href="/register">Create account</a>
      <p className="undesigned-note">Not drawn yet: the ticket for a visitor who isn&apos;t logged in.</p>
    </div>
  );
}

/** vm: the order form presenter's vm (status 'ready'). `idPrefix` keeps ids unique. */
export function OrderForm({ vm, actions, idPrefix = 'ticket' }) {
  const id = (name) => `${idPrefix}-${name}`;
  const submit = (e) => {
    e.preventDefault();
    actions.submit();
  };
  return (
    <form className="ticket" noValidate aria-describedby={vm.formError ? id('error') : undefined} onSubmit={submit}>
      <Tabs items={vm.sides} onSelect={actions.setSide} label="Buy or sell" variant="side" className="ticket-sides" />
      <div className="ticket-type-row">
        <Tabs items={vm.types} onSelect={actions.setType} label="Order type" variant="underline" />
        <p className="ticket-free">{'Free '}<span className="t-mono ticket-free-amount">{vm.free.amount}</span>{' '}<span className="ticket-free-asset">{vm.free.asset}</span></p>
      </div>
      <NumberField
        id={id('price')}
        label="Price"
        unit={vm.price.unit}
        value={vm.price.value}
        placeholder={vm.price.placeholder}
        disabled={vm.price.disabled}
        error={vm.price.error}
        onInput={actions.setPrice}
      />
      <NumberField
        id={id('amount')}
        label="Amount"
        unit={vm.quantity.unit}
        value={vm.quantity.value}
        placeholder={vm.quantity.placeholder}
        disabled={vm.quantity.disabled}
        error={vm.quantity.error}
        onInput={actions.setQuantity}
      />
      <PercentButtons shares={vm.shares} onShare={actions.useShare} disabled={vm.sharesDisabled} />
      <NumberField
        id={id('total')}
        label="Total"
        unit={vm.total.unit}
        value={vm.total.value}
        placeholder={vm.total.placeholder}
        disabled={vm.total.disabled}
        error={vm.total.error}
        onInput={actions.setTotal}
      />
      <OrderSummary vm={vm} />
      {vm.formError ? <p className="field-error ticket-error" id={id('error')} role="alert">{vm.formError}</p> : null}
      <button
        type="submit"
        className={cx('btn btn-lg btn-block ticket-submit', vm.button.tone === 'muted' ? 'btn-muted' : `btn-${vm.button.tone}`)}
        disabled={vm.button.disabled}
        aria-busy={vm.busy ? 'true' : undefined}
      >
        {vm.button.label}
      </button>
    </form>
  );
}
