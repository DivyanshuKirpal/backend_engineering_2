// cx() joins class names from strings, arrays and { name: condition } objects,
// as dom.js's did, for the React views: cx('btn', { current: on }) is "btn current".

export function cx(...parts) {
  const out = [];
  for (const part of parts.flat(Infinity)) {
    if (!part) continue;
    if (typeof part === 'string') out.push(part);
    else if (typeof part === 'object') {
      for (const [name, on] of Object.entries(part)) if (on) out.push(name);
    }
  }
  return out.join(' ');
}
