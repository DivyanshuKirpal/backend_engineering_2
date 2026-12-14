// CopyButton (section 5). Copying text is a browser action with no data
// change, so the button does it itself. Its "Copied" moment is view-only state
// that no presenter holds: useState, with a timer that an effect clears when
// the moment ends or the button goes away.

import { useEffect, useState } from 'react';
import { cx } from '../../cx.js';
import { Icon } from './Icon.jsx';

export function CopyButton({ value, label = 'Copy', iconOnly = false, className = '' }) {
  const [state, setState] = useState('idle'); // 'idle' | 'copied' | 'failed'

  useEffect(() => {
    if (state !== 'copied') return undefined;
    const timer = setTimeout(() => setState('idle'), 1600);
    return () => clearTimeout(timer);
  }, [state]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setState('copied');
    } catch {
      setState('failed');
    }
  };

  const text = state === 'copied' ? 'Copied' : state === 'failed' ? 'Select it to copy' : label;
  const name = state === 'copied' ? 'Copied' : iconOnly ? `${label} ${value}` : label;
  return (
    <button
      type="button"
      className={cx('copy-btn', { 'copy-icon-only': iconOnly }, className)}
      aria-label={name}
      data-copied={state === 'copied' ? 'true' : undefined}
      onClick={copy}
    >
      <Icon name="copy" size={14} />
      <span className={iconOnly ? 'copy-text sr-only' : 'copy-text'}>{text}</span>
    </button>
  );
}
