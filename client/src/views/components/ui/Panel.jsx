// Panels (section 7, Shape): panel-coloured boxes with a 1 px border, an
// optional label row (13 px capitals) with something on its right, and an
// optional footer row of actions under a rule (the account forms). As a
// form, `onSubmit` handles Enter and the submit button.

import { cx } from '../../cx.js';

export function Panel({ label = null, labelId = null, aside = null, className = '', as: Tag = 'section', bodyClass = '', flush = false, foot = null, onSubmit = null, children }) {
  return (
    <Tag className={cx('panel', className)} aria-labelledby={label && labelId ? labelId : undefined} onSubmit={onSubmit ?? undefined} noValidate={Tag === 'form' ? true : undefined}>
      {label ? <div className="panel-head"><h2 className="panel-label" id={labelId ?? undefined}>{label}</h2>{aside}</div> : null}
      <div className={cx('panel-body', { 'panel-flush': flush }, bodyClass)}>{children}</div>
      {foot ? <div className="panel-foot">{foot}</div> : null}
    </Tag>
  );
}
