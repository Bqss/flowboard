/**
 * Runs an MCP tool: turns it into requests to the app's own API, made in
 * process as the signed-in person.
 */
import type { User } from '@db';
import { env } from '@config/env';
import { markRequestActor } from '@services/request-actor';
import { ToolError, withoutInlineImages, type ApiCall, type ToolArgs, type ToolDefinition } from './tools/define';

export type Dispatch = (request: Request) => Promise<Response> | Response;

/** A tool result goes into a chat; more than this would crowd everything else out. */
const MAX_RESULT_CHARS = 100_000;

export const createApiCall =
  (user: User, dispatch: Dispatch): ApiCall =>
  async (method, path, { query, body } = {}) => {
    const url = new URL(`/api${path}`, env.appUrl);
    for (const [key, value] of Object.entries(query ?? {})) {
      if (value !== undefined && value !== null) url.searchParams.set(key, String(value));
    }
    const isForm = body instanceof FormData;
    const request = new Request(url, {
      method,
      ...(body === undefined
        ? {}
        : {
            body: isForm ? body : JSON.stringify(body),
            headers: isForm ? undefined : { 'content-type': 'application/json' }
          })
    });

    const response = await dispatch(markRequestActor(request, user));
    const raw = await response.text();
    let data: any;
    try {
      data = raw ? JSON.parse(raw) : {};
    } catch {
      data = { error: raw.slice(0, 300) };
    }
    if (!response.ok) {
      const reason = data?.error ?? data?.message ?? 'The request failed.';
      throw new ToolError(`${typeof reason === 'string' ? reason : JSON.stringify(reason)} (${response.status})`);
    }
    return data;
  };

/** Splits the arguments of a tool over its path, query and JSON body. */
export const buildCall = (tool: Extract<ToolDefinition, { call: string }>, args: ToolArgs) => {
  const [method, template] = tool.call.split(' ') as [string, string];
  const rest: ToolArgs = { ...args };
  const path = template.replace(/:(\w+)/g, (_, name: string) => {
    const value = rest[name];
    delete rest[name];
    return encodeURIComponent(String(value));
  });
  const query: ToolArgs = {};
  for (const name of tool.query ?? []) {
    query[name] = rest[name];
    delete rest[name];
  }
  for (const name of tool.local ?? []) delete rest[name];
  const hasBody = method !== 'GET' && Object.values(rest).some((value) => value !== undefined);
  return { method, path, query, body: hasBody ? rest : undefined };
};

const checkPeople = async (names: string[], args: ToolArgs, api: ApiCall) => {
  const people = names.flatMap((name) => args[name] ?? []) as string[];
  if (people.length === 0) return;
  const { members } = await api('GET', `/workspaces/${args.workspaceId}/members`);
  const known = new Set(members.map((member: { id: string }) => member.id));
  const unknown = people.filter((person) => !known.has(person));
  if (unknown.length > 0) {
    throw new ToolError(`Not a member of this workspace: ${unknown.join(', ')}. Use user ids from list_members.`);
  }
};

export const runTool = async (tool: ToolDefinition, args: ToolArgs, api: ApiCall): Promise<string> => {
  if (tool.people) await checkPeople(tool.people, args, api);
  await tool.check?.(args, api);

  let data: unknown;
  if ('run' in tool) {
    data = await tool.run(args, api);
  } else {
    const { method, path, query, body } = buildCall(tool, args);
    data = await api(method, path, { query, body });
  }
  if (tool.shape) data = tool.shape(data, args);

  const json = withoutInlineImages(JSON.stringify(data ?? { ok: true }));
  if (json.length > MAX_RESULT_CHARS) {
    throw new ToolError('The answer is too long to show here. Ask for less: use search, a filter or a smaller limit.');
  }
  return json;
};
