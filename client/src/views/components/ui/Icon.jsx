// An icon from /assets/icons/sprite.svg. Decorative unless it has a label.

export function Icon({ name, size = 16, className = '', label = null }) {
  return (
    <svg
      className={`icon ${className}`.trim()}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      focusable="false"
      aria-hidden={label ? undefined : 'true'}
      role={label ? 'img' : undefined}
      aria-label={label ?? undefined}
    >
      <use href={`/assets/icons/sprite.svg#${name}`} />
    </svg>
  );
}
