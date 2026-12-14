// OtpInput (section 5; UI kit, "Six-digit code"). One real input, so screen
// readers, autofill (one-time-code) and paste all work as usual; the six boxes
// drawn over it are decoration. The box after the typed digits gets the ink frame.
// Controlled: the digits come from the vm, and each change passes the digits back.

import { cx } from '../../cx.js';

// The boxes are fixed slots, named so React can tell them apart
const SLOTS = ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8'];

export function OtpInput({ id, label, value, onInput, error, hint, length = 6, disabled = false, inputRef = null }) {
  const digits = String(value ?? '').replace(/\D/g, '').slice(0, length);
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(' ') || undefined;
  return (
    <div className={cx('field', 'otp', { 'field-invalid': error })}>
      <label className="field-label" htmlFor={id}>{label}</label>
      <div className="otp-boxes">
        <input
          id={id}
          ref={inputRef}
          value={digits}
          disabled={disabled}
          className="otp-input"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]*"
          maxLength={length}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          onChange={(e) => onInput(e.target.value.replace(/\D/g, '').slice(0, length))}
        />
        {SLOTS.slice(0, length).map((slot, i) => (
          <span key={slot} className={cx('otp-box', { filled: i < digits.length, active: i === Math.min(digits.length, length - 1) && !disabled })} aria-hidden="true">
            {digits[i] ?? ''}
          </span>
        ))}
      </div>
      {error ? <p id={`${id}-error`} className="field-error">{error}</p> : null}
      {hint ? <div id={`${id}-hint`} className="field-hint otp-hint">{hint}</div> : null}
    </div>
  );
}
