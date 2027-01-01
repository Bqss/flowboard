/**
 * Rules of the MCP OAuth 2.1 server that need no database: tokens, PKCE,
 * redirect addresses, scopes and the discovery documents.
 */
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { env } from '@config/env';

export const MCP_SCOPES = ['read', 'write'] as const;
export type McpScope = (typeof MCP_SCOPES)[number];

export const ACCESS_TOKEN_PREFIX = 'aj_mcpat_';
export const REFRESH_TOKEN_PREFIX = 'aj_mcprt_';

export const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
export const createSecret = (prefix = '') => `${prefix}${randomBytes(32).toString('base64url')}`;

export const safeEqual = (a: string, b: string) => {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
};

/** RFC 7636: BASE64URL(SHA256(code_verifier)) must equal the code_challenge. */
export const verifyPkce = (verifier: unknown, challenge: string) =>
  typeof verifier === 'string' &&
  /^[A-Za-z0-9._~-]{43,128}$/.test(verifier) &&
  safeEqual(createHash('sha256').update(verifier).digest('base64url'), challenge);

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

/** https anywhere; plain http only for apps on the person's own computer (RFC 8252). */
export const isValidRedirectUri = (value: unknown): value is string => {
  if (typeof value !== 'string' || value.length > 2000 || value.includes('#')) return false;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.username || url.password) return false;
  return url.protocol === 'https:' || (url.protocol === 'http:' && LOOPBACK_HOSTS.has(url.hostname));
};

/** Exact match, except that a loopback address may use any port (RFC 8252 §7.3). */
export const matchesRedirectUri = (registered: string[], value: string) =>
  registered.some((candidate) => {
    if (candidate === value) return true;
    if (!isValidRedirectUri(value) || !isValidRedirectUri(candidate)) return false;
    const a = new URL(candidate);
    const b = new URL(value);
    if (a.protocol !== 'http:' || b.protocol !== 'http:') return false;
    return a.hostname === b.hostname && a.pathname === b.pathname && a.search === b.search;
  });

/** Unknown scopes are ignored; asking for nothing we know means everything. Write includes read. */
export const grantedScopes = (requested: unknown): McpScope[] => {
  const asked = typeof requested === 'string' ? requested.split(/\s+/) : [];
  if (asked.includes('write')) return ['read', 'write'];
  return asked.includes('read') ? ['read'] : [...MCP_SCOPES];
};

export const isOwnResource = (resource: unknown) =>
  resource === undefined ||
  resource === null ||
  resource === '' ||
  (typeof resource === 'string' && resource.replace(/\/$/, '') === env.mcpUrl);

export const protectedResourceMetadataUrl = () =>
  `${env.appUrl}/.well-known/oauth-protected-resource/mcp`;

/** RFC 9728 */
export const protectedResourceMetadata = () => ({
  resource: env.mcpUrl,
  authorization_servers: [env.appUrl],
  scopes_supported: [...MCP_SCOPES],
  bearer_methods_supported: ['header'],
  resource_name: 'ActJom',
  resource_documentation: `${env.appUrl}/dashboard/settings/ai`
});

/** RFC 8414 */
export const authorizationServerMetadata = () => ({
  issuer: env.appUrl,
  authorization_endpoint: `${env.appUrl}/oauth/authorize`,
  token_endpoint: `${env.appUrl}/oauth/token`,
  registration_endpoint: `${env.appUrl}/oauth/register`,
  revocation_endpoint: `${env.appUrl}/oauth/revoke`,
  response_types_supported: ['code'],
  response_modes_supported: ['query'],
  grant_types_supported: ['authorization_code', 'refresh_token'],
  code_challenge_methods_supported: ['S256'],
  token_endpoint_auth_methods_supported: ['none', 'client_secret_post', 'client_secret_basic'],
  revocation_endpoint_auth_methods_supported: ['none', 'client_secret_post', 'client_secret_basic'],
  scopes_supported: [...MCP_SCOPES],
  authorization_response_iss_parameter_supported: true
});
