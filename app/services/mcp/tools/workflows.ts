import { z } from 'zod';
import {
  cardId,
  color,
  id,
  ids,
  stageId,
  text,
  workflowId,
  workspaceId,
  type ApiCall,
  type ToolArgs,
  type ToolDefinition
} from './define';

const FLOW = '/workspaces/:workspaceId/workflows/:workflowId';
const STAGE = `${FLOW}/stages/:stageId`;
const CARD = `${FLOW}/cards/:cardId`;
const MANAGER = 'Workflow owner or workspace owner.';
const SENDS =
  "Can send WhatsApp messages to the customer: entering a stage queues that stage's send and follow-up messages. Confirm with the person first.";

const templateId = () => id('Checklist item id from get_workflow (stage templates).');
const groupId = () => id('Checklist group id from get_workflow.');

const workflowFields = {
  description: z.string().max(2000).nullable().optional(),
  labels: z.array(text(50)).optional(),
  workspaceMemberGroupIds: z
    .array(z.uuid())
    .optional()
    .describe('Only these member groups see the workflow. Empty list: everyone in the workspace.'),
  allowedUserIds: z.array(z.uuid()).optional().describe('People who see it besides the groups.'),
  ownerId: z.uuid().optional().describe('User id of the workflow owner.'),
  defaultAssigneeIds: z.array(z.uuid()).optional().describe('Who new cards are assigned to.'),
  urgency: z.enum(['low', 'medium', 'high']).optional(),
  deadlineValue: z.int().min(1).max(365).nullable().optional().describe('Time a card has to finish, with deadlineUnit.'),
  deadlineUnit: z.enum(['hours', 'days']).optional(),
  reminderBeforeValue: z.int().min(1).max(720).nullable().optional(),
  reminderBeforeUnit: z.enum(['hours', 'days']).optional(),
  repeatRule: z
    .enum(['none', 'daily', 'weekly', 'monthly'])
    .optional()
    .describe('Anything but none makes ActJom repeat the cards by itself, which can send WhatsApp messages again.'),
  closureBy: z.enum(['initiator', 'assignee']).optional()
};
const workflowPeople = ['allowedUserIds', 'ownerId', 'defaultAssigneeIds'];

const actionFields = () => ({
  kind: z
    .enum(['none', 'send', 'followup'])
    .describe('none: no message. send: a message when a card enters the stage. followup: a later reminder.'),
  messageTemplate: z
    .string()
    .max(2000)
    .nullable()
    .optional()
    .describe('Message text. Placeholders: {{nama}}, {{wa}}, {{product}}, {{tag}}. Needed for send and followup.'),
  delayMinutes: z.int().min(0).max(10080).optional().describe('Minutes after the card enters the stage.'),
  followupIfNoReply: z.boolean().optional().describe('Send the follow-up only when the customer has not replied.')
});

/** The next workflow of a stage must be one this person can open. */
const checkNextWorkflow = async (args: ToolArgs, api: ApiCall) => {
  if (args.nextWorkflowId) await api('GET', `/workspaces/${args.workspaceId}/workflows/${args.nextWorkflowId}`);
};

export const workflowTools: ToolDefinition[] = [
  {
    name: 'list_workflows',
    title: 'List workflows',
    description: 'Customer workflows the person can see. A workflow moves customer cards through stages.',
    effect: 'read',
    input: { workspaceId: workspaceId() },
    call: 'GET /workspaces/:workspaceId/workflows'
  },
  {
    name: 'get_workflow',
    title: 'Open workflow setup',
    description: 'A workflow with its settings, stages, checklist groups and items, and the WhatsApp message of each item.',
    effect: 'read',
    input: { workspaceId: workspaceId(), workflowId: workflowId() },
    run: async (args, api) => {
      const path = `/workspaces/${args.workspaceId}/workflows/${args.workflowId}`;
      const [{ workflow }, { stages }] = await Promise.all([api('GET', path), api('GET', `${path}/setup`)]);
      return { workflow, stages };
    }
  },
  {
    name: 'create_workflow',
    title: 'Create workflow',
    description: 'Create a workflow with default stages. To set stages and checklists in one go use create_workflow_with_stages.',
    effect: 'write',
    input: { workspaceId: workspaceId(), name: text(120), ...workflowFields },
    people: workflowPeople,
    call: 'POST /workspaces/:workspaceId/workflows'
  },
  {
    name: 'create_workflow_with_stages',
    title: 'Create workflow with stages',
    description:
      'Create a whole workflow at once: stages in order, each with checklist items and optional WhatsApp messages. Workspace owner only. Show the person the draft first; messages go out later, when cards enter the stages. A card moves on by itself once all required items of its stage are done.',
    effect: 'write',
    input: {
      workspaceId: workspaceId(),
      name: text(120),
      workspaceMemberGroupId: z.uuid().nullable().optional().describe('Only this member group sees it.'),
      labels: z.array(text(50)).optional(),
      stages: z
        .array(
          z.object({
            name: text(120),
            color: color(),
            overdueReminderHours: z.int().min(1).max(720).nullable().optional(),
            onReplyNotify: z.boolean().optional(),
            checklists: z.array(
              z.object({
                label: text(2000),
                groupPath: z.array(text(120)).max(3).optional().describe('Nested group names.'),
                required: z.boolean().optional(),
                deadlineHours: z.int().min(1).max(720).nullable().optional(),
                action: z.object(actionFields()).optional()
              })
            )
          })
        )
        .min(1)
        .max(30),
      urgency: workflowFields.urgency,
      deadlineValue: workflowFields.deadlineValue,
      deadlineUnit: workflowFields.deadlineUnit,
      closureBy: workflowFields.closureBy
    },
    call: 'POST /workspaces/:workspaceId/workflows/ai/save'
  },
  {
    name: 'update_workflow',
    title: 'Update workflow',
    description: `Change a workflow's settings, owner or who can see it. ${MANAGER}`,
    effect: 'write',
    input: {
      workspaceId: workspaceId(),
      workflowId: workflowId(),
      name: text(120).optional(),
      ...workflowFields
    },
    people: workflowPeople,
    call: `PATCH ${FLOW}`
  },
  {
    name: 'delete_workflow',
    title: 'Delete workflow',
    description: `Permanently delete a workflow with all its stages and customer cards. ${MANAGER}`,
    effect: 'delete',
    input: { workspaceId: workspaceId(), workflowId: workflowId() },
    call: `DELETE ${FLOW}`
  },
  {
    name: 'get_workflow_board',
    title: 'Open workflow board',
    description:
      'Customer cards of a workflow per stage. Each stage shows up to limit cards and its totalCount; for more, pass stageId with offset. search looks in customer name, WhatsApp number, product, tag and assignee.',
    effect: 'read',
    input: {
      workspaceId: workspaceId(),
      workflowId: workflowId(),
      search: text(200).optional(),
      stageId: stageId().optional(),
      assigneeId: z.union([z.uuid(), z.literal('unassigned')]).optional(),
      tag: text(80).optional(),
      limit: z.int().min(1).max(50).optional().describe('Cards per stage. Default 12.'),
      offset: z.int().min(0).optional().describe('Only with stageId.')
    },
    call: `GET ${FLOW}/board`,
    query: ['search', 'stageId', 'assigneeId', 'tag', 'limit', 'offset'],
    shape: ({ board }) => ({ stages: board.columns, tags: board.tags })
  },
  {
    name: 'get_workflow_stats',
    title: 'Workflow statistics',
    description: 'Numbers of one workflow over the last days: cards in, finished, overdue and time per stage.',
    effect: 'read',
    input: {
      workspaceId: workspaceId(),
      workflowId: workflowId(),
      range: z.int().min(1).max(365).optional().describe('Days back. Default 30.')
    },
    call: `GET ${FLOW}/stats`,
    query: ['range']
  },
  {
    name: 'get_workspace_stats',
    title: 'Workspace statistics',
    description: "The dashboard numbers over the person's workflows, or over one of them.",
    effect: 'read',
    input: { workspaceId: workspaceId(), workflowId: workflowId().optional() },
    call: 'GET /workspaces/:workspaceId/workflows/stats',
    query: ['workflowId']
  },
  {
    name: 'list_cards_waiting_action',
    title: 'Cards waiting for action',
    description: 'Customer cards in the workspace that need someone to act now.',
    effect: 'read',
    input: { workspaceId: workspaceId() },
    call: 'GET /workspaces/:workspaceId/workflows/waiting-action'
  },
  {
    name: 'create_stage',
    title: 'Add stage',
    description: `Add a stage at the end of a workflow. ${MANAGER}`,
    effect: 'write',
    input: { workspaceId: workspaceId(), workflowId: workflowId(), name: text(120), color: color() },
    call: `POST ${FLOW}/stages`
  },
  {
    name: 'update_stage',
    title: 'Update stage',
    description: `Change a stage's name, colour, reminders, or the workflow its cards can be relayed to. ${MANAGER}`,
    effect: 'write',
    input: {
      workspaceId: workspaceId(),
      workflowId: workflowId(),
      stageId: stageId(),
      name: text(120).optional(),
      color: color(),
      onReplyNotify: z.boolean().optional().describe('Notify the assignee when the customer replies.'),
      overdueReminderHours: z.int().min(1).max(720).nullable().optional().describe('Remind the assignee after this many hours in the stage.'),
      nextWorkflowId: z.uuid().nullable().optional().describe('Workflow relay_card sends cards to.')
    },
    check: checkNextWorkflow,
    call: `PATCH ${STAGE}`
  },
  {
    name: 'reorder_stages',
    title: 'Reorder stages',
    description: `Set the order of the stages. stageIds must name every stage once. ${MANAGER}`,
    effect: 'write',
    input: { workspaceId: workspaceId(), workflowId: workflowId(), stageIds: ids('All stage ids in the new order.') },
    call: `POST ${FLOW}/stages/reorder`
  },
  {
    name: 'delete_stage',
    title: 'Delete stage',
    description: `Delete a stage with its checklist. Refused while it still has cards, or when it is the only stage. ${MANAGER}`,
    effect: 'delete',
    input: { workspaceId: workspaceId(), workflowId: workflowId(), stageId: stageId() },
    call: `DELETE ${STAGE}`
  },
  {
    name: 'create_checklist_item',
    title: 'Add checklist item',
    description: `Add an item to a stage's checklist; every card in the stage gets it. ${MANAGER}`,
    effect: 'write',
    input: {
      workspaceId: workspaceId(),
      workflowId: workflowId(),
      stageId: stageId(),
      label: text(200),
      required: z.boolean().optional(),
      deadlineHours: z.int().min(1).max(720).nullable().optional(),
      groupId: z.uuid().nullable().optional().describe('Checklist group id from get_workflow.')
    },
    call: `POST ${STAGE}/templates`
  },
  {
    name: 'update_checklist_item',
    title: 'Update checklist item',
    description: `Change an item of a stage's checklist. ${MANAGER}`,
    effect: 'write',
    input: {
      workspaceId: workspaceId(),
      workflowId: workflowId(),
      stageId: stageId(),
      templateId: templateId(),
      label: text(200).optional(),
      required: z.boolean().optional(),
      deadlineHours: z.int().min(1).max(720).nullable().optional()
    },
    call: `PATCH ${STAGE}/templates/:templateId`
  },
  {
    name: 'set_checklist_whatsapp_message',
    title: 'Set WhatsApp message of an item',
    description: `Set or remove the WhatsApp message of a checklist item. Nothing is sent now, but every card that enters the stage later sends it to the customer, so confirm the text with the person. ${MANAGER}`,
    effect: 'whatsapp',
    input: {
      workspaceId: workspaceId(),
      workflowId: workflowId(),
      stageId: stageId(),
      templateId: templateId(),
      ...actionFields()
    },
    call: `PATCH ${STAGE}/templates/:templateId/action`
  },
  {
    name: 'arrange_checklist',
    title: 'Arrange checklist',
    description: `Set the order and group of all items in a stage's checklist. items must name every item once. ${MANAGER}`,
    effect: 'write',
    input: {
      workspaceId: workspaceId(),
      workflowId: workflowId(),
      stageId: stageId(),
      items: z
        .array(
          z.object({
            id: z.uuid().describe('Checklist item id.'),
            groupId: z.uuid().nullable().describe('Checklist group id, or null for no group.'),
            position: z.int().min(0)
          })
        )
        .min(1)
        .max(300)
    },
    call: `PUT ${STAGE}/checklist-layout`
  },
  {
    name: 'delete_checklist_item',
    title: 'Delete checklist item',
    description: `Delete an item from a stage's checklist and from the cards in it. ${MANAGER}`,
    effect: 'delete',
    input: { workspaceId: workspaceId(), workflowId: workflowId(), stageId: stageId(), templateId: templateId() },
    call: `DELETE ${STAGE}/templates/:templateId`
  },
  {
    name: 'create_checklist_group',
    title: 'Add checklist group',
    description: `Add a group to a stage's checklist, up to 3 levels deep. ${MANAGER}`,
    effect: 'write',
    input: {
      workspaceId: workspaceId(),
      workflowId: workflowId(),
      stageId: stageId(),
      name: text(200),
      parentId: z.uuid().nullable().optional().describe('Parent group id.'),
      requiresCompletion: z.boolean().optional().describe('The card cannot advance before this group is done.')
    },
    call: `POST ${STAGE}/checklist-groups`
  },
  {
    name: 'update_checklist_group',
    title: 'Update checklist group',
    description: `Rename a checklist group or change whether it must be completed. ${MANAGER}`,
    effect: 'write',
    input: {
      workspaceId: workspaceId(),
      workflowId: workflowId(),
      stageId: stageId(),
      groupId: groupId(),
      name: text(200).optional(),
      requiresCompletion: z.boolean().optional()
    },
    call: `PATCH ${STAGE}/checklist-groups/:groupId`
  },
  {
    name: 'delete_checklist_group',
    title: 'Delete checklist group',
    description: `Delete a checklist group. move_up keeps its items one level higher; with_items deletes them too. ${MANAGER}`,
    effect: 'delete',
    input: {
      workspaceId: workspaceId(),
      workflowId: workflowId(),
      stageId: stageId(),
      groupId: groupId(),
      mode: z.enum(['move_up', 'with_items']).optional().describe('Default move_up.')
    },
    call: `DELETE ${STAGE}/checklist-groups/:groupId`,
    query: ['mode']
  },
  {
    name: 'get_card',
    title: 'Open customer card',
    description: 'A customer card in full: customer, stage, checklist of the current stage, assignee and next stage.',
    effect: 'read',
    input: { workspaceId: workspaceId(), workflowId: workflowId(), cardId: cardId() },
    call: `GET ${CARD}`
  },
  {
    name: 'create_card',
    title: 'Add customer card',
    description: `Add a customer to a workflow, in its first stage. ${SENDS}`,
    effect: 'whatsapp',
    input: {
      workspaceId: workspaceId(),
      workflowId: workflowId(),
      name: text(200, 'Customer name.'),
      wa: z.string().min(8).max(20).describe('WhatsApp number with country code, e.g. 6281234567890.'),
      product: z.string().max(200).optional(),
      tag: z.string().max(80).optional(),
      assigneeId: z.uuid().nullable().optional().describe('User id from list_members. Left out: the default assignee.')
    },
    people: ['assigneeId'],
    call: `POST ${FLOW}/cards`
  },
  {
    name: 'import_cards',
    title: 'Import customer cards',
    description: `Add many customers from CSV text with the columns name, wa, product, tag. mode skip leaves customers who already have a card; update refreshes their product and tag. ${SENDS}`,
    effect: 'whatsapp',
    input: {
      workspaceId: workspaceId(),
      workflowId: workflowId(),
      csv: z.string().min(1).max(500_000),
      mode: z.enum(['skip', 'update']).optional()
    },
    call: `POST ${FLOW}/cards/import`
  },
  {
    name: 'move_card',
    title: 'Move customer card',
    description: `Move a card to another stage of its workflow. Refused while required checklist items of its stage are open. ${SENDS}`,
    effect: 'whatsapp',
    input: { workspaceId: workspaceId(), workflowId: workflowId(), cardId: cardId(), stageId: stageId() },
    call: `POST ${CARD}/move`
  },
  {
    name: 'relay_card',
    title: 'Relay card to next workflow',
    description: `Start a card for the same customer in the next workflow set on its stage. ${SENDS}`,
    effect: 'whatsapp',
    input: { workspaceId: workspaceId(), workflowId: workflowId(), cardId: cardId() },
    call: `POST ${CARD}/relay`
  },
  {
    name: 'assign_cards',
    title: 'Assign customer cards',
    description: 'Give one or more cards of a workflow to a person, or to nobody with null.',
    effect: 'write',
    input: {
      workspaceId: workspaceId(),
      workflowId: workflowId(),
      cardIds: ids('Card ids from get_workflow_board.', 50),
      assigneeId: z.uuid().nullable().describe('User id from list_members, or null.')
    },
    people: ['assigneeId'],
    run: async ({ workspaceId: workspace, workflowId: workflow, cardIds, assigneeId }, api) => {
      const base = `/workspaces/${workspace}/workflows/${workflow}/cards`;
      // All must exist before any changes, so a wrong id does not leave half of them moved.
      for (const card of cardIds) await api('GET', `${base}/${card}`);
      for (const card of cardIds) await api('PATCH', `${base}/${card}/assignee`, { body: { assigneeId } });
      return { updated: cardIds.length };
    }
  },
  {
    name: 'check_card_item',
    title: 'Tick checklist item',
    description:
      'Mark an item on a card done or not done. Finishing the last required item can move the card to the next stage, and that can send WhatsApp messages to the customer. Confirm with the person first.',
    effect: 'whatsapp',
    input: {
      workspaceId: workspaceId(),
      workflowId: workflowId(),
      cardId: cardId(),
      itemId: id('Checklist item id from get_card.'),
      done: z.boolean()
    },
    call: `PATCH ${CARD}/checklist/:itemId`
  },
  {
    name: 'add_card_item',
    title: 'Add item from a card',
    description: "Add a checklist item from a card. It becomes part of the stage, so every card in that stage gets it.",
    effect: 'write',
    input: {
      workspaceId: workspaceId(),
      workflowId: workflowId(),
      cardId: cardId(),
      label: text(500),
      required: z.boolean().optional(),
      groupId: z.uuid().nullable().optional().describe('Group id from get_card.')
    },
    call: `POST ${CARD}/checklist`
  },
  {
    name: 'delete_card_item',
    title: 'Delete item from a card',
    description: 'Delete a checklist item from a card. An item that came from the stage is also deleted from the stage and its other cards.',
    effect: 'delete',
    input: {
      workspaceId: workspaceId(),
      workflowId: workflowId(),
      cardId: cardId(),
      itemId: id('Checklist item id from get_card.')
    },
    call: `DELETE ${CARD}/checklist/:itemId`
  },
  {
    name: 'delete_card',
    title: 'Delete customer card',
    description: 'Permanently delete a customer card with its checklist progress.',
    effect: 'delete',
    input: { workspaceId: workspaceId(), workflowId: workflowId(), cardId: cardId() },
    call: `DELETE ${CARD}`
  }
];
