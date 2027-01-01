/**
 * Workflows, cards, buzz, forwarding and API keys stay inside their workspace and its access settings,
 * against the real routes and Postgres.
 * Needs TEST_DATABASE_URL and a run of its own, like `test/mcp/flow.test.ts`.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';

const databaseUrl = process.env.TEST_DATABASE_URL;

// Before anything loads the app's configuration.
if (databaseUrl) Object.assign(process.env, { DATABASE_URL: databaseUrl, RESEND_API_KEY: '' });

const run = Date.now().toString(36);
type Person = { id: string; email: string; cookie: string; workspaceId: string };
type Flow = { id: string; stageId: string; templateId: string };
let sql: typeof import('../../app/db').client;
let call: (method: string, path: string, person: Person | null, body?: unknown) => Promise<{ status: number; data: any; cookie: string }>;

describe.skipIf(!databaseUrl)('workspace scope', () => {
  // Ana owns a workspace with Mira and Nino in it. Budi only has a workspace of their own.
  let ana: Person;
  let mira: Person;
  let nino: Person;
  let budi: Person;
  let flow: Flow;
  let budiFlow: Flow;
  let inAna: string;

  const register = async (name: string): Promise<Person> => {
    const email = `${name}-${run}@actjom.test`;
    const { data, cookie } = await call('POST', '/auth/register', null, {
      name, email, password: 'Correct-horse-9!', phone: '628000000000'
    });
    return { id: data.user.id, email, cookie, workspaceId: data.workspace.id };
  };
  const join = async (person: Person) => {
    const { data } = await call('POST', `${inAna}/invites`, ana, { email: person.email });
    expect((await call('POST', '/workspaces/invites/accept', person, { token: data.invite.token })).status).toBe(200);
  };
  const createFlow = async (person: Person): Promise<Flow> => {
    const path = `/workspaces/${person.workspaceId}/workflows`;
    const { data } = await call('POST', path, person, { name: 'Orders' });
    const stageId = data.stages[0].id;
    const template = await call('POST', `${path}/${data.workflow.id}/stages/${stageId}/templates`, person, { label: 'Original' });
    return { id: data.workflow.id, stageId, templateId: template.data.template.id };
  };
  const createTask = async (person: Person, title: string) => {
    const path = `/workspaces/${person.workspaceId}/boards`;
    const { board } = (await call('POST', path, person, { name: 'Board' })).data;
    const { task } = (await call('POST', `${path}/${board.id}/tasks`, person, { title })).data;
    return { id: task.id as string, boardId: board.id as string };
  };

  beforeAll(async () => {
    const { env } = await import('../../app/config/env');
    if (env.databaseUrl !== databaseUrl) throw new Error('Run this file on its own: the app already uses another database.');
    const migration = Bun.spawnSync(['bun', 'run', 'app/db/migrate.ts'], { env: process.env });
    if (migration.exitCode !== 0) throw new Error(migration.stderr.toString());

    const api = (await import('../../routes/api')).buildApi();
    sql = (await import('../../app/db')).client;
    call = async (method, path, person, body) => {
      const response = await api.handle(new Request(`http://localhost:3000/api${path}`, {
        method,
        headers: { 'content-type': 'application/json', cookie: person?.cookie ?? '' },
        body: body ? JSON.stringify(body) : undefined
      }));
      const text = await response.text();
      return {
        status: response.status,
        data: text.startsWith('{') ? JSON.parse(text) : text,
        cookie: response.headers.getSetCookie().map((value) => value.split(';')[0]).join('; ')
      };
    };

    [ana, mira, nino, budi] = await Promise.all(['ana', 'mira', 'nino', 'budi'].map(register)) as [Person, Person, Person, Person];
    inAna = `/workspaces/${ana.workspaceId}`;
    await join(mira);
    await join(nino);
    [flow, budiFlow] = await Promise.all([createFlow(ana), createFlow(budi)]);
  }, 30_000);
  afterAll(() => sql?.end());

  test('a checklist template is only changed through its own stage', async () => {
    const through = (own: Flow, templateId: string) =>
      call('PATCH', `/workspaces/${budi.workspaceId}/workflows/${own.id}/stages/${own.stageId}/templates/${templateId}`, budi, { label: 'Changed' });
    const label = async (id: string) => (await sql`select label from checklist_templates where id = ${id}`)[0].label;

    expect((await through(budiFlow, flow.templateId)).status).toBe(404);
    expect(await label(flow.templateId)).toBe('Original');
    expect((await through(budiFlow, budiFlow.templateId)).data.template.label).toBe('Changed');
  });

  test('a buzz stays between people of the workspace', async () => {
    const task = await createTask(ana, 'Quarter numbers');
    const own = await createTask(budi, 'Own task');
    const buzz = (person: Person, body: object) => call('POST', `/workspaces/${person.workspaceId}/chat/buzz`, person, body);
    const inbox = async (person: Person) =>
      (await sql`select count(*)::int as n from notifications where user_id = ${person.id} and title like '%BOMB%'`)[0].n;

    for (const body of [
      { taskId: task.id, targetUserId: ana.id },
      { taskId: own.id, targetUserId: ana.id },
      { targetUserId: ana.id }
    ]) {
      const refused = await buzz(budi, body);
      expect([refused.status, JSON.stringify(refused.data).includes('Quarter')]).toEqual([400, false]);
    }
    expect(await inbox(ana)).toBe(0);

    // Two owners of one workspace cannot pass on a task of another one either.
    await sql`insert into workspace_members (workspace_id, user_id, role) values (${budi.workspaceId}, ${nino.id}, 'owner')`;
    expect((await buzz(budi, { taskId: task.id, targetUserId: nino.id })).status).toBe(400);
    expect((await buzz(budi, { taskId: own.id, targetUserId: nino.id })).status).toBe(200);
    expect(await inbox(nino)).toBe(1);

    expect((await buzz(ana, { taskId: task.id, targetUserId: mira.id })).status).toBe(200);
    expect(await inbox(mira)).toBe(1);
    expect((await buzz(ana, { targetUserId: mira.id })).status).toBe(200);
  });

  test('a limited workflow is hidden from everyone left out of it', async () => {
    const limited = await createFlow(ana);
    const path = `${inAna}/workflows/${limited.id}`;
    const { card } = (await call('POST', `${path}/cards`, ana, { name: 'Customer', wa: '628000000009' })).data;
    await sql`update cards set wa_error_flag = true where id = ${card.id}`;

    const waiting = async (person: Person) =>
      (await call('GET', `${inAna}/workflows/waiting-action`, person)).data.cards.some((row: any) => row.cardId === card.id);
    const counted = async (person: Person) =>
      (await call('GET', `${inAna}/workflows/stats?workflowId=${limited.id}`, person)).data.stats.totalCards;
    const reassign = (person: Person) =>
      call('POST', `${inAna}/workflows/cards/bulk-assign`, person, { cardIds: [card.id], assigneeId: person.id });
    const expectAccess = async (person: Person, allowed: boolean) => {
      expect((await call('GET', path, person)).status).toBe(allowed ? 200 : 404);
      expect([await waiting(person), await counted(person)]).toEqual([allowed, allowed ? 1 : 0]);
      expect((await reassign(person)).status).toBe(allowed ? 200 : 400);
    };

    await expectAccess(mira, true);

    await call('PATCH', path, ana, { allowedUserIds: [nino.id] });
    await expectAccess(mira, false);
    await expectAccess(nino, true);
    await expectAccess(ana, true);

    // Several groups: a member of the second one gets in as well.
    const groups = await Promise.all(
      [[ana.id], [mira.id]].map(async (memberIds, index) => {
        const [group] = await sql`insert into workspace_member_groups (workspace_id, name, created_by_id)
          values (${ana.workspaceId}, ${`Group ${index} ${run}`}, ${ana.id}) returning id`;
        for (const id of memberIds) await sql`insert into workspace_member_group_members (group_id, user_id) values (${group.id}, ${id})`;
        return group.id as string;
      })
    );
    await call('PATCH', path, ana, { allowedUserIds: [], workspaceMemberGroupIds: groups });
    await expectAccess(mira, true);
    await expectAccess(nino, false);
  });

  test('only people of the workspace can be put on workflows', async () => {
    const path = `${inAna}/workflows/${flow.id}`;
    for (const body of [
      { ownerId: budi.id },
      { defaultAssigneeId: budi.id },
      { defaultAssigneeIds: [ana.id, budi.id] },
      { allowedUserIds: [budi.id] }
    ]) {
      expect((await call('POST', `${inAna}/workflows`, ana, { name: 'New', ...body })).status).toBe(400);
      expect((await call('PATCH', path, ana, body)).status).toBe(400);
    }
  });

  test('only people of the workspace can be put on cards', async () => {
    const path = `${inAna}/workflows/${flow.id}`;
    expect((await call('POST', `${path}/cards`, ana, { name: 'C', wa: '628000000011', assigneeId: budi.id })).status).toBe(400);
    const { card } = (await call('POST', `${path}/cards`, ana, { name: 'C', wa: '628000000011', assigneeId: mira.id })).data;
    expect((await call('PATCH', `${path}/cards/${card.id}/assignee`, ana, { assigneeId: budi.id })).status).toBe(400);
    expect((await call('POST', `${inAna}/workflows/cards/bulk-assign`, ana, { cardIds: [card.id], assigneeId: budi.id })).status).toBe(400);
    expect((await sql`select assignee_id from cards where id = ${card.id}`)[0].assignee_id).toBe(mira.id);
    expect((await call('PATCH', `${path}/cards/${card.id}/assignee`, ana, { assigneeId: null })).data.card.assigneeId).toBeNull();
    expect((await call('POST', `${inAna}/workflows/cards/bulk-assign`, ana, { cardIds: [card.id], assigneeId: nino.id })).data.updated).toBe(1);
  });

  test('only people of the workspace can be put on boards', async () => {
    expect((await call('POST', `${inAna}/boards`, ana, { name: 'B', allowedUserIds: [budi.id] })).status).toBe(400);
    const { board } = (await call('POST', `${inAna}/boards`, ana, { name: 'B', allowedUserIds: [mira.id] })).data;
    expect((await call('PATCH', `${inAna}/boards/${board.id}`, ana, { allowedUserIds: [budi.id] })).status).toBe(400);
    expect((await call('PATCH', `${inAna}/boards/${board.id}`, ana, { allowedUserIds: [nino.id] })).data.board.allowedUserIds).toEqual([nino.id]);
  });

  test('settings that still list someone who left can be saved', async () => {
    const path = `${inAna}/workflows/${flow.id}`;
    const settings = { defaultAssigneeIds: [budi.id], allowedUserIds: [budi.id, mira.id] };
    await sql`update workflows set default_assignee_ids = ${settings.defaultAssigneeIds}, allowed_user_ids = ${settings.allowedUserIds} where id = ${flow.id}`;
    const saved = await call('PATCH', path, ana, { name: 'Renamed', ...settings });
    expect([saved.status, saved.data.workflow.name, saved.data.workflow.allowedUserIds]).toEqual([200, 'Renamed', settings.allowedUserIds]);
  });

  describe('chat', () => {
    let fromAna: string;
    let fromBudi: string;
    let file: string;

    const talk = async (person: Person, workflow: Flow) =>
      (await call('GET', `/workspaces/${person.workspaceId}/chat/context/workflow/${workflow.id}`, person)).data.conversation.id as string;
    const send = (person: Person, conversationId: string) =>
      call('POST', `/workspaces/${person.workspaceId}/chat/conversations/${conversationId}/messages`, person, {
        body: 'Look', clientMessageId: crypto.randomUUID(), attachmentIds: [file]
      });

    beforeAll(async () => {
      [fromAna, fromBudi] = await Promise.all([talk(ana, flow), talk(budi, budiFlow)]);
      [{ id: file }] = (await sql`insert into chat_attachments (conversation_id, workspace_id, uploader_id, file_name, file_path, file_type, file_size)
        values (${fromAna}, ${ana.workspaceId}, ${ana.id}, 'secret.pdf', '/chat-uploads/secret.pdf', 'application/pdf', 1) returning id`) as any;
    });

    test('a file is only sent by its uploader in its conversation', async () => {
      expect((await send(budi, fromBudi)).data.message.attachments).toEqual([]);
      expect((await send(ana, fromAna)).data.message.attachments.map((item: any) => item.id)).toEqual([file]);
    });

    test('someone who left the workspace cannot forward from its conversations', async () => {
      const { message } = (await send(ana, fromAna)).data;
      await sql`insert into chat_participants (conversation_id, workspace_id, user_id) values (${fromAna}, ${ana.workspaceId}, ${budi.id})`;
      const forward = (person: Person, to: string) =>
        call('POST', `/workspaces/${person.workspaceId}/chat/conversations/${fromAna}/messages/${message.id}/forward`, person, { targetConversationIds: [to] });
      expect((await forward(budi, fromBudi)).status).toBe(400);
      expect((await forward(ana, fromBudi)).data.count ?? 0).toBe(0);
      expect((await forward(ana, fromAna)).data.count).toBe(1);
    });
  });

  test('revoking a key of another workspace leaves that key as it was', async () => {
    const { key } = (await call('POST', `${inAna}/api-keys`, ana, { label: 'Key', scopeMode: 'selected', workflowIds: [flow.id] })).data;
    const limits = async () => (await sql`select count(*)::int as n from mcp_api_key_workflows where api_key_id = ${key.id}`)[0].n;
    await call('POST', `/workspaces/${budi.workspaceId}/api-keys/revoke`, budi, { keyId: key.id });
    expect(await limits()).toBe(1);
    expect((await call('POST', `${inAna}/api-keys/revoke`, ana, { keyId: key.id })).status).toBe(200);
    expect(await limits()).toBe(0);
  });
});
