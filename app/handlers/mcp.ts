import type { Ctx } from '@core';
import { env } from '@config/env';
import {
  checkAuthorizeRequest,
  decideAuthorization,
  listMcpConnections,
  revokeMcpConnection,
  type AuthorizeParams
} from '@services/mcp/oauth';
import { logger } from '@services/logger';

const isImpersonating = (cookie: Ctx['cookie']) =>
  Boolean(cookie[`${env.sessionCookie}_impersonator`]?.value);

/** What the consent page shows, or where the browser must go instead. */
export async function checkAuthorize({ user, query, set }: Ctx & { query: AuthorizeParams }) {
  if (!user) {
    set.status = 401;
    return { error: 'Unauthorized' };
  }
  const check = await checkAuthorizeRequest(query);
  if (check.kind !== 'consent') return check;
  return {
    kind: 'consent' as const,
    app: { name: check.client.name, host: new URL(check.redirectUri).host },
    canWrite: check.scopes.includes('write')
  };
}

export async function decideAuthorize({
  user,
  body,
  cookie,
  set
}: Ctx<{ params: AuthorizeParams; allow: boolean }>) {
  if (!user) {
    set.status = 401;
    return { error: 'Unauthorized' };
  }
  // The connection would outlive the admin's visit to this account.
  if (body.allow && isImpersonating(cookie)) {
    set.status = 403;
    return { error: 'Apps cannot be connected while impersonating a user.' };
  }
  const result = await decideAuthorization(user.id, body.params, body.allow);
  if (result.kind !== 'redirect') {
    set.status = 400;
    return { error: 'This connection request is no longer valid. Start again from the app.' };
  }
  if (body.allow) logger.logAuth('mcp_app_connected', { userId: user.id, clientId: body.params.client_id });
  return { redirectTo: result.redirectTo };
}

export async function listConnections({ user, set }: Ctx) {
  if (!user) {
    set.status = 401;
    return { error: 'Unauthorized' };
  }
  return { url: env.mcpUrl, connections: await listMcpConnections(user.id) };
}

export async function removeConnection({ user, params, set }: Ctx<unknown, { connectionId: string }>) {
  if (!user) {
    set.status = 401;
    return { error: 'Unauthorized' };
  }
  if (!(await revokeMcpConnection(user.id, params.connectionId))) {
    set.status = 404;
    return { error: 'Connection not found' };
  }
  logger.logAuth('mcp_app_disconnected', { userId: user.id });
  return { ok: true };
}
