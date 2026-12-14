// MarketTable, MarketRow and WatchlistStar (section 5; Markets board).
// Sortable columns are buttons in their headers with aria-sort. Rows are
// keyed by their market's symbol, so React keeps each row as the order changes.

import { cx } from '../../cx.js';
import { Icon } from '../ui/Icon.jsx';
import { StatusMarker } from '../ui/StatusMarker.jsx';
import { AssetIcon } from './AssetIcon.jsx';
import { PriceChange } from './PriceChange.jsx';

function SortHeader({ label, field, sort, onSort, className }) {
  const state = sort[field];
  return (
    <th scope="col" className={cx({ num: !className.includes('col-left') }, className)} aria-sort={state}>
      <button type="button" className="sort-btn" onClick={() => onSort(field)}>
        {label}
        <span className="sort-mark" aria-hidden="true">{state === 'ascending' ? '▲' : state === 'descending' ? '▼' : ''}</span>
      </button>
    </th>
  );
}

export function WatchlistStar({ row, onToggle }) {
  return (
    <button
      type="button"
      className={cx('star-btn', { starred: row.starred })}
      aria-pressed={String(row.starred)}
      aria-label={row.starLabel}
      onClick={() => onToggle(row.symbol)}
    >
      <Icon name={row.starred ? 'star-filled' : 'star'} size={18} />
    </button>
  );
}

function MarketRow({ r, actions }) {
  return (
    <tr className={cx('market-row', { halted: r.halted })}>
      <td className="col-star"><WatchlistStar row={r} onToggle={actions.toggleStar} /></td>
      <th scope="row" className="col-market">
        <a className="market-link" href={r.href}>
          <AssetIcon tile={r.tile} />
          <span className="market-names">
            <span className="market-pair">{r.pair}</span>
            <span className="market-name">{r.name}</span>
          </span>
        </a>
      </th>
      <td className="num col-last t-mono">{r.last}</td>
      <td className="col-change"><PriceChange change={r.change} /></td>
      <td className="num col-high t-mono">{r.high}</td>
      <td className="num col-low t-mono">{r.low}</td>
      <td className="num col-volume">
        <span className="volume-quote t-mono">{r.quoteVolume}</span>
        <span className="volume-base t-mono">{r.baseVolume}</span>
      </td>
      <td className="col-status"><StatusMarker status={r.status} size="sm" /></td>
      <td className="col-action">
        <a className={r.halted ? 'btn btn-quiet btn-row' : 'btn btn-secondary btn-row'} href={r.href} aria-label={`${r.action} ${r.pair}`}>{r.action}</a>
      </td>
    </tr>
  );
}

export function MarketTable({ vm, actions }) {
  return (
    <div className="table-wrap market-table-wrap">
      <table className="table market-table">
        <caption className="sr-only">Markets, with live prices. Sort by a column with its header.</caption>
        <thead>
          <tr>
            <th scope="col" className="col-star"><span className="sr-only">Watchlist</span></th>
            <th scope="col" className="col-market">Market</th>
            <SortHeader label="Last price" field="last" sort={vm.sort} onSort={actions.sortBy} className="col-last" />
            <SortHeader label="24h change" field="change" sort={vm.sort} onSort={actions.sortBy} className="col-change col-left" />
            <SortHeader label="24h high" field="high" sort={vm.sort} onSort={actions.sortBy} className="col-high" />
            <SortHeader label="24h low" field="low" sort={vm.sort} onSort={actions.sortBy} className="col-low" />
            <SortHeader label="24h volume" field="volume" sort={vm.sort} onSort={actions.sortBy} className="col-volume" />
            <th scope="col" className="col-status">Status</th>
            <th scope="col" className="col-action"><span className="sr-only">Trade</span></th>
          </tr>
        </thead>
        <tbody>
          {vm.rows.map((r) => <MarketRow key={r.key} r={r} actions={actions} />)}
        </tbody>
      </table>
    </div>
  );
}
