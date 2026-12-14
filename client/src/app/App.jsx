// App (F5): the session for every component, the router, and the toasts.
//
// RouterProvider renders the router's updates at once (useTransitions={false}),
// as the old router drew a page at once: React then never sets aside a render
// that is half done, so a presenter made during a render always reaches its
// effect, which disposes it later (usePresenter).

import { useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { RouterProvider } from 'react-router/dom';
import { dismissToast, toastList } from '../presenters/shared/toasts.js';
import { Toaster } from '../views/components/ui/Toaster.jsx';
import { router } from './router.jsx';
import { SessionProvider } from './SessionContext.jsx';

// The toasts live in #toasts, beside #app in index.html, so a page change never touches them
function Toasts() {
  const { items } = useSyncExternalStore(toastList.subscribe, toastList.get);
  return createPortal(<Toaster items={items} dismiss={dismissToast} />, document.getElementById('toasts'));
}

export function App() {
  return (
    <SessionProvider>
      <RouterProvider router={router} useTransitions={false} />
      <Toasts />
    </SessionProvider>
  );
}
