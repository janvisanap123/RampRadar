/**
 * Strips MongoDB operator injection keys (keys starting with '$' or containing '.')
 * recursively from request body, query, and params.
 */
function stripDangerousKeys(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(stripDangerousKeys);

  const clean = {};
  for (const [key, value] of Object.entries(obj)) {
    if (key.startsWith('$') || key.includes('.') || key === '__proto__' || key === 'constructor') {
      continue;
    }
    clean[key] = stripDangerousKeys(value);
  }
  return clean;
}

export function sanitizeRequest(req, _res, next) {
  if (req.body && typeof req.body === 'object') req.body = stripDangerousKeys(req.body);
  if (req.query && typeof req.query === 'object') req.query = stripDangerousKeys(req.query);
  if (req.params && typeof req.params === 'object') req.params = stripDangerousKeys(req.params);
  next();
}
