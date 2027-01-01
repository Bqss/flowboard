import { describe, expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { env } from '../../app/config/env';
import { safeRedirect, withRedirect } from '../../app/lib/safe-redirect';
import {
  grantedScopes,
  isOwnResource,
  isValidRedirectUri,
  matchesRedirectUri,
  verifyPkce
} from '../../app/services/mcp/oauth-rules';

describe('MCP OAuth rules', () => {
  test('redirect addresses are https, or http on the own computer', () => {
    for (const uri of ['https://claude.ai/api/mcp/auth_callback', 'http://localhost:3118/callback', 'http://127.0.0.1/cb']) {
      expect(isValidRedirectUri(uri)).toBe(true);
    }
    for (const uri of ['http://evil.test/cb', 'javascript:alert(1)', 'https://u:p@a.test/', 'https://a.test/#x', '', null]) {
      expect(isValidRedirectUri(uri)).toBe(false);
    }
  });

  test('only a loopback address may change its port', () => {
    expect(matchesRedirectUri(['http://localhost/cb'], 'http://localhost:9999/cb')).toBe(true);
    expect(matchesRedirectUri(['http://localhost/cb'], 'http://localhost:9999/other')).toBe(false);
    expect(matchesRedirectUri(['https://a.test/cb'], 'https://a.test:444/cb')).toBe(false);
    expect(matchesRedirectUri(['https://a.test/cb'], 'https://a.test/cb/x')).toBe(false);
  });

  test('PKCE needs the matching verifier', () => {
    const verifier = 'v'.repeat(43);
    const challenge = createHash('sha256').update(verifier).digest('base64url');
    expect(verifyPkce(verifier, challenge)).toBe(true);
    expect(verifyPkce('w'.repeat(43), challenge)).toBe(false);
    expect(verifyPkce('short', challenge)).toBe(false);
    expect(verifyPkce(undefined, challenge)).toBe(false);
  });

  test('scopes and resource', () => {
    expect(grantedScopes('read')).toEqual(['read']);
    expect(grantedScopes('write offline_access')).toEqual(['read', 'write']);
    expect(grantedScopes(undefined)).toEqual(['read', 'write']);
    expect(isOwnResource(env.mcpUrl)).toBe(true);
    expect(isOwnResource('https://other.test/mcp')).toBe(false);
  });
});

describe('redirect after sign-in', () => {
  test('stays on this site', () => {
    expect(safeRedirect('/oauth/authorize?a=1&b=2')).toBe('/oauth/authorize?a=1&b=2');
    for (const target of ['https://evil.test', '//evil.test', '/\\evil.test', '/\t/evil.test', 'javascript:x', null, '']) {
      expect(safeRedirect(target)).toBe('/dashboard/chat');
    }
    expect(safeRedirect('/dashboard')).toBe('/dashboard/chat');
  });

  test('is kept between login and register', () => {
    expect(withRedirect('/register', '/dashboard/chat')).toBe('/register');
    expect(withRedirect('/register', '/invite/x?a=1')).toBe('/register?redirect=%2Finvite%2Fx%3Fa%3D1');
  });
});
