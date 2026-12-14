// RejectReasonModal (section 5): turning something down with the reason the
// person will see, typed or picked from a few common ones. KYC review and
// withdrawals both use it, and Admin · User freezes and unfreezes with it.
// Not drawn yet: it follows the confirm dialog.

import { Field } from '../ui/Field.jsx';
import { Modal } from '../ui/Overlay.jsx';

/** A callback ref: the reason's field gets the focus once, after the dialog has placed its own. */
function focusReason(el) {
  if (!el || el.focusedOnce) return;
  el.focusedOnce = true;
  requestAnimationFrame(() => el.querySelector('input')?.focus());
}

/**
 * r: { title, hint, reason, error, busy, suggestions: [string] }, and
 * optionally body (a line above the field), confirmLabel, busyLabel,
 * cancelLabel and tone ('danger', the default, or 'primary').
 */
export function RejectReasonModal({ r, onInput, onConfirm, onCancel }) {
  const { confirmLabel = 'Reject', busyLabel = 'Rejecting…', cancelLabel = 'Keep reviewing', tone = 'danger' } = r;
  const submit = (e) => {
    e.preventDefault();
    onConfirm();
  };
  return (
    <Modal title={r.title} titleId="reject-title" onClose={onCancel} className="reject-dialog">
      <form className="dialog-form" noValidate onSubmit={submit}>
        <div className="dialog-body">
          {r.body ? <p>{r.body}</p> : null}
          <div ref={focusReason}>
            <Field id="reject-reason" label="Reason" value={r.reason} error={r.error} hint={r.hint} autocomplete="off" maxlength={200} disabled={r.busy} onInput={onInput} />
          </div>
          {r.suggestions?.length
            ? (
              <div className="reject-suggestions" role="group" aria-label="Common reasons">
                {r.suggestions.map((s) => <button key={s} type="button" className="btn btn-quiet btn-xs" onClick={() => onInput(s)}>{s}</button>)}
              </div>
            )
            : null}
        </div>
        <div className="dialog-actions">
          <button type="button" className="btn btn-secondary" onClick={onCancel}>{cancelLabel}</button>
          <button type="submit" className={tone === 'danger' ? 'btn btn-danger-outline' : 'btn btn-primary'} disabled={r.busy}>{r.busy ? busyLabel : confirmLabel}</button>
        </div>
      </form>
    </Modal>
  );
}
