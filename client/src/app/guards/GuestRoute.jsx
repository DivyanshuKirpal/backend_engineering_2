// GuestRoute (section 1): pages for signed-out visitors only (log in, create
// an account). Someone already signed in goes to the markets instead.

import { Navigate, Outlet } from 'react-router';
import { useArrival } from './useArrival.js';

export function GuestRoute() {
  const { status } = useArrival();
  if (status === 'user') return <Navigate to="/markets" replace />;
  return <Outlet />;
}
