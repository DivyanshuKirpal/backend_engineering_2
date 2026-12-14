// Toasts (UI kit, "Toasts (sonner)"): ink boxes with a tick or a cross.
// The container is a polite live region, so screen readers hear each one.
// App renders it into #toasts, outside #app, through a portal.

import { Icon } from './Icon.jsx';

export function Toaster({ items, dismiss }) {
  return (
    <ol className="toaster plain" aria-label="Notifications">
      {items.map((t) => (
        <li key={t.id} className={`toast toast-${t.tone}`} role={t.tone === 'error' ? 'alert' : 'status'}>
          <span className="toast-icon"><Icon name={t.tone === 'error' ? 'cross' : 'check'} size={16} /></span>
          <div className="toast-text">
            <p className="toast-title">{t.title}</p>
            {t.body ? <p className={t.mono ? 'toast-body t-mono' : 'toast-body'}>{t.body}</p> : null}
          </div>
          <button className="toast-close" type="button" aria-label="Dismiss" onClick={() => dismiss(t.id)}>
            <Icon name="cross" size={14} />
          </button>
        </li>
      ))}
    </ol>
  );
}
