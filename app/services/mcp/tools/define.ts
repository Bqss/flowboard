/**
 * How an ActJom MCP tool is described.
 *
 * A tool is one call to the app's own API, made as the signed-in person. Path
 * placeholders (`:boardId`) and `query` names are taken from the arguments; what
 * is left becomes the JSON body. Roles, membership and validation therefore stay
 * in the API and cannot drift from what the app allows.
 */
import { z } from 'zod';

export type ToolArgs = Record<string, any>;
export type ApiCall = (
  method: string,
  path: string,
  options?: { query?: Record<string, unknown>; body?: unknown }
) => Promise<any>;

/** What a tool can do. The client uses it to decide when to ask the person first. */
export type ToolEffect =
  | 'read'
  | 'write'
  /** Removes or ends something. */
  | 'delete'
  /** Can make ActJom send WhatsApp messages to customers. */
  | 'whatsapp'
  /** Sends an email to someone. */
  | 'email';

export type ToolDefinition = {
  name: string;
  title: string;
  description: string;
  effect: ToolEffect;
  input: z.ZodRawShape;
  /** Arguments that name people; every one must be a member of the workspace. */
  people?: string[];
  /** Runs before the call; throws ToolError to refuse. */
  check?: (args: ToolArgs, api: ApiCall) => Promise<void>;
  /** Trims an answer that would be too large or noisy for a chat. */
  shape?: (data: any, args: ToolArgs) => unknown;
} & (
  | { call: string; query?: string[]; local?: string[] }
  | { run: (args: ToolArgs, api: ApiCall) => Promise<unknown> }
);

export class ToolError extends Error {}

/* Field builders. Each call returns a new schema: zod turns a shared instance
   into a `$ref`, which some MCP clients cannot follow. */
export const id = (description: string) => z.uuid().describe(description);
export const ids = (description: string, max = 100) =>
  z.array(z.uuid()).min(1).max(max).describe(description);
export const text = (max: number, description?: string) => {
  const schema = z.string().trim().min(1).max(max);
  return description ? schema.describe(description) : schema;
};
export const workspaceId = () => id('Workspace id from list_workspaces.');
export const workflowId = () => id('Workflow id from list_workflows.');
export const boardId = () => id('Task board id from list_boards.');
export const taskId = () => id('Task id from get_board, find_tasks or get_task.');
export const cardId = () => id('Card id from get_workflow_board.');
export const stageId = () => id('Stage id from get_workflow.');
export const conversationId = () => id('Conversation id from list_chats.');
export const messageId = () => id('Message id from read_messages.');
export const color = () =>
  z.enum(['indigo', 'amber', 'emerald', 'sky', 'rose']).optional().describe('Colour name.');

const INLINE_IMAGE = /data:image\/[a-z+.-]+;base64,[A-Za-z0-9+/=\s]+/gi;
export const IMAGE_MARKER = 'actjom-inline-image';

/** Pictures pasted into rich text are stored as base64; they would fill the whole chat. */
export const withoutInlineImages = (json: string) => json.replace(INLINE_IMAGE, IMAGE_MARKER);

export const refuseImageMarker = (value: unknown) => {
  if (typeof value === 'string' && value.includes(IMAGE_MARKER)) {
    throw new ToolError(
      'This description holds pictures that cannot be written back from here. Edit it in ActJom, or add a comment instead.'
    );
  }
};
