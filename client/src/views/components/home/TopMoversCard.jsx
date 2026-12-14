// TopMoversCard (section 5): one of the three cards under "The last 24 hours":
// gainers and losers with price and change, or the most traded by volume.

import { AssetIcon } from '../market/AssetIcon.jsx';
import { PriceChange } from '../market/PriceChange.jsx';

export function TopMoversCard({ id, label, rows, kind, empty }) {
  return (
    <section className="movers-card panel" aria-labelledby={id}>
      <h3 className="panel-label movers-label" id={id}>{label}</h3>
      {rows.length
        ? (
          <ul className="plain movers-list">
            {rows.map((r) => (
              <li key={r.key}>
                <a className="movers-row" href={r.href}>
                  <AssetIcon tile={r.tile} size="sm" />
                  <span className="movers-pair">{r.pair}</span>
                  {kind === 'volume'
                    ? <><span className="movers-figure t-mono">{r.volume}</span><span className="movers-unit">USDT</span></>
                    : <><span className="movers-figure t-mono">{r.price}</span><PriceChange change={r.change} className="movers-change" /></>}
                </a>
              </li>
            ))}
          </ul>
        )
        : <p className="movers-empty">{empty}</p>}
    </section>
  );
}
