// Drawer, Modal and ConfirmDialog (section 5). Each is a real dialog: it
// takes focus when it opens, keeps Tab inside, closes on Escape or the
// backdrop, and gives focus back to whatever opened it. The focus moves in a
// layout effect, before the browser paints, and back in its cleanup.

import { useLayoutEffect, useRef } from 'react';
import { cx } from '../../cx.js';
import { Icon } from './Icon.jsx';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function trap(e, onClose) {
  if (e.key === 'Escape') {
    e.stopPropagation();
    onClose();
    return;
  }
  if (e.key !== 'Tab') return;
  const items = [...e.currentTarget.querySelectorAll(FOCUSABLE)];
  if (!items.length) return;
  const first = items[0];
  const last = items[items.length - 1];
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
}

function Dialog({ kind, title, titleId, onClose, className = '', labelExtra = null, closeLabel = 'Close', children }) {
  const panel = useRef(null);

  useLayoutEffect(() => {
    const previous = document.activeElement;
    const el = panel.current;
    (el.querySelector('[data-autofocus]') ?? el.querySelector('.dialog-title') ?? el).focus({ preventScroll: true });
    return () => {
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);

  return (
    <div className={cx('overlay', `overlay-${kind}`)}>
      <div className="overlay-scrim" aria-hidden="true" onClick={onClose} />
      <div
        className={cx('dialog', `dialog-${kind}`, className)}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        ref={panel}
        onKeyDown={(e) => trap(e, onClose)}
      >
        <div className="dialog-head">
          <h2 className="dialog-title" id={titleId} tabIndex={-1}>{title}{labelExtra}</h2>
          <button type="button" className="dialog-close" aria-label={closeLabel} onClick={onClose}><Icon name="cross" size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export const Drawer = (props) => <Dialog {...props} kind="drawer" />;
export const Modal = (props) => <Dialog {...props} kind="modal" />;

/** A yes-or-no question. `tone: 'danger'` draws the confirm button outlined in red. */
export function ConfirmDialog({ title, body, confirmLabel, cancelLabel = 'Keep it', tone = 'primary', busy = false, onConfirm, onCancel, titleId = 'confirm-title', children = null }) {
  return (
    <Modal title={title} titleId={titleId} onClose={onCancel} className="dialog-confirm">
      <div className="dialog-body">
        {body ? <p>{body}</p> : null}
        {children}
      </div>
      <div className="dialog-actions">
        <button type="button" className="btn btn-secondary" onClick={onCancel}>{cancelLabel}</button>
        <button
          type="button"
          className={tone === 'danger' ? 'btn btn-danger-outline' : tone === 'buy' ? 'btn btn-buy' : 'btn btn-primary'}
          disabled={busy}
          data-autofocus="true"
          onClick={onConfirm}
        >
          {busy ? 'Working…' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
