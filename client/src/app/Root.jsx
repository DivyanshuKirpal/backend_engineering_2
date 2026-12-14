// Root (F5): the router's top route, around every layout. It keeps what the
// old router did for every page:
// - a click on a same-origin link navigates without loading the page again
//   (the views write plain <a href>, so one listener covers them all);
// - presenters navigate with an app:navigate event (navigation.js), so they
//   never import the router;
// - once a page has drawn (it calls pageShown), the title becomes
//   "<page> · Orichal"; after a navigation, not on the first load, the page
//   scrolls to the top and focus moves to its h1, so a screen reader announces it.

import { useEffect, useMemo, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { ShellContext } from '../views/ShellContext.js';

export default function Root() {
  const navigate = useNavigate();
  const { key } = useLocation();
  const [firstKey] = useState(key);
  const [shown, setShown] = useState(null);
  const shell = useMemo(() => ({ pageShown: setShown }), []);

  useEffect(() => {
    const onClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest('a[href]');
      if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download') || a.dataset.external !== undefined) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      // In-page anchors (the skip link) stay with the browser
      if (url.pathname === window.location.pathname && url.search === window.location.search && url.hash) return;
      e.preventDefault();
      navigate(url.pathname + url.search + url.hash);
    };
    const onNavigate = (e) => navigate(e.detail.to, { replace: e.detail.replace });
    document.addEventListener('click', onClick);
    window.addEventListener('app:navigate', onNavigate);
    return () => {
      document.removeEventListener('click', onClick);
      window.removeEventListener('app:navigate', onNavigate);
    };
  }, [navigate]);

  useEffect(() => {
    if (!shown) return undefined;
    document.title = `${shown.title} · Orichal`;
    if (shown.key === firstKey) return undefined;
    if (!shown.hash) window.scrollTo(0, 0);
    const frame = requestAnimationFrame(() => {
      const heading = shown.outlet.querySelector('h1');
      if (heading) {
        heading.setAttribute('tabindex', '-1');
        heading.focus({ preventScroll: true });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [shown, firstKey]);

  return <ShellContext value={shell}><Outlet /></ShellContext>;
}
