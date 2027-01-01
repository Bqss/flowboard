/**
 * MCP OAuth 2.1 server, database side: app registration (RFC 7591), single-use
 * codes, rotating refresh tokens and the connections a person can see and end.
 */
import { and, desc, eq, gt, isNull, lt, or } from 'drizzle-orm';
import { db, mcpOauthClients, mcpOauthCodes, mcpOauthGrants, users, type McpOauthClient } from '@db';
import { env } from '@config/env';
import {
  ACCESS_TOKEN_PREFIX,
  REFRESH_TOKEN_PREFIX,
  createSecret,
  grantedScopes,
  isOwnResource,
  isValidRedirectUri,
  matchesRedirectUri,
  safeEqual,
  sha256,
  verifyPkce,
  type McpScope
} from './oauth-rules';

const CODE_TTL_MS = 10 * 60_000;
const ACCESS_TTL_MS = 60 * 60_000;
const REFRESH_TTL_MS = 60 * 86_400_000;
/** A client that never received its new tokens may repeat the same refresh this long. */
const REFRESH_RETRY_MS = 60_000;
const LAST_USED_STEP_MS = 60_000;

type OAuthResult = { status: number; body: Record<string, unknown> };

const fail = (error: string, description: string, status = 400): OAuthResult => ({
  status,
  body: { error, error_description: description }
});

/* ------------------------------------------------------------ registration */

const AUTH_METHODS = ['none', 'client_secret_post', 'client_secret_basic'];

export const registerClient = async (input: unknown): Promise<OAuthResult> => {
  const body = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const uris = body.redirect_uris;
  if (!Array.isArray(uris) || uris.length === 0 || uris.length > 10 || !uris.every(isValidRedirectUri)) {
    return fail('invalid_redirect_uri', 'redirect_uris must be 1 to 10 https (or http://localhost) addresses.');
  }

  const method = body.token_endpoint_auth_method ?? 'none';
  if (typeof method !== 'string' || !AUTH_METHODS.includes(method)) {
    return fail('invalid_client_metadata', 'Unsupported token_endpoint_auth_method.');
  }

  const name =
    (typeof body.client_name === 'string' &&
      body.client_name.replace(/[\p{C}]/gu, '').trim().slice(0, 80)) ||
    new URL(uris[0]).hostname;
  const secret = method === 'none' ? null : createSecret('aj_mcpcs_');
  const [client] = await db
    .insert(mcpOauthClients)
    .values({
      id: createSecret('aj_mcpc_').slice(0, 32),
      name,
      redirectUris: uris,
      tokenEndpointAuthMethod: method,
      secretHash: secret ? sha256(secret) : null
    })
    .returning();

  return {
    status: 201,
    body: {
      client_id: client.id,
      client_id_issued_at: Math.floor(client.createdAt.getTime() / 1000),
      client_name: client.name,
      redirect_uris: client.redirectUris,
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      token_endpoint_auth_method: method,
      ...(secret ? { client_secret: secret, client_secret_expires_at: 0 } : {})
    }
  };
};

const findClient = async (id: unknown): Promise<McpOauthClient | null> => {
  if (typeof id !== 'string' || !id || id.length > 100) return null;
  const [client] = await db.select().from(mcpOauthClients).where(eq(mcpOauthClients.id, id)).limit(1);
  return client ?? null;
};

export type ClientCredentials = { clientId?: unknown; clientSecret?: unknown };

const authenticateClient = async ({ clientId, clientSecret }: ClientCredentials) => {
  const client = await findClient(clientId);
  if (!client) return null;
  if (!client.secretHash) return client;
  return typeof clientSecret === 'string' && safeEqual(sha256(clientSecret), client.secretHash)
    ? client
    : null;
};

/* ----------------------------------------------------------- authorization */

export type AuthorizeParams = {
  client_id?: string;
  redirect_uri?: string;
  response_type?: string;
  code_challenge?: string;
  code_challenge_method?: string;
  scope?: string;
  state?: string;
  resource?: string;
};

const redirectWith = (redirectUri: string, params: Record<string, string | undefined>) => {
  const url = new URL(redirectUri);
  for (const [key, value] of Object.entries({ ...params, iss: env.appUrl })) {
    if (value !== undefined) url.searchParams.set(key, value);
  }
  return url.toString();
};

export type AuthorizeCheck =
  /** The app or its return address is not ours to trust: show an error, never redirect. */
  | { kind: 'error'; error: 'unknown_app' | 'invalid_redirect' }
  | { kind: 'redirect'; redirectTo: string }
  | { kind: 'consent'; client: McpOauthClient; redirectUri: string; scopes: McpScope[] };

export const checkAuthorizeRequest = async (params: AuthorizeParams): Promise<AuthorizeCheck> => {
  const client = await findClient(params.client_id);
  if (!client) return { kind: 'error', error: 'unknown_app' };

  const redirectUri =
    params.redirect_uri || (client.redirectUris.length === 1 ? client.redirectUris[0] : '');
  if (!redirectUri || !matchesRedirectUri(client.redirectUris, redirectUri)) {
    return { kind: 'error', error: 'invalid_redirect' };
  }

  const reject = (error: string, description: string): AuthorizeCheck => ({
    kind: 'redirect',
    redirectTo: redirectWith(redirectUri, { error, error_description: description, state: params.state })
  });
  if (params.response_type !== 'code') {
    return reject('unsupported_response_type', 'Only response_type=code is supported.');
  }
  if (params.code_challenge_method !== 'S256' || !/^[A-Za-z0-9_-]{43}$/.test(params.code_challenge ?? '')) {
    return reject('invalid_request', 'PKCE with code_challenge_method=S256 is required.');
  }
  if (!isOwnResource(params.resource)) return reject('invalid_target', 'Unknown resource.');

  return { kind: 'consent', client, redirectUri, scopes: grantedScopes(params.scope) };
};

/** Returns where the browser must go next. The request is checked again: the page is not trusted. */
export const decideAuthorization = async (
  userId: string,
  params: AuthorizeParams,
  allow: boolean
): Promise<AuthorizeCheck> => {
  const check = await checkAuthorizeRequest(params);
  if (check.kind !== 'consent') return check;
  if (!allow) {
    return {
      kind: 'redirect',
      redirectTo: redirectWith(check.redirectUri, {
        error: 'access_denied',
        error_description: 'The user denied access.',
        state: params.state
      })
    };
  }

  await db.delete(mcpOauthCodes).where(lt(mcpOauthCodes.expiresAt, new Date(Date.now() - 86_400_000)));
  const code = createSecret();
  await db.insert(mcpOauthCodes).values({
    codeHash: sha256(code),
    clientId: check.client.id,
    userId,
    redirectUri: check.redirectUri,
    scope: check.scopes.join(' '),
    codeChallenge: params.code_challenge!,
    expiresAt: new Date(Date.now() + CODE_TTL_MS)
  });
  return { kind: 'redirect', redirectTo: redirectWith(check.redirectUri, { code, state: params.state }) };
};

/* ------------------------------------------------------------------ tokens */

const newTokens = () => {
  const accessToken = createSecret(ACCESS_TOKEN_PREFIX);
  const refreshToken = createSecret(REFRESH_TOKEN_PREFIX);
  const now = Date.now();
  return {
    accessToken,
    refreshToken,
    row: {
      accessTokenHash: sha256(accessToken),
      refreshTokenHash: sha256(refreshToken),
      accessExpiresAt: new Date(now + ACCESS_TTL_MS),
      refreshExpiresAt: new Date(now + REFRESH_TTL_MS),
      refreshedAt: new Date(now)
    }
  };
};

const tokenResponse = (tokens: ReturnType<typeof newTokens>, scope: string): OAuthResult => ({
  status: 200,
  body: {
    access_token: tokens.accessToken,
    token_type: 'Bearer',
    expires_in: ACCESS_TTL_MS / 1000,
    refresh_token: tokens.refreshToken,
    scope
  }
});

const revokeGrant = (grantId: string) =>
  db
    .update(mcpOauthGrants)
    .set({ revokedAt: new Date() })
    .where(and(eq(mcpOauthGrants.id, grantId), isNull(mcpOauthGrants.revokedAt)));

const exchangeCode = async (client: McpOauthClient, body: Record<string, unknown>) => {
  const invalid = fail('invalid_grant', 'The code is invalid, expired or already used.');
  if (typeof body.code !== 'string') return fail('invalid_request', 'code is required.');
  const codeHash = sha256(body.code);
  const [row] = await db.select().from(mcpOauthCodes).where(eq(mcpOauthCodes.codeHash, codeHash)).limit(1);
  if (!row || row.clientId !== client.id) return invalid;

  // A code seen twice was copied by someone: end what it produced (OAuth 2.1 §4.1.3).
  if (row.usedAt) {
    if (row.grantId) await revokeGrant(row.grantId);
    return invalid;
  }
  if (row.expiresAt < new Date()) return invalid;
  if (body.redirect_uri !== undefined && body.redirect_uri !== row.redirectUri) return invalid;
  if (!verifyPkce(body.code_verifier, row.codeChallenge)) {
    return fail('invalid_grant', 'code_verifier does not match.');
  }
  if (!isOwnResource(body.resource)) return fail('invalid_target', 'Unknown resource.');

  return db.transaction(async (tx) => {
    const claimed = await tx
      .update(mcpOauthCodes)
      .set({ usedAt: new Date() })
      .where(and(eq(mcpOauthCodes.codeHash, codeHash), isNull(mcpOauthCodes.usedAt)))
      .returning({ codeHash: mcpOauthCodes.codeHash });
    if (claimed.length === 0) return invalid;

    const tokens = newTokens();
    const [grant] = await tx
      .insert(mcpOauthGrants)
      .values({ clientId: client.id, userId: row.userId, scope: row.scope, ...tokens.row })
      .returning({ id: mcpOauthGrants.id });
    await tx.update(mcpOauthCodes).set({ grantId: grant.id }).where(eq(mcpOauthCodes.codeHash, codeHash));
    return tokenResponse(tokens, row.scope);
  });
};

const refreshGrant = async (client: McpOauthClient, body: Record<string, unknown>) => {
  const invalid = fail('invalid_grant', 'The refresh token is invalid, expired or revoked.');
  if (typeof body.refresh_token !== 'string') return fail('invalid_request', 'refresh_token is required.');
  const hash = sha256(body.refresh_token);

  return db.transaction(async (tx) => {
    const [grant] = await tx
      .select()
      .from(mcpOauthGrants)
      .where(
        and(
          eq(mcpOauthGrants.clientId, client.id),
          or(eq(mcpOauthGrants.refreshTokenHash, hash), eq(mcpOauthGrants.previousRefreshTokenHash, hash)),
          isNull(mcpOauthGrants.revokedAt),
          gt(mcpOauthGrants.refreshExpiresAt, new Date())
        )
      )
      .limit(1)
      .for('update');
    if (!grant) return invalid;

    const isCurrent = grant.refreshTokenHash === hash;
    if (!isCurrent && Date.now() - grant.refreshedAt.getTime() > REFRESH_RETRY_MS) {
      // An old refresh token came back late: treat it as stolen and end the connection.
      await tx
        .update(mcpOauthGrants)
        .set({ revokedAt: new Date() })
        .where(eq(mcpOauthGrants.id, grant.id));
      return invalid;
    }

    const tokens = newTokens();
    await tx
      .update(mcpOauthGrants)
      .set({
        ...tokens.row,
        previousRefreshTokenHash: hash,
        // A retry must not keep the retry window open.
        refreshedAt: isCurrent ? tokens.row.refreshedAt : grant.refreshedAt
      })
      .where(eq(mcpOauthGrants.id, grant.id));
    return tokenResponse(tokens, grant.scope);
  });
};

export const issueToken = async (
  credentials: ClientCredentials,
  body: Record<string, unknown>
): Promise<OAuthResult> => {
  const client = await authenticateClient(credentials);
  if (!client) return fail('invalid_client', 'Client authentication failed.', 401);
  if (body.grant_type === 'authorization_code') return exchangeCode(client, body);
  if (body.grant_type === 'refresh_token') return refreshGrant(client, body);
  return fail('unsupported_grant_type', 'Use authorization_code or refresh_token.');
};

/** RFC 7009: unknown tokens also answer 200. */
export const revokeToken = async (
  credentials: ClientCredentials,
  token: unknown
): Promise<OAuthResult> => {
  const client = await authenticateClient(credentials);
  if (!client) return fail('invalid_client', 'Client authentication failed.', 401);
  if (typeof token === 'string') {
    const hash = sha256(token);
    await db
      .update(mcpOauthGrants)
      .set({ revokedAt: new Date() })
      .where(
        and(
          eq(mcpOauthGrants.clientId, client.id),
          or(eq(mcpOauthGrants.accessTokenHash, hash), eq(mcpOauthGrants.refreshTokenHash, hash)),
          isNull(mcpOauthGrants.revokedAt)
        )
      );
  }
  return { status: 200, body: {} };
};

export const resolveAccessToken = async (token: string) => {
  const now = new Date();
  const [row] = await db
    .select({ grant: mcpOauthGrants, user: users, clientName: mcpOauthClients.name })
    .from(mcpOauthGrants)
    .innerJoin(users, eq(users.id, mcpOauthGrants.userId))
    .innerJoin(mcpOauthClients, eq(mcpOauthClients.id, mcpOauthGrants.clientId))
    .where(
      and(
        eq(mcpOauthGrants.accessTokenHash, sha256(token)),
        gt(mcpOauthGrants.accessExpiresAt, now),
        isNull(mcpOauthGrants.revokedAt)
      )
    )
    .limit(1);
  if (!row) return null;

  if (!row.grant.lastUsedAt || now.getTime() - row.grant.lastUsedAt.getTime() > LAST_USED_STEP_MS) {
    await db.update(mcpOauthGrants).set({ lastUsedAt: now }).where(eq(mcpOauthGrants.id, row.grant.id));
  }
  return {
    grantId: row.grant.id,
    user: row.user,
    clientName: row.clientName,
    scopes: row.grant.scope.split(' ') as McpScope[]
  };
};

/* ------------------------------------------------------------- connections */

export const listMcpConnections = async (userId: string) => {
  const rows = await db
    .select({
      id: mcpOauthGrants.id,
      name: mcpOauthClients.name,
      redirectUris: mcpOauthClients.redirectUris,
      scope: mcpOauthGrants.scope,
      createdAt: mcpOauthGrants.createdAt,
      lastUsedAt: mcpOauthGrants.lastUsedAt
    })
    .from(mcpOauthGrants)
    .innerJoin(mcpOauthClients, eq(mcpOauthClients.id, mcpOauthGrants.clientId))
    .where(
      and(
        eq(mcpOauthGrants.userId, userId),
        isNull(mcpOauthGrants.revokedAt),
        gt(mcpOauthGrants.refreshExpiresAt, new Date())
      )
    )
    .orderBy(desc(mcpOauthGrants.createdAt));
  return rows.map(({ redirectUris, scope, ...row }) => ({
    ...row,
    host: new URL(redirectUris[0]).host,
    canWrite: scope.split(' ').includes('write')
  }));
};

export const revokeMcpConnection = async (userId: string, grantId: string) => {
  const rows = await db
    .update(mcpOauthGrants)
    .set({ revokedAt: new Date() })
    .where(
      and(
        eq(mcpOauthGrants.id, grantId),
        eq(mcpOauthGrants.userId, userId),
        isNull(mcpOauthGrants.revokedAt)
      )
    )
    .returning({ id: mcpOauthGrants.id });
  return rows.length > 0;
};

/** After a password change: whoever connected an app with the old password is out too. */
export const revokeAllMcpConnections = (userId: string) =>
  db
    .update(mcpOauthGrants)
    .set({ revokedAt: new Date() })
    .where(and(eq(mcpOauthGrants.userId, userId), isNull(mcpOauthGrants.revokedAt)));
