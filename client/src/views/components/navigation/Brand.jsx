// The Orichal mark and wordmark (section 7, Name and mark).

import { Icon } from '../ui/Icon.jsx';

export function Brand({ href = '/', label = 'Orichal home', tag = null, onInk = false }) {
  return (
    <a className={onInk ? 'brand brand-on-ink' : 'brand'} href={href} aria-label={label}>
      <Icon name="mark" size={22} className="brand-mark" />
      <span className="wordmark" aria-hidden="true">ORICHAL</span>
      {tag ? <span className="brand-tag" aria-hidden="true">{tag}</span> : null}
    </a>
  );
}
