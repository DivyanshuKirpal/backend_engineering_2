// The stores' one shape: get, set (a patch or an updater) and subscribe.
// Stores hold model state; presenters read them and subscribe.
//
// Since F5 it stands on Zustand's vanilla store, which works without React.
// The interface stays the one every store and presenter already uses:
//   get()            the current state
//   set({ ... })     merges a patch into the state
//   set((s) => ...)  replaces the state with what the updater returns
//   subscribe(fn)    calls fn(state) after each change; returns the unsubscribe

import { createStore as createZustandStore } from 'zustand/vanilla';

export function createStore(initial) {
  const store = createZustandStore(() => initial);
  return {
    get: store.getState,
    // Zustand merges an object by default; `true` makes an updater's result replace the state
    set: (patch) => (typeof patch === 'function' ? store.setState(patch, true) : store.setState(patch)),
    subscribe: (listener) => store.subscribe((state) => listener(state)),
  };
}
