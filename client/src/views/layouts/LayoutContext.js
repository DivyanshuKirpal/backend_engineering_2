// What a layout gives the page inside it (F5), through context rather than
// props, so it passes the guard routes between them untouched:
//   outlet    the layout's <main>, which an unconverted page draws into. The
//             layout renders its page only once React has made that element: a
//             parent's ref is set after its children's effects have run
//   api       the old layout's slots those pages still use: the admin pages'
//             topbar(), the sign-in pages' aside, the trade page's headerCenter()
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
