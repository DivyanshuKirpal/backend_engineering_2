// useQueryChange (F9): calls onChange(value) when a value read from the
// address changes after the page has drawn: a new ?tab= or ?asset=. This is
// what the old pages' update(ctx) did. The first value isn't passed on: the
// page gave it to its presenter when it made it.

import { useEffect, useRef } from 'react';

export function useQueryChange(value, onChange) {
  const seen = useRef(value);
  useEffect(() => {
    if (Object.is(seen.current, value)) return;
    seen.current = value;
    onChange(value);
  }, [value, onChange]);
}
