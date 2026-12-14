// AssetBalanceTable (section 5; board Wallet, BALANCES): total, free and
// held per asset, its value in USDT, and links to deposit, withdraw or trade.
// Withdraw is grey text, not a link, when there is nothing free to withdraw.

import { AssetIcon } from '../market/AssetIcon.jsx';
import { Checkbox } from '../ui/Field.jsx';

function Actions({ r }) {
  return (
    <span className="balance-actions">
      {r.deposit ? <a className="link" href={r.deposit}>{'Deposit'}<span className="sr-only">{` ${r.code}`}</span></a> : null}
      {r.withdraw
        ? <a className="link" href={r.withdraw}>{'Withdraw'}<span className="sr-only">{` ${r.code}`}</span></a>
        : <span className="link-off" title={r.withdrawNote}>{'Withdraw'}<span className="sr-only">{`: ${r.withdrawNote}`}</span></span>}
      <a className="link" href={r.trade}>{'Trade'}<span className="sr-only">{` ${r.code}`}</span></a>
    </span>
  );
}

/** vm: the wallet presenter's vm. actions: { setHideSmall }. */
export function AssetBalanceTable({ vm, actions }) {
  return (
    <section className="panel wallet-balances" aria-labelledby="balances-title">
      <div className="panel-head">
        <h2 className="panel-label" id="balances-title">Balances</h2>
        <Checkbox id="hide-small" label="Hide small balances" checked={vm.hideSmall} onChange={actions.setHideSmall} />
      </div>
      <div className="table-wrap">
        <table className="table balances-table">
          <caption className="sr-only">Your balances, valued in USDT</caption>
          <thead>
            <tr>
              <th scope="col" className="col-asset">Asset</th>
              <th scope="col" className="num col-total">Total</th>
              <th scope="col" className="num col-free">Free</th>
              <th scope="col" className="num col-held">In orders</th>
              <th scope="col" className="num col-value">Value · USDT</th>
              <th scope="col" className="col-actions"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {vm.rows.length
              ? vm.rows.map((r) => (
                <tr key={r.key}>
                  <th scope="row" className="col-asset">
                    <span className="balance-asset">
                      <AssetIcon tile={r.tile} />
                      <span className="balance-name"><span className="balance-code">{r.code}</span><span className="balance-full">{r.name}</span></span>
                    </span>
                  </th>
                  <td className="num t-mono col-total">{r.total}</td>
                  <td className="num t-mono col-free">{r.free}</td>
                  <td className="num t-mono col-held">{r.held}</td>
                  <td className="num t-mono col-value">{r.value}</td>
                  <td className="col-actions"><Actions r={r} /></td>
                </tr>
              ))
              : <tr><td colSpan={6} className="balances-empty">Every balance is worth under 1 USDT. Untick &quot;Hide small balances&quot; to see them.</td></tr>}
          </tbody>
        </table>
      </div>
      {vm.hiddenCount && vm.rows.length
        ? <p className="balances-hidden">{`${vm.hiddenCount} small ${vm.hiddenCount === 1 ? 'balance is' : 'balances are'} hidden.`}</p>
        : null}
    </section>
  );
}
