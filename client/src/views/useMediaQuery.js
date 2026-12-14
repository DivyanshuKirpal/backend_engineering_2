// useMediaQuery (F10): whether a media query matches now, and a new render
// when that changes, as when the window narrows past the trade page's phone
// layout. The browser's MediaQueryList is a store outside React, so it is
// read with useSyncExternalStore, which subscribes to its change event.

import { useCallback, useSyncExternalStore } from 'react';

export function useMediaQuery(query) {
  const subscribe = useCallback((onChange) => {
    const list = window.matchMedia(query);
    list.addEventListener('change', onChange);
    return () => list.removeEventListener('change', onChange);
  }, [query]);
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches);
}
