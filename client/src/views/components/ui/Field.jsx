// Fields (UI kit, "Fields"; section 5: Input, NumberInput, Select, SearchInput,
// Checkbox and RadioCards). Every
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

/**
 * A number field with its label inside on the left and a unit on the right
 * (UI kit, "Number with unit"; the order ticket), or with the label above it
 * (`labelOutside`, as on Deposit and Withdraw). `beside` sits to the box's
 * right, such as the deposit button. Decimal text, never an
 * <input type=number>, so values keep their exact digits.
 */
export function NumberField({
  id, label, value, unit, error, hint, disabled = false, readOnly = false, onInput, onBlur, trailing = null, placeholder = '', labelOutside = false,
  beside = null,
}) {
  const box = (
    <div className="number-box">
      {labelOutside ? null : <label className="number-label" htmlFor={id}>{label}</label>}
      <input
        id={id}
        value={value ?? ''}
        placeholder={placeholder}
        disabled={disabled}
        readOnly={readOnly || !onInput}
        className="number-input t-mono"
        inputMode="decimal"
        autoComplete="off"
        spellCheck="false"
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy(id, hint, error)}
        onChange={onInput ? (e) => onInput(e.target.value) : undefined}
        onBlur={onBlur}
      />
      {unit ? <span className="number-unit" aria-hidden="true">{unit}</span> : null}
      {trailing}
    </div>
  );
  return (
    <div className={cx('number-field', { 'field-invalid': error, 'is-disabled': disabled, 'number-field-outside': labelOutside })}>
      {labelOutside ? <label className="field-label" htmlFor={id}>{label}</label> : null}
      {beside ? <div className="number-row">{box}{beside}</div> : box}
      <Messages id={id} hint={hint} error={error} />
    </div>
  );
}

/**
 * A select. `inline` is the compact filter style with its label inside
 * ("Asset  All assets"), as on History and Admin · Users.
 */
export function Select({ id, label, value, options, onChange, inline = false, hint, error, disabled = false, leading = null }) {
  const select = (
    <select
      id={id}
      value={value}
      disabled={disabled}
      className="select"
      aria-invalid={error ? 'true' : undefined}
      aria-describedby={describedBy(id, hint, error)}
      onChange={(e) => onChange(e.target.value)}
    >
      {options.map((o) => <option key={o.value} value={o.value} disabled={o.disabled ?? false}>{o.label}</option>)}
    </select>
  );
  if (inline) {
    return (
      <div className="select-inline">
        <label className="select-inline-label" htmlFor={id}>{label}</label>
        {select}
        <Icon name="chevron-down" size={14} className="select-chevron" />
      </div>
    );
  }
  return (
    <div className={cx('field', { 'field-invalid': error })}>
      {label ? <label className="field-label" htmlFor={id}>{label}</label> : null}
      <div className={cx('select-wrap', { 'has-leading': leading })}>{leading}{select}<Icon name="chevron-down" size={16} className="select-chevron" /></div>
      <Messages id={id} hint={hint} error={error} />
    </div>
  );
}

/** Radio buttons drawn as cards (Verification: Passport, National ID, Driving licence). */
export function RadioCards({ name, legend, value, options, onChange, error }) {
  return (
    <fieldset className={cx('radio-cards', { 'field-invalid': error })}>
      <legend className="field-label">{legend}</legend>
      <div className="radio-cards-row">
        {options.map((o) => (
          <label key={o.value} className={cx('radio-card', { checked: o.value === value })}>
            <input type="radio" name={name} value={o.value} checked={o.value === value} className="radio-input" onChange={() => onChange(o.value)} />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
      {error ? <p className="field-error">{error}</p> : null}
    </fieldset>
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
