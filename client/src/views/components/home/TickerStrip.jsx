// TickerStrip (section 5): every market's last price and 24h change, live.

import { AssetIcon } from '../market/AssetIcon.jsx';
import { PriceChange } from '../market/PriceChange.jsx';

export function TickerStrip({ items }) {
  return (
    <section className="ticker-strip" aria-label="Live prices">
      <div className="container">
        <ul className="ticker-strip-list plain">
          {items.map((t) => (
            <li key={t.key}>
              <a className="ticker-cell" href={t.href} aria-label={`${t.pair}, ${t.name}, ${t.price}, ${t.change.label}. Trade it.`}>
                <AssetIcon tile={t.tile} />
                <span className="ticker-names" aria-hidden="true">
                  <span className="ticker-pair">{t.pair}</span>
                  <span className="ticker-name">{t.name}</span>
                </span>
                <span className="ticker-figures" aria-hidden="true">
                  <span className="ticker-price t-mono">{t.price}</span>
                  <PriceChange change={t.change} className="ticker-change" />
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
