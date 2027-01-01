/**
 * Who may read and change accounts, against the real routes and Postgres.
 * Needs TEST_DATABASE_URL and a run of its own, like `test/mcp/flow.test.ts`.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';

const databaseUrl = process.env.TEST_DATABASE_URL;

// Before anything loads the app's configuration.
if (databaseUrl) Object.assign(process.env, { DATABASE_URL: databaseUrl, RESEND_API_KEY: '' });

const run = Date.now().toString(36);
type Person = { id: string; email: string; token: string; cookie: string; workspaceId: string };
let app: (request: Request) => Promise<Response>;
let closeDatabase = async () => {};

const call = async (method: string, path: string, options: { body?: unknown; headers?: Record<string, string> } = {}) => {
  const response = await app(
    new Request(`http://localhost:3000/api${path}`, {
      method,
      headers: { 'content-type': 'application/json', ...options.headers },
      body: options.body ? JSON.stringify(options.body) : undefined
    })
  );
  return { status: response.status, headers: response.headers, data: (await response.json()) as any };
};

const register = async (name: string): Promise<Person> => {
  const body = { name, email: `${name}-${run}@actjom.test`, password: 'Correct-horse-9!', phone: '628000000000' };
  const { data } = await call('POST', '/v1/auth/register', { body });
  const login = await call('POST', '/auth/login', { body });
  return {
    id: data.user.id,
    email: body.email,
    token: data.accessToken,
    cookie: login.headers.getSetCookie().map((cookie) => cookie.split(';')[0]).join('; '),
    workspaceId: data.workspace.id
  };
};

describe.skipIf(!databaseUrl)('accounts', () => {
  let ana: Person;
  let budi: Person;
  let admin: Person;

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

    [ana, budi, admin] = await Promise.all([register('ana'), register('budi'), register('admin')]);
    await client`update users set platform_admin = true where id = ${admin.id}`;
  }, 30_000);
  afterAll(() => closeDatabase());

  const nameOf = async (person: Person) =>
    (await call('GET', '/auth/me', { headers: { cookie: person.cookie } })).data.user?.name;

  // The web session and the mobile token reach the same routes.
  for (const session of ['cookie', 'authorization'] as const) {
    const as = (person: Person) => ({
      headers: { [session]: session === 'cookie' ? person.cookie : `Bearer ${person.token}` }
    });

    test(`other accounts are out of reach (${session})`, async () => {
      for (const id of [budi.id, crypto.randomUUID()]) {
        expect((await call('GET', `/users/${id}`, as(ana))).status).toBe(403);
        expect((await call('PATCH', `/users/${id}`, { ...as(ana), body: { name: 'X' } })).status).toBe(403);
        expect((await call('DELETE', `/users/${id}`, as(ana))).status).toBe(403);
      }
      const list = await call('GET', '/users', as(ana));
      expect([list.status, list.data.users]).toEqual([403, undefined]);
      expect(await nameOf(budi)).toBe('budi');
    });

    test(`the own profile can be read and edited, not deleted (${session})`, async () => {
      expect((await call('GET', `/users/${ana.id}`, as(ana))).data.user.email).toBe(ana.email);
      const edited = await call('PATCH', `/users/${ana.id.toUpperCase()}`, { ...as(ana), body: { name: `Ana ${session}` } });
      expect([edited.status, await nameOf(ana)]).toEqual([200, `Ana ${session}`]);
      expect((await call('DELETE', `/users/${ana.id}`, as(ana))).status).toBe(403);
    });
  }

  test('nobody gets in without a session', async () => {
    expect((await call('GET', '/users')).status).toBe(401);
    expect((await call('GET', `/users/${ana.id}`)).status).toBe(401);
    expect((await call('PATCH', `/users/${ana.id}`, { body: { name: 'X' } })).status).toBe(401);
    expect((await call('DELETE', `/users/${ana.id}`)).status).toBe(401);
  });

  test('members of a workspace still see each other', async () => {
    const as = { headers: { cookie: ana.cookie } };
    expect((await call('GET', `/workspaces/${ana.workspaceId}/members`, as)).data.members).toHaveLength(1);
    expect((await call('GET', `/workspaces/${ana.workspaceId}/chat/members`, as)).status).toBe(200);
  });

  test('a platform admin manages accounts', async () => {
    const as = { headers: { cookie: admin.cookie } };
    expect((await call('GET', '/users', as)).data.users.length).toBeGreaterThanOrEqual(3);
    expect((await call('GET', `/users/${budi.id}`, as)).data.user.email).toBe(budi.email);
    expect((await call('PATCH', `/users/${budi.id}`, { ...as, body: { name: 'Budi 2' } })).status).toBe(200);
    expect((await call('DELETE', `/users/${budi.id}`, as)).data).toEqual({ ok: true });
    expect((await call('GET', `/users/${budi.id}`, as)).status).toBe(404);
  });
});
