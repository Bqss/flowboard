/**
 * The whole way from "add this URL" to using tools, with nothing mocked: real
 * routes, real Postgres. Needs an empty database in TEST_DATABASE_URL and a run
 * of its own (`bun test test/mcp/flow.test.ts`), so nothing loads the app first.
 */
import { afterAll, beforeAll, describe, expect, spyOn, test } from 'bun:test';
import { createHash, randomBytes } from 'node:crypto';

const databaseUrl = process.env.TEST_DATABASE_URL;
const APP = 'http://localhost:3000';

// Before anything loads the app's configuration.
if (databaseUrl) {
  Object.assign(process.env, {
    DATABASE_URL: databaseUrl,
    APP_URL: APP,
    WA_MOCK: '1',
    RESEND_API_KEY: '',
    GOOGLE_CLIENT_ID: 'test-client',
    GOOGLE_CLIENT_SECRET: 'test-secret'
  });
}

const CALLBACK = 'https://assistant.test/callback';

type Handler = (request: Request) => Promise<Response>;
let app: Handler;
let closeDatabase = async () => {};

const run = Date.now().toString(36);
const password = 'Correct-horse-9!';

const send = (path: string, init: RequestInit & { cookie?: string } = {}) => {
  const headers = new Headers(init.headers);
  if (init.cookie) headers.set('cookie', init.cookie);
  return app(new Request(`${APP}${path}`, { ...init, headers }));
};
const post = (path: string, body: unknown, cookie?: string) =>
  send(path, {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'content-type': 'application/json' },
    cookie
  });
const form = (path: string, body: Record<string, string>) =>
  send(path, { method: 'POST', body: new URLSearchParams(body) });
const cookiesOf = (response: Response) =>
  response.headers.getSetCookie().map((cookie) => cookie.split(';')[0]).join('; ');

const register = async (name: string) => {
  const email = `${name}-${run}@actjom.test`;
  const response = await post('/api/auth/register', { name, email, password, phone: '628000000000' });
  expect(response.status).toBeLessThan(300);
  const cookie = cookiesOf(response);
  const { user, workspace } = (await (await send('/api/auth/me', { cookie })).json()) as any;
  return { email, cookie, id: user.id as string, workspaceId: workspace.id as string };
};
type Person = Awaited<ReturnType<typeof register>>;

const registerApp = async () =>
  (await (
    await post('/oauth/register', { client_name: 'Test Assistant', redirect_uris: [CALLBACK] })
  ).json()) as { client_id: string };

const authorize = async (person: Person, clientId: string, scope?: string) => {
  const verifier = randomBytes(32).toString('base64url');
  const params: Record<string, string> = {
    client_id: clientId,
    redirect_uri: CALLBACK,
    response_type: 'code',
    code_challenge: createHash('sha256').update(verifier).digest('base64url'),
    code_challenge_method: 'S256',
    state: 'st',
    resource: `${APP}/mcp`,
    ...(scope ? { scope } : {})
  };
  const check = await send(`/api/mcp/authorize?${new URLSearchParams(params)}`, { cookie: person.cookie });
  expect(((await check.json()) as any).kind).toBe('consent');
  const decision = (await (await post('/api/mcp/authorize', { params, allow: true }, person.cookie)).json()) as any;
  const url = new URL(decision.redirectTo);
  expect(url.searchParams.get('state')).toBe('st');
  return { verifier, code: url.searchParams.get('code')! };
};

const exchange = (clientId: string, code: string, verifier: string) =>
  form('/oauth/token', {
    grant_type: 'authorization_code',
    client_id: clientId,
    code,
    code_verifier: verifier,
    redirect_uri: CALLBACK
  });

const connect = async (person: Person, scope?: string) => {
  const { client_id } = await registerApp();
  const { code, verifier } = await authorize(person, client_id, scope);
  const tokens = (await (await exchange(client_id, code, verifier)).json()) as any;
  return { clientId: client_id, code, verifier, access: tokens.access_token, refresh: tokens.refresh_token };
};

const rpc = (token: string | null, method: string, params: unknown = {}) =>
  send('/mcp', {
    method: 'POST',
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    headers: {
      'content-type': 'application/json',
      accept: 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {})
    }
  });
const callRaw = async (token: string, name: string, args: Record<string, unknown> = {}) => {
  const response = await rpc(token, 'tools/call', { name, arguments: args });
  const { result, error } = (await response.json()) as any;
  return {
    failed: Boolean(error || result?.isError),
    text: (error?.message ?? result?.content?.[0]?.text ?? '') as string
  };
};
const call = async (token: string, name: string, args: Record<string, unknown> = {}): Promise<any> => {
  const { failed, text } = await callRaw(token, name, args);
  if (failed) throw new Error(`${name}: ${text}`);
  return JSON.parse(text);
};
const refused = async (token: string, name: string, args: Record<string, unknown>) => {
  const { failed, text } = await callRaw(token, name, args);
  expect({ name, failed, text }).toMatchObject({ name, failed: true });
  return text;
};

describe.skipIf(!databaseUrl)('MCP from sign-in to tools', () => {
  let owner: Person;
  let member: Person;
  let stranger: Person;
  let token: string;
  let memberToken: string;
  let strangerToken: string;

  beforeAll(async () => {
    const { env } = await import('../../app/config/env');
    if (env.databaseUrl !== databaseUrl) throw new Error('Run this file on its own: the app already uses another database.');

    const migration = Bun.spawnSync(['bun', 'run', 'app/db/migrate.ts'], { env: process.env });
    if (migration.exitCode !== 0) throw new Error(migration.stderr.toString());

    const { buildApi } = await import('../../routes/api');
    const { handleMcpHttp } = await import('../../app/services/mcp/server');
    const { client } = await import('../../app/db');
    const api = buildApi();
    app = async (request) =>
      (await handleMcpHttp(request, (inner) => api.handle(inner))) ?? api.handle(request);
    closeDatabase = () => client.end();

    [owner, member, stranger] = await Promise.all([register('owner'), register('member'), register('stranger')]);
    token = (await connect(owner)).access;

    await call(token, 'invite_member', { workspaceId: owner.workspaceId, email: member.email });
    memberToken = (await connect(member)).access;
    strangerToken = (await connect(stranger)).access;
    const { invites } = await call(memberToken, 'list_my_invites');
    await call(memberToken, 'accept_invite', { token: invites[0].token });
  }, 60_000);

  afterAll(() => closeDatabase());

  test('an unknown caller is told where to sign in', async () => {
    const response = await rpc(null, 'initialize');
    expect(response.status).toBe(401);
    const metadataUrl = response.headers.get('www-authenticate')!.match(/resource_metadata="([^"]+)"/)![1];
    const resource = (await (await send(new URL(metadataUrl).pathname)).json()) as any;
    expect(resource.resource).toBe(`${APP}/mcp`);
    const server = (await (await send('/.well-known/oauth-authorization-server')).json()) as any;
    expect(server.issuer).toBe(resource.authorization_servers[0]);
    expect(server.code_challenge_methods_supported).toEqual(['S256']);
  });

  test('the handshake works and lists every tool', async () => {
    const init = (await (
      await rpc(token, 'initialize', {
        protocolVersion: '2025-06-18',
        capabilities: {},
        clientInfo: { name: 'test', version: '1' }
      })
    ).json()) as any;
    expect(init.result.serverInfo.name).toBe('actjom');
    const { mcpTools } = await import('../../app/services/mcp/tools');
    const { result } = (await (await rpc(token, 'tools/list')).json()) as any;
    expect(result.tools).toHaveLength(mcpTools.length);
    for (const tool of result.tools) expect(tool.annotations).toHaveProperty('destructiveHint');
  });

  test('a read-only connection has no writing tools', async () => {
    const { access } = await connect(owner, 'read');
    const { result } = (await (await rpc(access, 'tools/list')).json()) as any;
    expect(result.tools.length).toBeGreaterThan(10);
    expect(result.tools.every((tool: any) => tool.annotations.readOnlyHint)).toBe(true);
    await refused(access, 'create_board', { workspaceId: owner.workspaceId, name: 'x' });
  });

  test('codes work once, and copying one ends the connection', async () => {
    const connection = await connect(owner);
    expect((await rpc(connection.access, 'tools/list')).status).toBe(200);
    expect((await exchange(connection.clientId, connection.code, connection.verifier)).status).toBe(400);
    expect((await rpc(connection.access, 'tools/list')).status).toBe(401);

    const other = await registerApp();
    const fresh = await authorize(owner, other.client_id);
    expect((await exchange(other.client_id, fresh.code, 'w'.repeat(43))).status).toBe(400);
    expect((await exchange(connection.clientId, fresh.code, fresh.verifier)).status).toBe(400);
  });

  test('refresh rotates, revoke and disconnect end access', async () => {
    const first = await connect(owner);
    const refreshed = (await (
      await form('/oauth/token', {
        grant_type: 'refresh_token',
        client_id: first.clientId,
        refresh_token: first.refresh
      })
    ).json()) as any;
    expect((await rpc(refreshed.access_token, 'tools/list')).status).toBe(200);
    expect((await rpc(first.access, 'tools/list')).status).toBe(401);
    await form('/oauth/revoke', { client_id: first.clientId, token: refreshed.refresh_token });
    expect((await rpc(refreshed.access_token, 'tools/list')).status).toBe(401);

    const second = await connect(stranger);
    const { connections } = (await (await send('/api/mcp/connections', { cookie: stranger.cookie })).json()) as any;
    const denied = await send(`/api/mcp/connections/${connections[0].id}`, { method: 'DELETE', cookie: owner.cookie });
    expect(denied.status).toBe(404);
    const removed = await send(`/api/mcp/connections/${connections[0].id}`, {
      method: 'DELETE',
      cookie: stranger.cookie
    });
    expect(removed.status).toBe(200);
    expect((await rpc(second.access, 'tools/list')).status).toBe(401);
  });

  test('a foreign return address is never followed, and saying no returns an error', async () => {
    const { client_id } = await registerApp();
    const params = {
      client_id,
      redirect_uri: 'https://evil.test/cb',
      response_type: 'code',
      code_challenge: 'a'.repeat(43),
      code_challenge_method: 'S256'
    };
    const check = await send(`/api/mcp/authorize?${new URLSearchParams(params)}`, { cookie: owner.cookie });
    expect(await check.json()).toEqual({ kind: 'error', error: 'invalid_redirect' });
    expect((await post('/api/mcp/authorize', { params, allow: true }, owner.cookie)).status).toBe(400);
    expect((await post('/api/mcp/authorize', { params, allow: true })).status).toBe(401);
    const no = (await (
      await post('/api/mcp/authorize', { params: { ...params, redirect_uri: CALLBACK }, allow: false }, owner.cookie)
    ).json()) as any;
    expect(new URL(no.redirectTo).searchParams.get('error')).toBe('access_denied');
  });

  test('an admin who impersonates someone cannot connect an app', async () => {
    const { client_id } = await registerApp();
    const params = { client_id, redirect_uri: CALLBACK, response_type: 'code', code_challenge: 'a'.repeat(43), code_challenge_method: 'S256' };
    const response = await post('/api/mcp/authorize', { params, allow: true }, `${owner.cookie}; sid_impersonator=x`);
    expect(response.status).toBe(403);
  });

  test('task boards from start to end', async () => {
    const workspaceId = owner.workspaceId;
    const { board } = await call(token, 'create_board', { workspaceId, name: 'Launch' });
    const boardId = board.id;
    const opened = await call(token, 'get_board', { workspaceId, boardId });
    const columns = opened.columns ?? opened.board?.columns;
    const { task } = await call(token, 'create_task', {
      workspaceId,
      boardId,
      title: 'Write the brief',
      assigneeId: member.id,
      dueAt: '2027-02-01T17:00:00+07:00'
    });
    const where = { workspaceId, boardId, taskId: task.id };
    await call(token, 'move_task', { ...where, columnId: columns[1].id });
    await call(memberToken, 'add_task_comment', { ...where, content: 'On it' });
    await call(token, 'attach_link_to_task', { ...where, url: 'https://example.com/brief' });
    await call(token, 'attach_file_to_task', { ...where, fileName: 'brief.md', content: '# Brief' });
    const full = JSON.stringify(await call(token, 'get_task', where));
    for (const part of ['On it', 'example.com/brief', 'brief.md']) expect(full).toContain(part);
    expect(JSON.stringify(await call(token, 'find_tasks', { workspaceId, search: 'brief' }))).toContain(task.id);

    // Someone from another workspace, by id and as assignee.
    await refused(strangerToken, 'get_board', { workspaceId, boardId });
    await refused(strangerToken, 'get_task', { ...where, workspaceId: stranger.workspaceId });
    await refused(token, 'update_task', { ...where, assigneeId: stranger.id });
    await refused(strangerToken, 'buzz', { workspaceId: stranger.workspaceId, boardId, taskId: task.id });
    // A member cannot delete the owner's board.
    await refused(memberToken, 'delete_board', { workspaceId, boardId });

    await call(token, 'delete_task', where);
    await call(token, 'delete_board', { workspaceId, boardId });
    await refused(token, 'get_board', { workspaceId, boardId });
  });

  test('workflows, cards and who may touch them', async () => {
    const workspaceId = owner.workspaceId;
    const { workflow } = await call(token, 'create_workflow_with_stages', {
      workspaceId,
      name: 'Onboarding',
      stages: [
        { name: 'New', checklists: [{ label: 'Call', required: true }] },
        { name: 'Active', checklists: [] }
      ]
    });
    const where = { workspaceId, workflowId: workflow.id };
    const { stages } = await call(token, 'get_workflow', where);
    expect(stages).toHaveLength(2);

    const { card } = await call(token, 'create_card', { ...where, name: 'Test Customer', wa: '628000000001' });
    const cardId = card.id;
    const board = await call(token, 'get_workflow_board', { ...where, search: 'Test Customer' });
    expect(JSON.stringify(board)).toContain(cardId);
    // Required items come first; finishing the last one moves the card on by itself.
    expect(await refused(token, 'move_card', { ...where, cardId, stageId: stages[1].id })).toContain('checklist');
    const { detail } = await call(token, 'get_card', { ...where, cardId });
    const checklist = detail.checklist ?? detail.items;
    await call(token, 'check_card_item', { ...where, cardId, itemId: checklist[0].id, done: true });
    expect((await call(token, 'get_card', { ...where, cardId })).detail.stage.id).toBe(stages[1].id);
    await call(token, 'move_card', { ...where, cardId, stageId: stages[0].id });
    await call(token, 'assign_cards', { ...where, cardIds: [cardId], assigneeId: member.id });
    expect(JSON.stringify(await call(token, 'get_card', { ...where, cardId }))).toContain(member.id);
    await call(token, 'get_workflow_stats', { ...where, range: 7 });
    await call(token, 'get_workspace_stats', { workspaceId });
    await call(token, 'list_cards_waiting_action', { workspaceId });

    await refused(token, 'assign_cards', { ...where, cardIds: [cardId], assigneeId: stranger.id });
    await refused(strangerToken, 'get_card', { ...where, cardId });
    await refused(strangerToken, 'move_card', { ...where, workspaceId: stranger.workspaceId, cardId, stageId: stages[0].id });
    await refused(memberToken, 'delete_workflow', where);
    await refused(memberToken, 'create_workflow_with_stages', { workspaceId, name: 'x', stages: [{ name: 'a', checklists: [] }] });
    // A stage cannot point to another workspace's workflow.
    const foreign = await call(strangerToken, 'create_workflow', { workspaceId: stranger.workspaceId, name: 'Foreign' });
    await refused(token, 'update_stage', { ...where, stageId: stages[0].id, nextWorkflowId: foreign.workflow.id });

    await call(token, 'delete_card', { ...where, cardId });
    await call(token, 'delete_workflow', where);
  });

  test('team chat with paging, and no forwarding across workspaces', async () => {
    const workspaceId = owner.workspaceId;
    const direct = await call(token, 'start_direct_chat', { workspaceId, userId: member.id });
    const chat = { workspaceId, conversationId: direct.conversation.id };
    for (let index = 0; index < 53; index += 1) await call(token, 'send_message', { ...chat, body: `message ${index}` });
    const newest = await call(memberToken, 'read_messages', chat);
    expect(newest.messages).toHaveLength(50);
    const older = await call(memberToken, 'read_messages', { ...chat, before: newest.nextBefore });
    expect(older.messages.map((message: any) => message.body).sort()).toEqual(['message 0', 'message 1', 'message 2']);
    expect(older.nextBefore).toBeNull();

    const messageId = newest.messages.at(-1).id;
    await call(memberToken, 'toggle_message_reaction', { ...chat, messageId, reaction: '👍' });
    await call(token, 'send_file_message', { ...chat, fileName: 'a.txt', content: 'hello' });
    await refused(strangerToken, 'read_messages', chat);
    await refused(strangerToken, 'send_message', { ...chat, body: 'hi' });

    // The member is in both chats, but they belong to different workspaces.
    const own = await call(memberToken, 'create_workspace', { name: `Own ${run}` });
    const ownId = own.workspace.id;
    await call(memberToken, 'invite_member', { workspaceId: ownId, email: stranger.email });
    const elsewhere = await call(strangerToken, 'start_direct_chat', { workspaceId: stranger.workspaceId, email: member.email });
    await refused(memberToken, 'forward_message', {
      ...chat,
      messageId,
      targetConversationIds: [elsewhere.conversation.id]
    });
  }, 30_000);

  test('owner-only areas stay closed to members', async () => {
    const workspaceId = owner.workspaceId;
    await call(token, 'list_whatsapp_connections', { workspaceId });
    await call(token, 'list_sheets_connections', { workspaceId });
    for (const name of ['list_whatsapp_connections', 'list_whatsapp_messages', 'list_sheets_connections']) {
      await refused(memberToken, name, { workspaceId });
    }
    await refused(memberToken, 'change_member_role', { workspaceId, userId: member.id, role: 'admin' });
    await refused(memberToken, 'remove_member', { workspaceId, userId: owner.id });
    await refused(strangerToken, 'list_members', { workspaceId });
  });

  test('the remaining tools reach the right place', async () => {
    const workspaceId = owner.workspaceId;
    // A connection of its own: the rate limit counts per connection.
    const token = (await connect(owner)).access;
    const nobody = crypto.randomUUID();
    const ok = (name: string, args: Record<string, unknown> = {}) => call(token, name, args);

    // Workspace
    await ok('get_my_profile');
    await ok('list_workspaces');
    await ok('set_active_workspace', { workspaceId });
    await ok('rename_workspace', { workspaceId, name: `Renamed ${run}` });
    const { group } = await ok('create_member_group', { workspaceId, name: 'Sales', memberIds: [member.id] });
    await ok('list_member_groups', { workspaceId });
    await ok('update_member_group', { workspaceId, groupId: group.id, name: 'Sales 2', memberIds: [owner.id] });
    await refused(token, 'update_member_group', { workspaceId, groupId: group.id, memberIds: [stranger.id] });
    await ok('invite_member', { workspaceId, email: `new-${run}@actjom.test` });
    const { invites } = await ok('list_invites', { workspaceId });
    await ok('resend_invite', { workspaceId, inviteId: invites[0].id });
    const pending = (await ok('list_invites', { workspaceId })).invites;
    await ok('cancel_invite', { workspaceId, inviteId: pending[0].id });
    const settings = await ok('get_notification_settings', { workspaceId });
    await ok('update_notification_settings', { workspaceId, soundEnabled: !settings.settings.soundEnabled });
    expect((await ok('get_notification_settings', { workspaceId })).settings).toEqual({
      ...settings.settings,
      soundEnabled: !settings.settings.soundEnabled
    });

    // Boards
    const { board } = await ok('create_board', { workspaceId, name: 'Board', workspaceMemberGroupIds: [group.id] });
    const onBoard = { workspaceId, boardId: board.id };
    await ok('update_board', { ...onBoard, name: 'Board 2', workspaceMemberGroupIds: [] });
    await ok('list_boards', { workspaceId });
    const { column } = await ok('create_board_column', { ...onBoard, name: 'Review', color: 'sky' });
    await ok('update_board_column', { ...onBoard, columnId: column.id, name: 'Check' });
    const opened = await ok('get_board', onBoard);
    const columnIds = (opened.columns ?? opened.board.columns).map((item: any) => item.id).reverse();
    await ok('reorder_board_columns', { ...onBoard, columnIds });
    await ok('delete_board_column', { ...onBoard, columnId: column.id });
    const { label } = await ok('create_task_label', { ...onBoard, name: 'Urgent', color: 'rose' });
    await ok('update_task_label', { ...onBoard, labelId: label.id, name: 'Now' });
    await ok('list_task_labels', onBoard);
    const { task } = await ok('create_task', { ...onBoard, title: 'Task', labels: ['Now'], assigneeId: member.id });
    const onTask = { ...onBoard, taskId: task.id };
    const { comment } = await ok('add_task_comment', { ...onTask, content: 'a', mentionedUserIds: [member.id] });
    await ok('edit_task_comment', { ...onTask, commentId: comment.id, content: 'b' });
    await ok('delete_task_comment', { ...onTask, commentId: comment.id });
    const { attachment } = await ok('attach_link_to_task', { ...onTask, url: 'https://example.com' });
    await ok('delete_task_attachment', { ...onTask, attachmentId: attachment.id });
    await ok('complete_task', { ...onTask, completed: true });
    await ok('get_board_activity', onBoard);
    await ok('delete_task_label', { ...onBoard, labelId: label.id });
    const { notifications } = await call(memberToken, 'list_notifications', { workspaceId });
    await call(memberToken, 'mark_notification_read', { workspaceId, notificationId: notifications[0].id });
    await call(memberToken, 'mark_all_notifications_read', { workspaceId });

    // Workflows
    const next = (await ok('create_workflow', { workspaceId, name: 'After-sales' })).workflow;
    const { workflow } = await ok('create_workflow', { workspaceId, name: 'Sales' });
    const inFlow = { workspaceId, workflowId: workflow.id };
    await ok('update_workflow', { ...inFlow, description: 'How we sell', defaultAssigneeIds: [member.id] });
    await refused(token, 'update_workflow', { ...inFlow, allowedUserIds: [stranger.id] });
    const { stage } = await ok('create_stage', { ...inFlow, name: 'Extra' });
    const inStage = { ...inFlow, stageId: stage.id };
    await ok('update_stage', { ...inStage, nextWorkflowId: next.id, onReplyNotify: true });
    const setup = await ok('get_workflow', inFlow);
    const order = [stage.id, ...setup.stages.map((item: any) => item.id).filter((item: string) => item !== stage.id)];
    await ok('reorder_stages', { ...inFlow, stageIds: order });
    const checklistGroup = (await ok('create_checklist_group', { ...inStage, name: 'Start' })).group;
    const inGroup = { ...inStage, groupId: checklistGroup.id };
    await ok('update_checklist_group', { ...inGroup, name: 'Begin' });
    const { template } = await ok('create_checklist_item', { ...inStage, label: 'Hello', required: false });
    const onItem = { ...inStage, templateId: template.id };
    await ok('update_checklist_item', { ...onItem, label: 'Greet' });
    await ok('set_checklist_whatsapp_message', { ...onItem, kind: 'send', messageTemplate: 'Hi {{nama}}' });
    await ok('arrange_checklist', { ...inStage, items: [{ id: template.id, groupId: checklistGroup.id, position: 0 }] });
    await ok('delete_checklist_group', { ...inGroup, mode: 'move_up' });
    await ok('import_cards', { ...inFlow, csv: 'name,wa,product,tag\nImported,628000000009,Plan,new' });
    const flowBoard = JSON.stringify(await ok('get_workflow_board', inFlow));
    const cardId = (await ok('get_workflow_board', { ...inFlow, search: 'Imported' })).stages.flatMap(
      (item: any) => item.cards
    )[0].id;
    expect(flowBoard).toContain('Imported');
    const onCard = { ...inFlow, cardId };
    await ok('add_card_item', { ...onCard, label: 'Extra item' });
    const items = (await ok('get_card', onCard)).detail.checklist;
    await ok('delete_card_item', { ...onCard, itemId: items.at(-1).id });
    await ok('relay_card', onCard);
    await ok('delete_checklist_item', onItem);
    await refused(token, 'delete_stage', inStage);
    await ok('delete_card', onCard);
    await ok('delete_stage', inStage);

    // Chat
    await ok('list_chats');
    await ok('list_chats', { workspaceId, search: 'member' });
    await ok('get_board_or_workflow_chat', { workspaceId, type: 'taskboard', id: board.id });
    const room = (await ok('create_group_chat', { workspaceId, name: 'Room', memberIds: [member.id] })).conversation;
    const inRoom = { workspaceId, conversationId: room.id };
    await ok('rename_group_chat', { ...inRoom, name: 'Room 2' });
    await ok('get_chat', inRoom);
    await ok('remove_chat_participant', { ...inRoom, userId: member.id });
    await ok('add_chat_participant', { ...inRoom, userId: member.id });
    await refused(token, 'add_chat_participant', { ...inRoom, userId: stranger.id });
    const { message } = await ok('send_message', { ...inRoom, body: 'one' });
    await ok('edit_message', { ...inRoom, messageId: message.id, body: 'two' });
    await ok('toggle_message_pin', { ...inRoom, messageId: message.id });
    await ok('mark_chat_read', inRoom);
    await ok('delete_message', { ...inRoom, messageId: message.id });

    // Integrations: nothing is connected here, so each answers that it found none.
    for (const name of ['check_whatsapp_connection', 'disconnect_whatsapp', 'sync_sheets_connection', 'delete_sheets_connection']) {
      expect(await refused(token, name, { workspaceId, connectionId: nobody })).toContain('404');
    }
    for (const name of ['update_whatsapp_connection', 'update_sheets_connection']) {
      expect(await refused(token, name, { workspaceId, connectionId: nobody, name: 'x' })).toContain('404');
    }
    const message404 = { workspaceId, connectionId: nobody, to: '628000000000', message: 'x' };
    expect(await refused(token, 'send_whatsapp_test_message', message404)).toContain('404');
    const sheet = { workspaceId, connectionId: nobody, spreadsheetId: 's', sheetName: 't' };
    await refused(token, 'list_spreadsheets', { workspaceId, connectionId: nobody });
    await refused(token, 'list_sheet_tabs', { workspaceId, connectionId: nobody, spreadsheetId: 's' });
    await refused(token, 'get_sheet_headers', sheet);
    const configure = { ...sheet, spreadsheetName: 'n', columnMapping: { name: 0, wa: 1 } };
    expect(await refused(token, 'configure_sheets_connection', { ...configure, workflowId: next.id })).toContain('404');

    await ok('delete_member_group', { workspaceId, groupId: group.id });
  }, 30_000);

  test('wrong arguments are explained, not ignored', async () => {
    expect(await refused(token, 'create_board', { workspaceId: owner.workspaceId, nme: 'x' })).toContain('nme');
  });

  test('one connection cannot flood the server', async () => {
    const { access } = await connect(owner, 'read');
    const statuses = await Promise.all(Array.from({ length: 125 }, async () => (await rpc(access, 'ping')).status));
    expect(statuses.filter((status) => status === 429)).toHaveLength(5);
  });

  test('existing API keys keep their tools and scope', async () => {
    const created = (await (
      await post(
        `/api/workspaces/${owner.workspaceId}/api-keys`,
        { label: 'Bot', scopeMode: 'all', enabledTools: ['list_workflows', 'create_card'] },
        owner.cookie
      )
    ).json()) as any;
    const key = created.key?.key ?? created.key;
    expect(key).toStartWith('fbm_');
    const { result } = (await (await rpc(key, 'tools/list')).json()) as any;
    expect(result.tools.map((tool: any) => tool.name).sort()).toEqual(['create_card', 'list_workflows']);
    expect((await callRaw(key, 'list_workflows')).failed).toBe(false);
    expect((await rpc('fbm_wrong', 'tools/list')).status).toBe(401);
  });

  test('Google sign-in brings people back to the consent page, never to another site', async () => {
    const target = '/oauth/authorize?client_id=a&redirect_uri=https%3A%2F%2Fx.test%2Fcb&state=s%2Bt';
    const google = spyOn(globalThis, 'fetch').mockImplementation((async (input: string | URL | Request) => {
      const url = String(input instanceof Request ? input.url : input);
      return Response.json(
        url.includes('token')
          ? { access_token: 'x', id_token: 'x' }
          : { sub: `g-${run}`, email: `google-${run}@actjom.test`, email_verified: true, name: 'Google Person' }
      );
    }) as unknown as typeof fetch);
    try {
      for (const [redirect, expected] of [
        [target, target],
        ['https://evil.test/', '/dashboard/chat'],
        ['//evil.test/', '/dashboard/chat']
      ]) {
        const start = await send(`/api/auth/google?redirect=${encodeURIComponent(redirect)}`);
        const state = new URL(start.headers.get('location')!).searchParams.get('state');
        const back = await send(`/api/auth/google/callback?code=c&state=${state}`, { cookie: cookiesOf(start) });
        expect(back.headers.get('location')).toBe(expected);
      }
    } finally {
      google.mockRestore();
    }
  });

  test('changing the password disconnects every app', async () => {
    const response = await post(
      '/api/auth/change-password',
      { currentPassword: password, newPassword: `${password}2` },
      stranger.cookie
    );
    expect(response.status).toBe(200);
    expect((await rpc(strangerToken, 'tools/list')).status).toBe(401);
  });
});
