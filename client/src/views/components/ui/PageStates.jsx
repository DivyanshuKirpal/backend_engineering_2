// What a page shows while it loads, and when it fails (section 5, Skeleton and
// ErrorState). The router shows PageError in the layout when a page's module
// doesn't load or the page fails, with a button that tries again.

export function PageLoading() {
  return (
    <div className="page-state" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span className="sr-only">Loading the page</span>
    </div>
  );
}

export function PageError({ title, body, onRetry }) {
  return (
    <div className="page-state container" role="alert">
      <h1 className="t-section">{title}</h1>
      <p className="t-muted">{body}</p>
      {onRetry ? <button className="btn btn-secondary" type="button" onClick={onRetry}>Try again</button> : null}
    </div>
  );
}
