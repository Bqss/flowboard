/**
 * Where to send someone after signing in. Only a path on this site is accepted,
 * so a link to our login page cannot forward people to another website.
 */
export const safeRedirect = (target: unknown, fallback = '/dashboard/chat'): string => {
  if (typeof target !== 'string' || !target.startsWith('/')) return fallback;
  // Browsers read `//host` and `/\host` as another site, and drop tabs and newlines first.
  if (/^\/[/\\]/.test(target) || /[\u0000-\u001f]/.test(target)) return fallback;
  return target === '/dashboard' ? fallback : target;
};

/** Keeps the destination when moving between the login and register pages. */
export const withRedirect = (path: string, redirectTo: string): string =>
  redirectTo === safeRedirect(null) ? path : `${path}?redirect=${encodeURIComponent(redirectTo)}`;
