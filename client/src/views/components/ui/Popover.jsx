// Popover helpers shared by the header menus and the market switcher: a
// see-through backdrop that closes the popover when you click away, and a ref
// that moves focus into the popover once, when it opens.

export function PopoverBackdrop({ onClose }) {
  return <button className="popover-backdrop" type="button" tabIndex={-1} aria-hidden="true" onClick={onClose} />;
}

/** A callback ref: React calls it with the popover when it appears (and with null when it goes). */
export function focusFirst(el) {
  if (!el || el.__focused) return;
  el.__focused = true;
  el.querySelector('input, a, button:not([disabled])')?.focus();
}
