// What a layout gives the page inside it (F5), through context rather than
// props, so it passes the guard routes between them untouched:
//   outlet    where Root looks for the page's h1 after a navigation: the
//             layout's <main>, or for the admin pages, whose h1 is in the top
//             bar, the body that holds both (F11). The layout renders its page
//             only once React has made that element: a parent's ref is set
//             after its children's effects have run.
// The slots a page fills outside <main> come through the outlet context
// instead: the sign-in pages' aside (F6), the trade page's market switcher in
// the header (F10), the admin pages' top bar (F11).
// useRootClass() puts a layout's class on #app while the layout is mounted,
// as the old layouts did (app-trade, app-auth, app-admin).

import { createContext, useContext, useLayoutEffect } from 'react';

export const LayoutContext = createContext(null);

export const useLayout = () => useContext(LayoutContext);

export function useRootClass(name) {
  useLayoutEffect(() => {
    const app = document.getElementById('app');
    app.classList.add(name);
    return () => app.classList.remove(name);
  }, [name]);
}
