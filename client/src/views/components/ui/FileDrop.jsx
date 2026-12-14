// FileDrop (board Account · Verification): a dashed box to choose a file or
// drop one on, over a real file input, so the keyboard and screen readers
// use it as usual. Once a file is chosen it shows the name and size, with
// Remove. An optional one is drawn with a lighter dash.
//
// The file input stays uncontrolled: a file input's value can only be read,
// never set by code (except to empty it), so React can't hold it in state. Its
// onChange hands the chosen File to the presenter and empties the input.
// Whether a file is dragged over the box is view-only state: useState.

import { useState } from 'react';
import { cx } from '../../cx.js';
import { Icon } from './Icon.jsx';

/** file: { name, size } or null. onFile(File | null). */
export function FileDrop({ id, label, file, error, hint, icon = 'upload', optional = false, accept = 'image/jpeg,image/png', onFile }) {
  const [over, setOver] = useState(false);
  const dragging = (on) => (e) => {
    e.preventDefault();
    setOver(on);
  };
  const described = [`${id}-hint`, error ? `${id}-error` : null].filter(Boolean).join(' ');
  return (
    <div className={cx('field', 'file-drop', { 'file-drop-optional': optional, 'field-invalid': error })}>
      <span className="field-label" id={`${id}-label`}>{label}</span>
      {file
        ? (
          <div className="file-drop-chosen">
            <Icon name="check" size={16} className="file-drop-tick" />
            <span className="file-drop-name">{file.name}</span>
            <span className="file-drop-size">{file.size}</span>
            <button type="button" className="link" aria-label={`Remove ${file.name}`} onClick={() => onFile(null)}>Remove</button>
          </div>
        )
        : (
          <label
            className={cx('file-drop-zone', { over })}
            htmlFor={id}
            onDragOver={dragging(true)}
            onDragLeave={dragging(false)}
            onDrop={(e) => {
              dragging(false)(e);
              onFile(e.dataTransfer?.files?.[0] ?? null);
            }}
          >
            <Icon name={icon} size={20} className="file-drop-icon" />
            <span className="file-drop-title">Choose a file or drop it here</span>
            <span className="file-drop-hint" id={`${id}-hint`}>{hint}</span>
          </label>
        )}
      {file ? null : (
        <input
          id={id}
          type="file"
          className="file-drop-input"
          accept={accept}
          aria-labelledby={`${id}-label`}
          aria-describedby={described}
          aria-invalid={error ? 'true' : undefined}
          onChange={(e) => {
            const chosen = e.target.files?.[0] ?? null;
            e.target.value = '';
            if (chosen) onFile(chosen);
          }}
        />
      )}
      {error ? <p className="field-error" id={`${id}-error`}>{error}</p> : null}
    </div>
  );
}
