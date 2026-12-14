// AdminRoute (section 1): pages for admins. A signed-out visitor goes to the
// login page (?next=); a trader goes to the markets, with a toast that says why.

import { useEffect } from 'react';
import { Navigate, Outlet, useLocation, useOutletContext } from 'react-router';
import { toast } from '../../presenters/shared/toasts.js';
import { loginFor, useArrival } from './useArrival.js';

export function AdminRoute() {
  const { status, isAdmin } = useArrival();
  const location = useLocation();
  // The layout's outlet context passes on to the page
  const context = useOutletContext();
  const refused = status === 'user' && !isAdmin;

  useEffect(() => {
    if (refused) toast({ title: 'That page is for admins only.', tone: 'error' });
  }, [refused, location]);

  if (status !== 'user') return <Navigate to={loginFor(location)} replace />;
  if (refused) return <Navigate to="/markets" replace />;
  return <Outlet context={context} />;
}
