// MarketHeader and MarketSelector (section 5; board Trade): the pair as the
// page heading, the asset name as the market switcher, the live price and
// change, the 24-hour figures, and the market's rules in a plate on the right.
// On a phone the switcher moves into the header and the price takes a line of
// its own, as on the Trade · phone board.

import { cx } from '../../cx.js';
import { AssetIcon } from '../market/AssetIcon.jsx';
import { PriceChange } from '../market/PriceChange.jsx';
import { SearchInput } from '../ui/Field.jsx';
import { PopoverBackdrop, focusFirst } from '../ui/Popover.jsx';

/** The switcher's list of markets, with a search field. */
function SelectorPanel({ selector, actions, id }) {
  return (
    <>
      <PopoverBackdrop onClose={actions.closeSelector} />
      <div className="popover market-menu" id={id} role="dialog" aria-label="Switch market" ref={focusFirst} onKeyDown={(e) => e.key === 'Escape' && actions.closeSelector()}>
        <SearchInput id={`${id}-search`} label="Search markets" value={selector.query} placeholder="Search by name or code" onInput={actions.search} />
        {selector.empty ? <p className="popover-empty">{selector.empty}</p> : null}
        <ul className="plain market-menu-list">
          {selector.rows.map((r) => (
            <li key={r.key}>
              <a href={r.href} className={cx('market-menu-item', { current: r.current })} aria-current={r.current ? 'page' : undefined} onClick={actions.closeSelector}>
                <AssetIcon tile={r.tile} size="sm" />
                <span className="market-menu-name"><strong>{r.pair}</strong><span>{r.halted ? `${r.name} · halted` : r.name}</span></span>
                <span className="market-menu-price t-mono">{r.last}</span>
                <PriceChange change={r.change} />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

/** The asset name with a caret; it opens the switcher. */
function Switch({ vm, actions, id, label, className }) {
  return (
    <div className={cx('popover-anchor', className)}>
      <button
        type="button"
        className="market-switch"
        aria-expanded={String(vm.selector.open)}
        aria-controls={vm.selector.open ? id : undefined}
        aria-haspopup="dialog"
        onClick={actions.toggleSelector}
      >
        {label}
        <span className="market-caret" aria-hidden="true">▾</span>
        <span className="sr-only">, switch market</span>
      </button>
      {vm.selector.open ? <SelectorPanel selector={vm.selector} actions={actions} id={id} /> : null}
    </div>
  );
}

/** The phone header's middle: BTC/USDT ▾. */
export function HeaderMarketSwitch({ vm, actions }) {
  if (!vm) return null;
  return <Switch vm={vm} actions={actions} id="market-menu-phone" label={<span className="market-switch-pair">{vm.pair}</span>} className="market-switch-phone" />;
}

export function MarketHeader({ vm, actions }) {
  return (
    <section className="market-bar" aria-labelledby="market-title">
      <div className="market-id">
        <h1 className="market-pair" id="market-title">{vm.pair}</h1>
        <Switch vm={vm} actions={actions} id="market-menu" label={vm.name} className="market-switch-desk" />
      </div>
      <p className="market-price">
        <span className="market-last t-mono"><span className="sr-only">{'Last price '}</span>{vm.last}</span>
        <PriceChange change={vm.change} />
      </p>
      <p className="market-summary t-mono">{vm.summary}</p>
      <dl className="market-stats">
        {vm.stats.map((s) => <div key={s.key} className="market-stat"><dt>{s.label}</dt><dd className="t-mono">{s.value}</dd></div>)}
      </dl>
      <dl className="market-specs">
        {vm.specs.map((s) => (
          <div key={s.key} className={cx('market-spec', { 'market-spec-words': s.words })}>
            <dt title={s.title ?? undefined}>{s.label}</dt>
            <dd className={s.words ? undefined : 't-mono'}>{s.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
