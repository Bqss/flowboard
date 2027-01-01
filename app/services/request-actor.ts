import type { User } from '@db';
import { getUserBySession } from './auth';
import { getBearerToken, getUserByMobileAccessToken } from './mobile-auth';

/**
 * Who is behind a request.
 *
 * The MCP server runs every tool through the app's own API, in process, as the
 * signed-in person. It marks the `Request` object it builds with that user. The
 * mark lives in a WeakMap keyed by the object, so nothing sent over the network
 * (header, cookie, body) can set it.
 */
const actors = new WeakMap<Request, User>();

export const markRequestActor = (request: Request, user: User): Request => {
  actors.set(request, user);
  return request;
};

/** In-process actor first, then a mobile bearer token, then the session cookie. */
export const resolveRequestUser = async (
  request: Request | undefined,
  sessionId: string | undefined
): Promise<User | null> => {
  const actor = request ? actors.get(request) : undefined;
  if (actor) return actor;

  const bearerToken = getBearerToken(request);
  return bearerToken ? getUserByMobileAccessToken(bearerToken) : getUserBySession(sessionId);
};
