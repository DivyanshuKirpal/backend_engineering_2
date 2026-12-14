// usePresenter: the one hook between a presenter and a React component (F5).
// The presenters stay plain JavaScript (createXPresenter returns { vm, actions,
// subscribe, dispose }); this file is the only one in presenters/ that knows
// React.
//
//   const { vm, actions } = usePresenter(createNavbarPresenter);
//   const { vm, actions } = usePresenter(createTradePresenter, [symbol]);
//
// - It makes the presenter once for each value of `deps` (the arguments passed
//   to `create`), and keeps it across renders.
// - It subscribes in useEffect, and each `changed()` sets a counter in state,
//   so React renders the component again with the new vm.
// - It disposes the presenter when the component unmounts or `deps` change.
//
// A presenter starts working when it's made, during the render, and the effect
// runs only after the browser has painted. A change in between would be lost,
// so `track` listens from the start and the effect redraws once if it missed one.

import { useEffect, useMemo, useState } from 'react';

function track(presenter) {
  let redraw = null;
  let missed = false;
  presenter.subscribe(() => {
    if (redraw) redraw();
    else missed = true;
  });
  return {
    presenter,
    connect(fn) {
      redraw = fn;
      if (missed) {
        missed = false;
        fn();
      }
      return () => {
        redraw = null;
        presenter.dispose();
      };
    },
  };
}

export function usePresenter(create, deps = []) {
  // The caller's deps are this memo's deps. The two rules want a list written
  // out where useMemo is called, which a hook that passes its caller's list on
  // can't do. `create` is a factory such as createTradePresenter, the same on
  // every render, so it isn't one of them: an inline function, new on each
  // render, would otherwise make a new presenter on each render.
  // eslint-disable-next-line react-hooks/exhaustive-deps, react-hooks/use-memo
  const tracked = useMemo(() => track(create(...deps)), deps);
  const [, setVersion] = useState(0);
  useEffect(() => tracked.connect(() => setVersion((v) => v + 1)), [tracked]);
  return { vm: tracked.presenter.vm, actions: tracked.presenter.actions };
}
