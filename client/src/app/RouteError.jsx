// The routes' errorElement (F5): PageError in the layout, with a button that
// tries again, as the old router drew it in the page's outlet.
// - A page module that didn't load (the network, or a deploy that renamed the
//   bundle's files): React Router keeps a failed load for the session, so
//   "Try again" loads the document again, with the current index.html.
// - A page that failed while drawing: "Try again" opens the address again.

import { useEffect } from 'react';
import { useLocation, useNavigate, useRouteError } from 'react-router';
import { PageError } from '../views/components/ui/PageStates.jsx';

export default function RouteError() {
  const error = useRouteError();
  const navigate = useNavigate();
  const { pathname, search, hash } = useLocation();

  useEffect(() => {
    console.error(error?.pageLoad ? error.cause : error);
  }, [error]);

  if (error?.pageLoad) {
    return <PageError title="This page didn't load" body="Check the connection and try again." onRetry={() => window.location.reload()} />;
  }
  return (
    <PageError
      title="Something went wrong on this page"
      body={String(error?.message ?? error)}
      onRetry={() => navigate(pathname + search + hash, { replace: true })}
    />
  );
}
