// FeesPage (section 5): what trading and withdrawing cost, market by market
// and asset by asset. Not drawn yet: built from the wallet's fee tables.

import { createFeesPresenter } from '../../../presenters/info/fees.presenter.js';
import { usePresenter } from '../../../presenters/shared/usePresenter.js';
import { AssetIcon } from '../../components/market/AssetIcon.jsx';
import { ErrorState, Skeleton } from '../../components/ui/EmptyState.jsx';
import { StatusMarker } from '../../components/ui/StatusMarker.jsx';

export const styles = ['/styles/pages/info.css'];
export const title = () => 'Fees';

function TradingFees({ rows }) {
  return (
    <section className="panel info-panel" aria-labelledby="trading-fees">
      <div className="panel-head"><h2 className="panel-label" id="trading-fees">Trading</h2></div>
      <div className="table-wrap">
        <table className="table info-table">
          <caption className="sr-only">Fees and limits per market</caption>
          <thead>
            <tr>
              <th scope="col">Market</th>
              <th scope="col" className="num">Maker</th>
              <th scope="col" className="num">Taker</th>
              <th scope="col" className="num">Smallest order</th>
              <th scope="col" className="num">Smallest amount</th>
              <th scope="col" className="num">Price step</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key}>
                <th scope="row"><span className="info-asset"><AssetIcon tile={r.icon} size="sm" />{r.market}</span></th>
                <td className="num t-mono">{r.maker}</td>
                <td className="num t-mono">{r.taker}</td>
                <td className="num t-mono">{r.minOrder}</td>
                <td className="num t-mono">{r.minQty}</td>
                <td className="num t-mono">{r.tick}</td>
                <td><StatusMarker status={r.status} size="sm" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function FundingFees({ rows }) {
  return (
    <section className="panel info-panel" aria-labelledby="funding-fees">
      <div className="panel-head"><h2 className="panel-label" id="funding-fees">Deposits and withdrawals</h2></div>
      <div className="table-wrap">
        <table className="table info-table">
          <caption className="sr-only">Deposit and withdrawal fees per asset</caption>
          <thead>
            <tr>
              <th scope="col">Asset</th>
              <th scope="col">Deposits</th>
              <th scope="col" className="num">Withdrawal fee</th>
              <th scope="col" className="num">Smallest withdrawal</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key}>
                <th scope="row"><span className="info-asset"><AssetIcon tile={r.icon} size="sm" />{r.code}<span className="info-name">{r.name}</span></span></th>
                <td>{r.deposit}</td>
                <td className="num t-mono">{r.fee}</td>
                <td className="num t-mono">{r.min}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Body({ vm, actions }) {
  if (vm.status === 'error') return <ErrorState title="The fees didn't load" body="Check the connection and try again." onRetry={actions.retry} />;
  if (vm.status !== 'ready') return <Skeleton lines={8} label="Loading the fees" />;
  return (
    <>
      <TradingFees rows={vm.markets} />
      <div className="info-notes">
        <p><strong>{'Maker or taker. '}</strong>{'An order that waits on the book pays the maker rate when something fills it; an order that fills against the book on arrival pays the taker rate. A market order is always the taker.'}</p>
        <p><strong>{'Taken from what you receive. '}</strong>{'Buy BTC and the fee comes out of the BTC; sell it and the fee comes out of the USDT. Every fill writes the fee to your ledger as its own line.'}</p>
      </div>
      <FundingFees rows={vm.assets} />
      <p className="info-foot">All of it is demo money: no fee here is ever paid in anything real. A fee change applies to new trades only.</p>
    </>
  );
}

export default function FeesPage() {
  const { vm, actions } = usePresenter(createFeesPresenter);
  return (
    <div className="container page info-page fees-page">
      <div className="page-head">
        <h1 className="t-title">Fees</h1>
        <p>What each trade and each withdrawal costs. Deposits are free.</p>
      </div>
      <Body vm={vm} actions={actions} />
      <p className="undesigned-note">Not drawn yet: built from the wallet&apos;s fee tables.</p>
    </div>
  );
}
