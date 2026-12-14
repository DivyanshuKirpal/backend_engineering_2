// TwoFactorCard (section 5; board Account · Security): whether two-factor is
// on, since when, and the button that turns it off or on.

import { cx } from '../../cx.js';
import { Icon } from '../ui/Icon.jsx';

/** The board's tick: bold, with round ends, filling the green square. */
function Tick() {
  return (
    <svg viewBox="0 0 25 25" width={25} height={25}>
      <path d="M6.2 12.9l4.4 4.3 8.2-8.4" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** tf: { on, title, body, action }. */
export function TwoFactorCard({ tf, openTwoFactor }) {
  return (
    <section className="panel twofa-card" aria-labelledby="twofa-card-title">
      <span className={cx('twofa-mark', { on: tf.on })} aria-hidden="true">{tf.on ? <Tick /> : <Icon name="lock" size={15} />}</span>
      <div className="twofa-text">
        <h2 className="twofa-title" id="twofa-card-title">{tf.title}</h2>
        <p>{tf.body}</p>
      </div>
      <button type="button" className={cx('btn', tf.on ? 'btn-secondary' : 'btn-primary')} onClick={openTwoFactor}>{tf.action}</button>
    </section>
  );
}
