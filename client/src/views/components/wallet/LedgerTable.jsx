// LedgerTable (section 5; section 7, Order ledger and Ledger tab): one row per
// ledger entry, with the signed change to the free (available) and locked
// balance. LedgerTable shows the entries one order wrote (Trade, the order
// drawer); LedgerHistoryTable adds the time, the balance after each entry and
// its source (History).

/**
 * rows: [{ key, type, asset, available, locked }]. `heads` names the four
 * columns: the trade page's board says Type and Available, the order drawer's
 * Entry and Free.
 */
export function LedgerTable({ rows, caption, empty = 'No ledger entries yet.', heads = ['Type', 'Asset', 'Available', 'Locked'] }) {
  return (
    <table className="ledger-table">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr>
          <th scope="col">{heads[0]}</th>
          <th scope="col">{heads[1]}</th>
          <th scope="col" className="num">{heads[2]}</th>
          <th scope="col" className="num">{heads[3]}</th>
        </tr>
      </thead>
      <tbody>
        {rows.length
          ? rows.map((r) => (
            <tr key={r.key}>
              <td className="t-mono ledger-type">{r.type}</td>
              <td className="t-mono">{r.asset}</td>
              <td className="num t-mono">{r.available}</td>
              <td className="num t-mono">{r.locked}</td>
            </tr>
          ))
          : <tr><td colSpan={4} className="ledger-empty">{empty}</td></tr>}
      </tbody>
    </table>
  );
}

/**
 * The Ledger tab's table (section 7, Patterns: Ledger tab): every entry with
 * the change to free and locked, the balance after it, and its source.
 * rows: [{ key, time, type, asset, freeChange, lockedChange, freeAfter, lockedAfter, source: { label, href } }]
 */
export function LedgerHistoryTable({ rows, empty }) {
  return (
    <table className="table ledger-history">
      <caption className="sr-only">Ledger entries, newest first</caption>
      <thead>
        <tr>
          <th scope="col" className="col-time">Time</th>
          <th scope="col" className="col-type">Entry</th>
          <th scope="col" className="col-asset">Asset</th>
          <th scope="col" className="num col-free-change">Free change</th>
          <th scope="col" className="num col-locked-change">Locked change</th>
          <th scope="col" className="num col-free-after">Free after</th>
          <th scope="col" className="num col-locked-after">Locked after</th>
          <th scope="col" className="col-source">Source</th>
        </tr>
      </thead>
      <tbody>
        {rows.length
          ? rows.map((r) => (
            <tr key={r.key}>
              <td className="t-mono col-time">{r.time}</td>
              <td className="t-mono col-type">{r.type}</td>
              <td className="col-asset">{r.asset}</td>
              <td className="num t-mono col-free-change">{r.freeChange}</td>
              <td className="num t-mono col-locked-change">{r.lockedChange}</td>
              <td className="num t-mono col-free-after">{r.freeAfter}</td>
              <td className="num t-mono col-locked-after">{r.lockedAfter}</td>
              <td className="col-source">{r.source.href ? <a className="link" href={r.source.href}>{r.source.label}</a> : r.source.label}</td>
            </tr>
          ))
          : <tr><td colSpan={8} className="ledger-empty">{empty}</td></tr>}
      </tbody>
    </table>
  );
}
