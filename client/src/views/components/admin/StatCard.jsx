// StatCard (section 5; board Admin · Dashboard): a label, a big number with
// its unit, and a line under it: a change in its tone, or how long the
// oldest item has waited. A queue with something waiting is outlined in brass.

import { cx } from '../../cx.js';
import { Icon } from '../ui/Icon.jsx';

/** c: { key, label, value, unit?, delta?: { text, tone }, note?, wait?, alert? } */
export function StatCard({ c }) {
  return (
    <section className={cx('panel stat-card', { 'stat-card-alert': c.alert })} aria-labelledby={`stat-${c.key}`}>
      <h2 className="stat-label" id={`stat-${c.key}`}>{c.label}</h2>
      <p className="stat-value">{c.value}{c.unit ? <span className="stat-unit">{c.unit}</span> : null}</p>
      {c.wait
        ? <p className="stat-note stat-wait"><Icon name="clock" size={14} />{c.wait}</p>
        : <p className="stat-note">{c.delta ? <strong className={`stat-delta tone-${c.delta.tone}`}>{c.delta.text}</strong> : null}{c.delta ? ' ' : null}{c.note}</p>}
    </section>
  );
}
