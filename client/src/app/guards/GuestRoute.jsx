// GuestRoute (section 1): pages for signed-out visitors only (log in, create
// an account). Someone already signed in goes to the markets instead.

import { Navigate, Outlet, useOutletContext } from 'react-router';
import { useArrival } from './useArrival.js';

export function GuestRoute() {
  const { status } = useArrival();
  // The layout's outlet context (the sign-in pages' aside) passes on to the page
  const context = useOutletContext();
  if (status === 'user') return <Navigate to="/markets" replace />;
  return <Outlet context={context} />;
}
