// sameFields (F10): whether two flat objects hold the same values. The
// presenters build new row objects on every change, so React.memo's own
// comparison (the same object?) would always say "changed"; a memoised row
// compares what it shows instead, and skips its render when nothing did.

export function sameFields(a, b) {
  if (a === b) return true;
  if (!a || !b) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((k) => Object.is(a[k], b[k]));
}
