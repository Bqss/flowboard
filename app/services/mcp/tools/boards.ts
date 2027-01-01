import { z } from 'zod';
import {
  ToolError,
  boardId,
  color,
  id,
  ids,
  refuseImageMarker,
  taskId,
  text,
  workspaceId,
  type ToolDefinition
} from './define';
import { buildFile, fileInput } from './files';

const TASKS = '/workspaces/:workspaceId/boards/:boardId/tasks/:taskId';
const PREVIEW = 200;

const columnId = () => id('Column id from get_board.');
const labelId = () => id('Label id from list_task_labels.');
const when = (what: string) =>
  z
    .string()
    .min(1)
    .nullable()
    .optional()
    .describe(`${what}, ISO 8601 with offset, e.g. 2027-01-31T17:00:00+07:00. null clears it.`);

const boardFields = {
  description: z.string().max(2000).nullable().optional(),
  labels: z.array(text(50)).optional().describe('Labels of the board itself.'),
  workspaceMemberGroupIds: z
    .array(z.uuid())
    .optional()
    .describe('Only these member groups see the board. Empty list: everyone in the workspace.'),
  allowedUserIds: z.array(z.uuid()).optional().describe('People who see the board besides the groups.')
};

const taskFields = {
  description: z
    .string()
    .max(10000)
    .nullable()
    .optional()
    .describe('Simple HTML (p, strong, em, ul, ol, li, a, h3) or plain text.'),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  labels: z.array(text(50)).max(20).optional().describe('Label names from list_task_labels.'),
  assigneeId: z.uuid().nullable().optional().describe('User id from list_members. null: nobody.'),
  startAt: when('Start'),
  dueAt: when('Due date'),
  recurrence: z.enum(['never', 'daily', 'weekly']).optional(),
  recurrenceDays: z
    .array(z.int().min(0).max(6))
    .max(7)
    .optional()
    .describe('For weekly: 0 = Sunday to 6 = Saturday.')
};

const plain = (html: unknown) =>
  typeof html === 'string' ? html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : '';

/** One line per task: the full text comes from get_task. */
const taskSummary = ({ description, ...task }: any) => {
  const preview = plain(description);
  return {
    ...task,
    ...(preview ? { descriptionPreview: preview.slice(0, PREVIEW) + (preview.length > PREVIEW ? '…' : '') } : {})
  };
};

type TaskFilter = {
  search?: string;
  assigneeId?: string;
  includeCompleted?: boolean;
  dueBefore?: string;
};

const matches = (task: any, filter: TaskFilter) => {
  if (!filter.includeCompleted && task.completedAt) return false;
  if (filter.assigneeId && task.assigneeId !== filter.assigneeId) return false;
  if (filter.dueBefore && !(task.dueAt && new Date(task.dueAt) <= new Date(filter.dueBefore))) return false;
  if (!filter.search) return true;
  const haystack = `${task.title} ${plain(task.description)} ${(task.labels ?? []).join(' ')}`;
  return haystack.toLowerCase().includes(filter.search.toLowerCase());
};

const filterInput = {
  search: text(200, 'Words in the title, description or labels.').optional(),
  assigneeId: z.uuid().optional().describe('Only tasks of this person.'),
  includeCompleted: z.boolean().optional().describe('Also completed tasks. Default false.')
};

export const boardTools: ToolDefinition[] = [
  {
    name: 'list_boards',
    title: 'List task boards',
    description: 'Task boards the person can see in a workspace.',
    effect: 'read',
    input: { workspaceId: workspaceId() },
    call: 'GET /workspaces/:workspaceId/boards'
  },
  {
    name: 'find_tasks',
    title: 'Find tasks',
    description:
      'Search tasks across every board the person can see in a workspace. For "my tasks" pass their own id from get_my_profile as assigneeId; for "due today" or overdue pass dueBefore.',
    effect: 'read',
    input: {
      workspaceId: workspaceId(),
      ...filterInput,
      dueBefore: z.string().optional().describe('Only tasks due at or before this time, ISO 8601 with offset.'),
      limit: z.int().min(1).max(200).optional().describe('Default 50.')
    },
    run: async ({ workspaceId: workspace, limit = 50, ...filter }, api) => {
      if (filter.dueBefore && Number.isNaN(Date.parse(filter.dueBefore))) {
        throw new ToolError('dueBefore is not a valid date.');
      }
      const { boards } = await api('GET', `/workspaces/${workspace}/boards`);
      const tasks: any[] = [];
      for (const board of boards) {
        const view = await api('GET', `/workspaces/${workspace}/boards/${board.id}/board`);
        for (const column of view.board.columns) {
          for (const task of column.tasks) {
            if (matches(task, filter)) {
              tasks.push({ boardId: board.id, boardName: board.name, columnName: column.name, ...taskSummary(task) });
            }
          }
        }
      }
      const due = (task: any) => (task.dueAt ? Date.parse(task.dueAt) : Number.POSITIVE_INFINITY);
      tasks.sort((a, b) => (due(a) === due(b) ? 0 : due(a) - due(b)));
      return { total: tasks.length, tasks: tasks.slice(0, limit) };
    }
  },
  {
    name: 'get_board',
    title: 'Open task board',
    description: 'Columns of a board with their tasks, in order. Descriptions are shortened; get_task has the full text, comments and attachments.',
    effect: 'read',
    input: { workspaceId: workspaceId(), boardId: boardId(), ...filterInput },
    call: 'GET /workspaces/:workspaceId/boards/:boardId/board',
    local: ['search', 'assigneeId', 'includeCompleted'],
    shape: ({ board }, args) => ({
      columns: board.columns.map((column: any) => ({
        ...column,
        taskCount: column.tasks.length,
        tasks: column.tasks.filter((task: any) => matches(task, args)).map(taskSummary)
      }))
    })
  },
  {
    name: 'create_board',
    title: 'Create task board',
    description: 'Create a task board. It starts with default columns.',
    effect: 'write',
    input: { workspaceId: workspaceId(), name: text(120), ...boardFields },
    people: ['allowedUserIds'],
    call: 'POST /workspaces/:workspaceId/boards'
  },
  {
    name: 'update_board',
    title: 'Update task board',
    description: 'Change the name, description, labels or who can see a board. Board creator or workspace owner.',
    effect: 'write',
    input: { workspaceId: workspaceId(), boardId: boardId(), name: text(120).optional(), ...boardFields },
    people: ['allowedUserIds'],
    call: 'PATCH /workspaces/:workspaceId/boards/:boardId'
  },
  {
    name: 'delete_board',
    title: 'Delete task board',
    description: 'Permanently delete a board with all its tasks, comments and files. Board creator or workspace owner.',
    effect: 'delete',
    input: { workspaceId: workspaceId(), boardId: boardId() },
    call: 'DELETE /workspaces/:workspaceId/boards/:boardId'
  },
  {
    name: 'get_board_activity',
    title: 'Board activity',
    description: 'What happened on a board, newest first; with taskId only that task.',
    effect: 'read',
    input: {
      workspaceId: workspaceId(),
      boardId: boardId(),
      taskId: taskId().optional(),
      limit: z.int().min(1).max(100).optional().describe('Default 50.')
    },
    call: 'GET /workspaces/:workspaceId/boards/:boardId/activity',
    query: ['taskId', 'limit']
  },
  {
    name: 'create_board_column',
    title: 'Add board column',
    description: 'Add a column at the end of a board. Board creator or workspace owner.',
    effect: 'write',
    input: { workspaceId: workspaceId(), boardId: boardId(), name: text(120), color: color() },
    call: 'POST /workspaces/:workspaceId/boards/:boardId/columns'
  },
  {
    name: 'update_board_column',
    title: 'Update board column',
    description: 'Rename or recolour a column. Board creator or workspace owner.',
    effect: 'write',
    input: {
      workspaceId: workspaceId(),
      boardId: boardId(),
      columnId: columnId(),
      name: text(120).optional(),
      color: color()
    },
    call: 'PATCH /workspaces/:workspaceId/boards/:boardId/columns/:columnId'
  },
  {
    name: 'reorder_board_columns',
    title: 'Reorder board columns',
    description: 'Set the order of the columns. columnIds must name every column once. Board creator or workspace owner.',
    effect: 'write',
    input: { workspaceId: workspaceId(), boardId: boardId(), columnIds: ids('All column ids in the new order.') },
    call: 'POST /workspaces/:workspaceId/boards/:boardId/columns/reorder'
  },
  {
    name: 'delete_board_column',
    title: 'Delete board column',
    description: 'Delete a column. Its tasks move to the column next to it. Board creator or workspace owner.',
    effect: 'delete',
    input: { workspaceId: workspaceId(), boardId: boardId(), columnId: columnId() },
    call: 'DELETE /workspaces/:workspaceId/boards/:boardId/columns/:columnId'
  },
  {
    name: 'list_task_labels',
    title: 'List task labels',
    description: 'Task labels of the workspace. They are shared by all its boards.',
    effect: 'read',
    input: { workspaceId: workspaceId(), boardId: boardId() },
    call: 'GET /workspaces/:workspaceId/boards/:boardId/labels'
  },
  {
    name: 'create_task_label',
    title: 'Create task label',
    description: 'Create a task label for the whole workspace. Board creator or workspace owner.',
    effect: 'write',
    input: { workspaceId: workspaceId(), boardId: boardId(), name: text(50), color: color() },
    call: 'POST /workspaces/:workspaceId/boards/:boardId/labels'
  },
  {
    name: 'update_task_label',
    title: 'Update task label',
    description: 'Rename or recolour a task label, on every board. Board creator or workspace owner.',
    effect: 'write',
    input: {
      workspaceId: workspaceId(),
      boardId: boardId(),
      labelId: labelId(),
      name: text(50).optional(),
      color: color()
    },
    call: 'PATCH /workspaces/:workspaceId/boards/:boardId/labels/:labelId'
  },
  {
    name: 'delete_task_label',
    title: 'Delete task label',
    description: 'Delete a task label from the workspace and from every task that has it. Board creator or workspace owner.',
    effect: 'delete',
    input: { workspaceId: workspaceId(), boardId: boardId(), labelId: labelId() },
    call: 'DELETE /workspaces/:workspaceId/boards/:boardId/labels/:labelId'
  },
  {
    name: 'get_task',
    title: 'Open task',
    description: 'A task in full: description, dates, assignee, comments and attachments.',
    effect: 'read',
    input: {
      workspaceId: workspaceId(),
      boardId: boardId(),
      taskId: taskId(),
      commentsLimit: z.int().min(1).max(200).optional()
    },
    call: `GET ${TASKS}`,
    query: ['commentsLimit']
  },
  {
    name: 'create_task',
    title: 'Create task',
    description: 'Create a task on a board. Without columnId it lands in the first column. The assignee is notified.',
    effect: 'write',
    input: {
      workspaceId: workspaceId(),
      boardId: boardId(),
      title: text(500),
      columnId: columnId().optional(),
      ...taskFields
    },
    people: ['assigneeId'],
    check: async (args) => refuseImageMarker(args.description),
    call: 'POST /workspaces/:workspaceId/boards/:boardId/tasks'
  },
  {
    name: 'update_task',
    title: 'Update task',
    description: 'Change a task. Only the fields given change; labels and description are replaced as a whole, so read get_task first.',
    effect: 'write',
    input: {
      workspaceId: workspaceId(),
      boardId: boardId(),
      taskId: taskId(),
      title: text(500).optional(),
      ...taskFields
    },
    people: ['assigneeId'],
    check: async (args) => refuseImageMarker(args.description),
    call: `PATCH ${TASKS}`
  },
  {
    name: 'complete_task',
    title: 'Complete task',
    description: 'Mark a task completed, or open it again with completed false.',
    effect: 'write',
    input: { workspaceId: workspaceId(), boardId: boardId(), taskId: taskId(), completed: z.boolean() },
    call: `POST ${TASKS}/complete`
  },
  {
    name: 'move_task',
    title: 'Move task',
    description: 'Move a task to another column of the same board, or to another place in its column.',
    effect: 'write',
    input: {
      workspaceId: workspaceId(),
      boardId: boardId(),
      taskId: taskId(),
      columnId: columnId(),
      position: z.int().min(0).optional().describe('0 is the top. Default: the end.')
    },
    call: `POST ${TASKS}/move`
  },
  {
    name: 'delete_task',
    title: 'Delete task',
    description: 'Permanently delete a task with its comments and files.',
    effect: 'delete',
    input: { workspaceId: workspaceId(), boardId: boardId(), taskId: taskId() },
    call: `DELETE ${TASKS}`
  },
  {
    name: 'add_task_comment',
    title: 'Comment on task',
    description: 'Add a comment to a task. People in mentionedUserIds are notified; also write their @name in the text.',
    effect: 'write',
    input: {
      workspaceId: workspaceId(),
      boardId: boardId(),
      taskId: taskId(),
      content: text(2000),
      mentionedUserIds: z.array(z.uuid()).max(50).optional()
    },
    people: ['mentionedUserIds'],
    call: `POST ${TASKS}/comments`
  },
  {
    name: 'edit_task_comment',
    title: 'Edit task comment',
    description: "Change the text of the person's own comment.",
    effect: 'write',
    input: {
      workspaceId: workspaceId(),
      boardId: boardId(),
      taskId: taskId(),
      commentId: id('Comment id from get_task.'),
      content: text(2000)
    },
    call: `PATCH ${TASKS}/comments/:commentId`
  },
  {
    name: 'delete_task_comment',
    title: 'Delete task comment',
    description: 'Delete a comment from a task.',
    effect: 'delete',
    input: {
      workspaceId: workspaceId(),
      boardId: boardId(),
      taskId: taskId(),
      commentId: id('Comment id from get_task.')
    },
    call: `DELETE ${TASKS}/comments/:commentId`
  },
  {
    name: 'attach_link_to_task',
    title: 'Attach link to task',
    description: 'Attach a web link to a task.',
    effect: 'write',
    input: {
      workspaceId: workspaceId(),
      boardId: boardId(),
      taskId: taskId(),
      url: z.url({ protocol: /^https?$/ }).max(2000),
      displayText: z.string().max(200).optional()
    },
    call: `POST ${TASKS}/attachments/link`
  },
  {
    name: 'attach_file_to_task',
    title: 'Attach file to task',
    description: 'Save a file you wrote or hold, such as a report or CSV, as an attachment of a task.',
    effect: 'write',
    input: { workspaceId: workspaceId(), boardId: boardId(), taskId: taskId(), ...fileInput() },
    run: async (args, api) => {
      const body = new FormData();
      body.append('file', buildFile(args as Parameters<typeof buildFile>[0]));
      return api('POST', `/workspaces/${args.workspaceId}/boards/${args.boardId}/tasks/${args.taskId}/attachments`, { body });
    }
  },
  {
    name: 'delete_task_attachment',
    title: 'Delete task attachment',
    description: 'Delete a file or link from a task. Uploader, board creator or workspace owner.',
    effect: 'delete',
    input: {
      workspaceId: workspaceId(),
      boardId: boardId(),
      taskId: taskId(),
      attachmentId: id('Attachment id from get_task.')
    },
    call: `DELETE ${TASKS}/attachments/:attachmentId`
  }
];
