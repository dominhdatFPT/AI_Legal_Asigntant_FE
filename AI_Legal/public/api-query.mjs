export const withQuery = (path, params = {}) => {
  const hashAt = path.indexOf('#');
  const hash = hashAt < 0 ? '' : path.slice(hashAt);
  const head = hashAt < 0 ? path : path.slice(0, hashAt);
  const queryAt = head.indexOf('?');
  const pathname = queryAt < 0 ? head : head.slice(0, queryAt);
  const query = new URLSearchParams(queryAt < 0 ? '' : head.slice(queryAt + 1));
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
  }
  const serialized = query.toString();
  return pathname + (serialized ? `?${serialized}` : '') + hash;
};
