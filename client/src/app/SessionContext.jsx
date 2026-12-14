// SessionContext, the Auth Context (F5). SessionProvider subscribes to the
// session store and gives every component below it who is signed in:
//   const { status, user, isAdmin, logout } = useSession();
// status is 'guest' or 'user' (main.jsx restores the session before the first
// render, so 'unknown' isn't seen here). The guards and layouts read it here
// instead of passing it down through props.
//
// The tokens never pass through here: the access token lives in http.js
// memory, the refresh token in the httpOnly rt cookie.

import { createContext, useContext, useMemo, useSyncExternalStore } from 'react';
import { session } from '../models/stores/session.store.js';
import { endUser } from '../presenters/shared/session.presenter.js';

const SessionContext = createContext(null);

export function SessionProvider({ children }) {
  // React reads the store, and renders again when it changes
  const state = useSyncExternalStore(session.subscribe, session.get);
  const value = useMemo(() => ({
    status: state.status,
    user: state.user,
    isAdmin: state.user?.role === 'admin',
    logout: endUser,
  }), [state]);
  return <SessionContext value={value}>{children}</SessionContext>;
}

export function useSession() {
  return useContext(SessionContext);
}
