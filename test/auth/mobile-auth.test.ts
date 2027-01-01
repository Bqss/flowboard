/**
 * Mobile sign-in against the real routes and Postgres; only Google is mocked.
 * Needs TEST_DATABASE_URL and a run of its own, like `test/mcp/flow.test.ts`.
 */
import { afterAll, beforeAll, describe, expect, spyOn, test } from 'bun:test';

const databaseUrl = process.env.TEST_DATABASE_URL;

// Before anything loads the app's configuration.
if (databaseUrl) {
  Object.assign(process.env, {
    DATABASE_URL: databaseUrl,
    RESEND_API_KEY: '',
    GOOGLE_CLIENT_ID: 'web-client',
    GOOGLE_CLIENT_SECRET: 'test-secret',
    GOOGLE_MOBILE_CLIENT_IDS: 'android-client, ios-client'
  });
}

const run = Date.now().toString(36);
const password = 'Correct-horse-9!';
let app: (request: Request) => Promise<Response>;
let closeDatabase = async () => {};

const call = async (path: string, body?: unknown, headers: Record<string, string> = {}) => {
  const response = await app(
    new Request(`http://localhost:3000${path}`, {
      method: body ? 'POST' : 'GET',
      headers: { 'content-type': 'application/json', ...headers },
      body: body ? JSON.stringify(body) : undefined
    })
  );
  return { status: response.status, headers: response.headers, data: (await response.json()) as any };
};
const bearer = (token: string) => ({ authorization: `Bearer ${token}` });
const registration = (name: string) => ({
  name,
  password,
  email: `${name}-${run}@actjom.test`,
  phone: '628000000000'
});

describe.skipIf(!databaseUrl)('mobile sign-in', () => {
  let ana: any;
  let budi: any;

  beforeAll(async () => {
    const { env } = await import('../../app/config/env');
    if (env.databaseUrl !== databaseUrl) throw new Error('Run this file on its own: the app already uses another database.');

    const migration = Bun.spawnSync(['bun', 'run', 'app/db/migrate.ts'], { env: process.env });
    if (migration.exitCode !== 0) throw new Error(migration.stderr.toString());

    const { buildApi } = await import('../../routes/api');
    const { client } = await import('../../app/db');
    const api = buildApi();
    app = async (request) => api.handle(request);
    closeDatabase = () => client.end();
    ana = (await call('/api/v1/auth/register', registration('ana'))).data;
    budi = (await call('/api/v1/auth/register', registration('budi'))).data;
  });
  afterAll(() => closeDatabase());

  test('another account needs its own sign-in', async () => {
    const other = await call('/api/v1/auth/switch-account', { userId: budi.user.id }, bearer(ana.accessToken));
    expect(other.status).toBe(403);
    expect(Object.keys(other.data)).toEqual(['error']);

    const unknown = await call('/api/v1/auth/switch-account', { userId: crypto.randomUUID() }, bearer(ana.accessToken));
    expect([unknown.status, unknown.data]).toEqual([other.status, other.data]);

    const me = await call('/api/v1/auth/me', undefined, bearer(ana.accessToken));
    expect(me.data.user.id).toBe(ana.user.id);
  });

  test('a caller without a session is refused', async () => {
    expect((await call('/api/v1/auth/switch-account', { userId: budi.user.id })).status).toBe(401);
  });

  test('the own account gets a working session', async () => {
    const own = await call('/api/v1/auth/switch-account', { userId: ana.user.id }, bearer(ana.accessToken));
    expect(own.status).toBe(200);
    const me = await call('/api/v1/auth/me', undefined, bearer(own.data.accessToken));
    expect(me.data.user.id).toBe(ana.user.id);
  });

  test('the web switch needs the remembered session of that account', async () => {
    const cookies = async (name: string) =>
      (await call('/api/auth/login', { email: registration(name).email, password })).headers
        .getSetCookie()
        .map((cookie) => cookie.split(';')[0])
        .join('; ');
    const anaCookies = await cookies('ana');
    const body = { userId: budi.user.id };
    expect((await call('/api/auth/switch-account', body, { cookie: anaCookies })).status).toBe(401);

    const both = `${await cookies('budi')}; ${anaCookies}`;
    const switched = await call('/api/auth/switch-account', body, { cookie: both });
    expect([switched.status, switched.data.user?.id]).toEqual([200, budi.user.id]);
  });

  test('Google sign-in accepts tokens of our own clients only', async () => {
    let aud: string | undefined;
    const google = spyOn(globalThis, 'fetch').mockImplementation((async (input: any) =>
      Response.json(
        String(input).includes('tokeninfo')
          ? { aud }
          : { sub: `g-${run}`, email: `gita-${run}@actjom.test`, email_verified: true, name: 'Gita' }
      )) as any);
    const signIn = async (client?: string) => {
      aud = client;
      return (await call('/api/v1/auth/google', { accessToken: 'token' })).status;
    };
    try {
      expect(await signIn('someone-else')).toBe(401);
      expect(await signIn(undefined)).toBe(401);
      expect(await signIn('web-client')).toBe(200);
      expect(await signIn('ios-client')).toBe(200);
    } finally {
      google.mockRestore();
    }
  });
});
