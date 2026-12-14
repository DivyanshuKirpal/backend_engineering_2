// TradePage (section 5; boards Trade and Trade · phone). On a wide screen:
// the market bar, then the chart over your orders, the price ladder, and the
// ticket over the tape, filling the window. Below 768 px: the price, Chart,
// Book and Trades tabs, a short order list, and a Buy and Sell bar that opens
// the ticket in a sheet. The market switcher sits in the header there: the
// page renders it through a portal into the slot TradeLayout gives it in the
// outlet context.

import { useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useOutletContext, useParams } from 'react-router';
import { usePresenter } from '../../../presenters/shared/usePresenter.js';
import { createTradePresenter, tradeTitle } from '../../../presenters/trade/trade.presenter.js';
import { ChartToolbar, PriceChart } from '../../components/charts/PriceChart.jsx';
import { PriceChange } from '../../components/market/PriceChange.jsx';
import { MarketHeader, HeaderMarketSwitch } from '../../components/trade/MarketHeader.jsx';
import { MarketStatusBanner } from '../../components/trade/MarketStatusBanner.jsx';
import { MyOrdersPanel } from '../../components/trade/MyOrdersPanel.jsx';
import { OrderBook } from '../../components/trade/OrderBook.jsx';
import { LoginToTradeCTA, OrderForm } from '../../components/trade/OrderForm.jsx';
import { RecentTrades } from '../../components/trade/RecentTrades.jsx';
import { Icon } from '../../components/ui/Icon.jsx';
import { Modal } from '../../components/ui/Overlay.jsx';
import { Tabs } from '../../components/ui/Tabs.jsx';
import { useMediaQuery } from '../../useMediaQuery.js';

export const styles = ['/styles/components/ladder.css', '/styles/components/chart.css', '/styles/components/orders.css', '/styles/pages/trade.css'];
export const title = (ctx) => tradeTitle(ctx.params.symbol);

const PHONE = '(max-width: 767px)';

function Waiting({ text }) {
  return <div className="panel-state" role="status"><span className="spinner" aria-hidden="true" />{text}</div>;
}

function Failed({ text, onRetry }) {
  return <div className="panel-state"><p>{text}</p><button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>Try again</button></div>;
}

function ChartPanel({ vm, actions, phone, tab = false }) {
  return (
    <section className="panel chart-panel" id="trade-chart" aria-labelledby={tab ? 'trade-tab-chart' : 'chart-title'} role={tab ? 'tabpanel' : undefined}>
      <div className="panel-head chart-head">
        {phone ? null : <h2 className="panel-label" id="chart-title">Price</h2>}
        <ChartToolbar vm={vm.chart} actions={actions.chart} readout={!phone} />
      </div>
      <PriceChart vm={vm.chart} actions={actions.chart} />
    </section>
  );
}

function GroupSelect({ book, actions }) {
  return (
    <div className="ladder-group">
      <label className="ladder-group-label" htmlFor="ladder-group">Group</label>
      <div className="select-wrap ladder-group-wrap">
        <select id="ladder-group" className="select ladder-group-select t-mono" value={book.group} onChange={(e) => actions.setGroup(e.target.value)}>
          {book.groups.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
        </select>
        <Icon name="chevron-down" size={14} className="select-chevron" />
      </div>
    </div>
  );
}

function LadderBody({ book, actions, onPick }) {
  if (book.status === 'ready') return <OrderBook vm={book} onPick={onPick} caption={book.caption} className="ladder-full" />;
  if (book.status === 'error') return <Failed text={book.error} onRetry={actions.book.retry} />;
  if (book.status === 'empty') return <div className="panel-state"><p>{book.empty}</p></div>;
  return <Waiting text="Loading the order book…" />;
}

function LadderPanel({ vm, actions, onPick, tab = false }) {
  const book = vm.book;
  return (
    <section className="panel ladder-panel" id="trade-book" aria-labelledby={tab ? 'trade-tab-book' : 'ladder-title'} role={tab ? 'tabpanel' : undefined}>
      <div className="panel-head">
        <h2 className="panel-label" id="ladder-title">Price ladder</h2>
        {book.groups ? <GroupSelect book={book} actions={actions.book} /> : null}
      </div>
      <LadderBody book={book} actions={actions} onPick={onPick} />
    </section>
  );
}

function TapePanel({ vm, actions, tab = false, base }) {
  return (
    <section className="panel tape-panel" id="trade-trades" aria-labelledby={tab ? 'trade-tab-trades' : 'tape-title'} role={tab ? 'tabpanel' : undefined}>
      <div className="panel-head">
        <h2 className="panel-label" id="tape-title">Tape</h2>
        <p className="tape-hint">colour = taker side</p>
      </div>
      <div className="tape-body"><RecentTrades vm={vm.trades} base={base} onRetry={actions.trades.retry} /></div>
    </section>
  );
}

function Ticket({ vm, actions, idPrefix }) {
  const form = vm.form;
  if (form.status === 'guest') return <LoginToTradeCTA vm={form} />;
  if (form.status !== 'ready') return <Waiting text="Loading…" />;
  return <OrderForm vm={form} actions={actions.form} idPrefix={idPrefix} />;
}

function Desk({ vm, actions }) {
  return (
    <div className="trade-grid">
      <div className="trade-col trade-col-main">
        <ChartPanel vm={vm} actions={actions} phone={false} />
        <MyOrdersPanel vm={vm.myOrders} actions={actions.myOrders} />
      </div>
      <LadderPanel vm={vm} actions={actions} onPick={actions.book.pick} />
      <div className="trade-col trade-col-side">
        <section className="panel ticket-panel" aria-labelledby="ticket-title">
          <h2 className="panel-label ticket-title" id="ticket-title">Order ticket</h2>
          <Ticket vm={vm} actions={actions} idPrefix="ticket" />
        </section>
        <TapePanel vm={vm} actions={actions} base={vm.base} />
      </div>
    </div>
  );
}

function Phone({ vm, actions }) {
  const header = vm.header;
  const { signedIn } = vm;
  // A ladder price on a phone also opens the ticket with it. Kept the same
  // function across renders, so the memoised ladder rows can skip theirs.
  const onPick = useCallback((price) => {
    actions.book.pick(price);
    if (signedIn) actions.openTicket();
  }, [actions, signedIn]);
  let panel;
  if (vm.tab === 'book') panel = <LadderPanel vm={vm} actions={actions} onPick={onPick} tab />;
  else if (vm.tab === 'trades') panel = <TapePanel vm={vm} actions={actions} tab base={vm.base} />;
  else panel = <ChartPanel vm={vm} actions={actions} phone tab />;
  return (
    <div className="trade-phone">
      <div className="phone-price">
        <h1 className="sr-only" id="market-title">{header.pair}</h1>
        <p className="phone-last">
          <span className="t-mono phone-last-price"><span className="sr-only">{`${header.pair} last price `}</span>{header.last}</span>
          <PriceChange change={header.change} />
        </p>
        <p className="phone-summary t-mono">{header.summary}</p>
      </div>
      <div className="phone-body">
        <Tabs items={vm.tabs.map((t) => ({ ...t, id: `trade-tab-${t.key}` }))} onSelect={actions.setTab} label="Chart, book or trades" className="tabs-large phone-tabs" />
        {panel}
        <MyOrdersPanel vm={vm.myOrders} actions={actions.myOrders} phone />
      </div>
      <div className="phone-bar">
        {vm.freeToTrade ? <p className="phone-free"><span>Free to trade</span><span className="t-mono">{vm.freeToTrade}</span></p> : null}
        {signedIn
          ? (
            <div className="phone-actions">
              <button type="button" className="btn btn-buy btn-lg" disabled={vm.halted} onClick={() => actions.openTicket('buy')}>Buy</button>
              <button type="button" className="btn btn-sell btn-lg" disabled={vm.halted} onClick={() => actions.openTicket('sell')}>Sell</button>
            </div>
          )
          : <div className="phone-actions"><a className="btn btn-primary btn-lg" href={`/login?next=${encodeURIComponent(`/trade/${vm.symbol}`)}`}>Log in to trade</a></div>}
      </div>
      {vm.sheet.open
        ? (
          <Modal title={vm.sheet.title} titleId="ticket-sheet-title" onClose={actions.closeTicket} className="ticket-sheet" closeLabel="Close the ticket">
            <div className="dialog-body"><Ticket vm={vm} actions={actions} idPrefix="sheet" /></div>
          </Modal>
        )
        : null}
    </div>
  );
}

function TradeView({ vm, actions, phone }) {
  if (vm.status === 'loading') return <div className="trade-page"><Waiting text="Loading the market…" /></div>;
  if (vm.status === 'error') return <div className="trade-page"><Failed text="The markets didn't load." onRetry={actions.retry} /></div>;
  if (vm.status === 'missing') {
    return (
      <div className="container page trade-missing">
        <h1 className="t-title">{`There's no ${vm.pair} market`}</h1>
        <p>It may have been delisted, or the address is mistyped.</p>
        <a className="btn btn-primary" href="/markets">See all markets</a>
      </div>
    );
  }
  return (
    <div className="trade-page">
      <MarketStatusBanner vm={vm.banner} />
      {phone ? <Phone vm={vm} actions={actions} /> : <><MarketHeader vm={vm.header} actions={actions.header} /><Desk vm={vm} actions={actions} /></>}
    </div>
  );
}

export default function TradePage() {
  const { symbol } = useParams();
  const { vm, actions } = usePresenter(createTradePresenter, [symbol]);
  const phone = useMediaQuery(PHONE);
  const { headerCenter } = useOutletContext();
  return (
    <>
      <TradeView vm={vm} actions={actions} phone={phone} />
      {headerCenter && phone && vm.status === 'ready' ? createPortal(<HeaderMarketSwitch vm={vm.header} actions={actions.header} />, headerCenter) : null}
    </>
  );
}
