/**
 * Which workflow a Google Sheets connection may fill, against the real routes and Postgres.
 * Needs TEST_DATABASE_URL and a run of its own, like `test/mcp/flow.test.ts`.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';

const databaseUrl = process.env.TEST_DATABASE_URL;

// Before anything loads the app's configuration.
if (databaseUrl) Object.assign(process.env, { DATABASE_URL: databaseUrl, RESEND_API_KEY: '', GOOGLE_CLIENT_ID: 'id', GOOGLE_CLIENT_SECRET: 'secret' });

const run = Date.now().toString(36);
type Owner = { cookie: string; workspaceId: string; workflowId: string };
const realFetch = globalThis.fetch;

describe.skipIf(!databaseUrl)('google sheets connections', () => {
  let call: (method: string, path: string, cookie: string, body?: unknown) => Promise<{ status: number; data: any }>;
  let sql: typeof import('../../app/db').client;
  let sheets: typeof import('../../app/services/google-sheets');
  let ana: Owner;
  let budi: Owner;
  let connectionId: string;

  const register = async (name: string): Promise<Owner> => {
    const response = await call('POST', '/auth/register', '', {
      name, email: `${name}-${run}@actjom.test`, password: 'Correct-horse-9!', phone: '628000000000'
    });
    const workspaceId = response.data.workspace.id;
    const created = await call('POST', `/workspaces/${workspaceId}/workflows`, response.data.cookie, { name: 'Orders' });
    return { cookie: response.data.cookie, workspaceId, workflowId: created.data.workflow.id };
  };

  beforeAll(async () => {
    const { env } = await import('../../app/config/env');
    if (env.databaseUrl !== databaseUrl) throw new Error('Run this file on its own: the app already uses another database.');
    const migration = Bun.spawnSync(['bun', 'run', 'app/db/migrate.ts'], { env: process.env });
    if (migration.exitCode !== 0) throw new Error(migration.stderr.toString());

    const api = (await import('../../routes/api')).buildApi();
    sql = (await import('../../app/db')).client;
    sheets = await import('../../app/services/google-sheets');
    call = async (method, path, cookie, body) => {
      const response = await api.handle(new Request(`http://localhost:3000/api${path}`, {
        method,
        headers: { 'content-type': 'application/json', cookie },
        body: body ? JSON.stringify(body) : undefined
      }));
      const session = response.headers.getSetCookie().map((value) => value.split(';')[0]).join('; ');
      return { status: response.status, data: { ...((await response.json()) as any), cookie: session } };
    };

    [ana, budi] = await Promise.all([register('ana'), register('budi')]);
    connectionId = (await sheets.createConnection(ana.workspaceId, { name: 'Sheet', refreshToken: 'token' })).id;

    // Google answers with one customer row.
    globalThis.fetch = (async (input: string | URL | Request) => {
      const url = input instanceof Request ? input.url : String(input);
      if (url.includes('oauth2')) return Response.json({ access_token: 'access', expires_in: 3600 });
      if (url.includes('sheets.googleapis.com')) return Response.json({ values: [['Customer', '628111111111']] });
      throw new Error(`Unexpected request to ${url}`);
    }) as typeof fetch;
  }, 30_000);
  afterAll(async () => {
    globalThis.fetch = realFetch;
    await sql.end();
  });

  const path = () => `/workspaces/${ana.workspaceId}/integrations/google-sheets/${connectionId}`;
  const setup = (workflowId: string) => ({
    workflowId, spreadsheetId: 's', spreadsheetName: 'S', sheetName: 'Sheet1', columnMapping: { name: 0, wa: 1 }
  });
  const target = async () =>
    (await sql`select workflow_id from google_sheets_connections where id = ${connectionId}`)[0].workflow_id;
  const cardsIn = async (workflowId: string) =>
    (await sql`select count(*)::int as n from cards where workflow_id = ${workflowId}`)[0].n;

  test('a workflow of another workspace cannot be chosen', async () => {
    for (const workflowId of [budi.workflowId, crypto.randomUUID()]) {
      expect((await call('PUT', `${path()}/configure`, ana.cookie, setup(workflowId))).status).toBe(404);
      expect((await call('PATCH', path(), ana.cookie, { workflowId })).status).toBe(404);
    }
    expect(await target()).toBeNull();
  });

  test('a connection that already points elsewhere adds nothing there', async () => {
    await sql`update google_sheets_connections set workflow_id = ${budi.workflowId}, spreadsheet_id = 's',
      column_mapping = '{"name":0,"wa":1}' where id = ${connectionId}`;
    expect((await sheets.syncConnection(connectionId)).created).toBe(0);
    expect(await cardsIn(budi.workflowId)).toBe(0);
  });

  test('a workflow of the own workspace is filled', async () => {
    const saved = await call('PUT', `${path()}/configure`, ana.cookie, setup(ana.workflowId));
    expect([saved.status, saved.data.connection.workflowId]).toEqual([200, ana.workflowId]);
    expect((await sheets.syncConnection(connectionId)).created).toBe(1);
    expect(await cardsIn(ana.workflowId)).toBe(1);

    const renamed = await call('PATCH', path(), ana.cookie, { name: 'Renamed', workflowId: null });
    expect([renamed.status, renamed.data.connection.name, await target()]).toEqual([200, 'Renamed', null]);
  });
});
