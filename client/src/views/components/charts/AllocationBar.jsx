// AllocationBar (section 7, Patterns: Allocation bar; board Wallet): value
// per asset as one stacked bar with 2 px gaps in the fixed asset order, then
// a legend with the share and the USDT value. Plain HTML; the table below
// has every figure, so the bar itself is decoration for screen readers.
// A segment's width is computed (its flex-grow), the one inline style here.

/** vm: { segments: [{ key, asset, grow, label }], legend: [{ key, asset, code, share, value }], empty } */
export function AllocationBar({ vm }) {
  return (
    <section className="panel wallet-allocation" aria-labelledby="allocation-title">
      <h2 className="panel-label" id="allocation-title">Allocation by value</h2>
      {vm.empty
        ? <p className="allocation-empty">Nothing to show yet: the wallet is empty.</p>
        : (
          <>
            <div className="allocation-bar" aria-hidden="true">
              {vm.segments.map((s) => <span key={s.key} className={`allocation-segment asset-${s.asset}`} style={{ flexGrow: s.grow }} title={s.label} />)}
            </div>
            <ul className="plain allocation-legend">
              {vm.legend.map((l) => (
                <li key={l.key} className="allocation-item">
                  <span className={`allocation-swatch asset-${l.asset}`} aria-hidden="true" />
                  <strong className="allocation-code">{l.code}</strong>
                  <span className="allocation-share">{l.share}</span>
                  <span className="allocation-value t-mono"><span className="sr-only">{', worth '}</span>{l.value}<span className="sr-only">{' USDT'}</span></span>
                </li>
              ))}
            </ul>
          </>
        )}
      <p className="wallet-note">Values in USDT. The table below has every figure.</p>
    </section>
  );
}
