// PriceChange (section 5): a signed percentage with an arrow, in the tone the
// presenter picked: ▲ +1.84% or ▼ −2.31%. The arrow is decoration; the sign
// and an accessible label carry the direction.

import { cx } from '../../cx.js';

/** change: { arrow, text, tone, label } from number.format.change(). */
export function PriceChange({ change: { arrow, text, tone, label }, className = '' }) {
  return (
    <span className={cx('change', `tone-${tone}`, 't-mono', className)}>
      {arrow ? <span className="change-arrow" aria-hidden="true">{arrow}</span> : null}
      <span aria-hidden="true">{text}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}
