// The session as it was when the current address was entered, for the guards.
//
// A guard decides when a page is entered, as the old router's guards did: a
// change of session while the page is open doesn't redirect from here. That
// keeps the order of events right. After a login, the login page's presenter
// chooses where to go (the ?next= address), and a guest-only guard reacting
// at once would send the user to /markets first. After a logout, router.jsx
// closes a page that needs a user at once, and the navbar then still goes home.

import { useState } from 'react';
import { useLocation } from 'react-router';
import { useSession } from '../SessionContext.jsx';

export function useArrival() {
  const session = useSession();
  const { key } = useLocation();
  const [arrival, setArrival] = useState({ key, session });
  // A new address: remember the session for it (React's pattern for state
  // that follows a prop; React renders again at once, before the screen updates)
  if (arrival.key !== key) {
    setArrival({ key, session });
    return session;
  }
  return arrival.session;
}

/** Where a signed-out visitor goes, with the address to come back to. */
export const loginFor = ({ pathname, search }) => `/login?next=${encodeURIComponent(pathname + search)}`;
