// BalanceOverviewCard (section 5; board Wallet, TOTAL VALUE): the wallet's
// value at live prices, split into what is free and what open orders and
// pending withdrawals hold.

/** vm: { total, free, held } as text. */
export function BalanceOverviewCard({ vm }) {
  return (
    <section className="panel wallet-total" aria-labelledby="wallet-total-title">
      <h2 className="panel-label" id="wallet-total-title">Total value</h2>
      <p className="wallet-total-value"><span className="wallet-total-amount">{vm.total}</span>{' '}<span className="wallet-total-unit">USDT</span></p>
      <dl className="wallet-split">
        <div>
          <dt>Free to use</dt>
          <dd><span className="wallet-split-amount">{vm.free}</span>{' '}<span className="wallet-split-unit">USDT</span></dd>
        </div>
        <div>
          <dt>Held in orders and withdrawals</dt>
          <dd><span className="wallet-split-amount">{vm.held}</span>{' '}<span className="wallet-split-unit">USDT</span></dd>
        </div>
      </dl>
      <p className="wallet-note">Held amounts are locked by your open orders and pending withdrawals, and come back when those close.</p>
    </section>
  );
}
