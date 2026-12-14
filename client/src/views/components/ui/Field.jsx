// Fields (UI kit, "Fields"; section 5: Input, SearchInput, Checkbox). Every
// field has a real <label>, its hint and error are tied to it with
// aria-describedby, and an error sets aria-invalid.
//
// Controlled inputs: the value always comes from the presenter's vm, and
// onChange (which React fires on every key, like the input event) passes the
// typed text back to an action, which updates the vm. React then renders the
// input with the new value.

import { cx } from '../../cx.js';
import { Icon } from './Icon.jsx';

const describedBy = (id, hint, error, extra = null) => [hint ? `${id}-hint` : null, error ? `${id}-error` : null, extra].filter(Boolean).join(' ') || undefined;

function Messages({ id, hint, error }) {
  return (
    <>
      {error ? <p id={`${id}-error`} className="field-error">{error}</p> : null}
      {hint ? <p id={`${id}-hint`} className="field-hint">{hint}</p> : null}
    </>
  );
}

/**
 * A labelled text input. `trailing` is a node inside the field's right edge
 * (Show, Max); `describedBy` names another element that describes it.
 */
export function Field({
  id, label, value, type = 'text', placeholder, hint, error, autocomplete, inputmode, required = false,
  disabled = false, readOnly = false, mono = false, trailing = null, onInput, onBlur, onKeyDown, labelExtra = null, maxlength,
  describedBy: extraDescription = null,
}) {
  return (
    <div className={cx('field', { 'field-invalid': error })}>
      <div className="field-label-row">
        <label className="field-label" htmlFor={id}>{label}</label>
        {labelExtra}
      </div>
      <div className={cx('input-wrap', { 'has-trailing': trailing })}>
        <input
          id={id}
          type={type}
          value={value ?? ''}
          placeholder={placeholder}
          autoComplete={autocomplete}
          inputMode={inputmode}
          required={required}
          disabled={disabled}
          readOnly={readOnly || !onInput}
          maxLength={maxlength}
          className={cx('input', { 't-mono': mono })}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy(id, hint, error, extraDescription)}
          onChange={onInput ? (e) => onInput(e.target.value) : undefined}
          onBlur={onBlur}
          onKeyDown={onKeyDown}
        />
        {trailing}
      </div>
      <Messages id={id} hint={hint} error={error} />
    </div>
  );
}

export function SearchInput({ id, label, value, placeholder, onInput }) {
  return (
    <div className="search">
      <label className="sr-only" htmlFor={id}>{label}</label>
      <Icon name="search" size={16} className="search-icon" />
      <input id={id} type="search" value={value ?? ''} placeholder={placeholder} className="search-input" autoComplete="off" onChange={(e) => onInput(e.target.value)} />
    </div>
  );
}

export function Checkbox({ id, label, checked, onChange, hint, error, disabled = false, children = null }) {
  return (
    <div className={cx('check', { 'field-invalid': error })}>
      <input
        id={id}
        type="checkbox"
        checked={Boolean(checked)}
        disabled={disabled}
        className="check-input"
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy(id, hint, error)}
        onChange={(e) => onChange(e.target.checked)}
      />
      <label htmlFor={id} className="check-label">{children ?? label}</label>
      <Messages id={id} hint={hint} error={error} />
    </div>
  );
}
