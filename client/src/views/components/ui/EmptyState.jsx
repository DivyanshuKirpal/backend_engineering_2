// EmptyState (section 5; UI kit): an icon, a title, a line of help and an
// optional action. Skeleton: loading rows. ErrorState: what failed, and a way
// to try again.

import { cx } from '../../cx.js';
import { Icon } from './Icon.jsx';

export function EmptyState({ title, body, action = null, icon = 'list', className = '', headingLevel = 'h3' }) {
  const Heading = headingLevel;
  return (
    <div className={cx('empty-state', className)}>
      <Icon name={icon} size={22} className="empty-state-icon" />
      <Heading className="empty-state-title">{title}</Heading>
      {body ? <p>{body}</p> : null}
      {action}
    </div>
  );
}

// A loading placeholder is a fixed set of lines, named so React can tell them apart
const LINES = Array.from({ length: 12 }, (_, i) => `line-${i + 1}`);

/** Loading rows for a table or a panel (section 5, Skeleton). */
export function Skeleton({ lines = 4, label = 'Loading' }) {
  return (
    <div className="skeleton" role="status" aria-live="polite">
      <span className="sr-only">{label}</span>
      {LINES.slice(0, lines).map((key, i) => (
        <span key={key} className="skeleton-line" style={{ width: `${92 - (i % 3) * 14}%` }} aria-hidden="true" />
      ))}
    </div>
  );
}

/** ErrorState (section 5): what failed, and a way to try again. */
export function ErrorState({ title = 'This didn\'t load', body, onRetry }) {
  return (
    <div className="error-state" role="alert">
      <p className="error-state-title">{title}</p>
      {body ? <p>{body}</p> : null}
      {onRetry ? <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>Try again</button> : null}
    </div>
  );
}
