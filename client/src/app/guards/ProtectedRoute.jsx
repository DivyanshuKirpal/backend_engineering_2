// ProtectedRoute (section 1): pages for signed-in users. A signed-out visitor
// goes to the login page, which comes back here afterwards (?next=).

import { Navigate, Outlet, useLocation } from 'react-router';
import { loginFor, useArrival } from './useArrival.js';

export function ProtectedRoute() {
  const { status } = useArrival();
  const location = useLocation();
  if (status !== 'user') return <Navigate to={loginFor(location)} replace />;
  return <Outlet />;
}
