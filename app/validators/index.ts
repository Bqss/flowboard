import { t } from 'elysia';

/**
 * Request schemas, one place for all input validation. Route tables attach
 * these; Elysia validates before a handler runs, so handlers can trust `body`.
 */

export const RegisterSchema = t.Object({
  email: t.String({ format: 'email' }),
  name: t.String({ minLength: 1 }),
  phone: t.String({ minLength: 1 }),
  password: t.String({ minLength: 8 })
});
export const CreateWorkspaceSchema = t.Object({
  name: t.String({ minLength: 1, maxLength: 120 })
});

export const LoginSchema = t.Object({
  email: t.String({ format: 'email' }),
  password: t.String({ minLength: 1 })
});

export const MobileLoginSchema = t.Intersect([
  LoginSchema,
  t.Object({
    deviceName: t.Optional(t.String({ maxLength: 120 })),
    platform: t.Optional(t.String({ maxLength: 40 }))
  })
]);

export const MobileRegisterSchema = t.Intersect([
  RegisterSchema,
  t.Object({
    deviceName: t.Optional(t.String({ maxLength: 120 })),
    platform: t.Optional(t.String({ maxLength: 40 }))
  })
]);

export const MobileRefreshSchema = t.Object({
  refreshToken: t.String({ minLength: 20, maxLength: 300 }),
  deviceName: t.Optional(t.String({ maxLength: 120 })),
  platform: t.Optional(t.String({ maxLength: 40 }))
});

export const MobileGoogleSchema = t.Object({
  accessToken: t.String({ minLength: 1, maxLength: 4096 }),
  deviceName: t.Optional(t.String({ maxLength: 120 })),
  platform: t.Optional(t.String({ maxLength: 40 }))
});

export const ChangePasswordSchema = t.Object({
  currentPassword: t.String({ minLength: 1 }),
  newPassword: t.String({ minLength: 8 })
});

export const SwitchAccountSchema = t.Object({
  userId: t.String({ format: 'uuid' })
});

export const AvatarSchema = t.Object({
  avatar: t.File()
});

export const UserIdParam = t.Object({
  id: t.String({ format: 'uuid' })
});

export const UpdateUserSchema = t.Object({
  name: t.String({ minLength: 1 }),
  phone: t.Optional(t.String())
});

export const WorkspaceIdParam = t.Object({
  workspaceId: t.String({ format: 'uuid' })
});

export const WorkspaceMemberParam = t.Object({
  workspaceId: t.String({ format: 'uuid' }),
  userId: t.String({ format: 'uuid' })
});

export const WorkspaceMemberGroupParam = t.Object({
  workspaceId: t.String({ format: 'uuid' }),
  groupId: t.String({ format: 'uuid' })
});

export const CreateWorkspaceMemberGroupSchema = t.Object({
  name: t.String({ minLength: 1, maxLength: 120 }),
  memberIds: t.Array(t.String({ format: 'uuid' }), { minItems: 1, maxItems: 100 })
});

export const UpdateWorkspaceMemberGroupSchema = t.Object({
  name: t.Optional(t.String({ minLength: 1, maxLength: 120 })),
  memberIds: t.Optional(t.Array(t.String({ format: 'uuid' }), { minItems: 1, maxItems: 100 }))
});

export const ChatConversationParam = t.Object({
  workspaceId: t.String({ format: 'uuid' }),
  conversationId: t.String({ format: 'uuid' })
});

export const ChatMessageParam = t.Object({
  workspaceId: t.String({ format: 'uuid' }),
  conversationId: t.String({ format: 'uuid' }),
  messageId: t.String({ format: 'uuid' })
});

export const ChatReactionParam = t.Object({
  workspaceId: t.String({ format: 'uuid' }),
  conversationId: t.String({ format: 'uuid' }),
  messageId: t.String({ format: 'uuid' }),
  reaction: t.String({ minLength: 1, maxLength: 32 })
});

export const ChatParticipantParam = t.Object({
  workspaceId: t.String({ format: 'uuid' }),
  conversationId: t.String({ format: 'uuid' }),
  userId: t.String({ format: 'uuid' })
});

export const CreateDirectSchema = t.Object({
  memberId: t.String({ format: 'uuid' })
});

export const CreateGroupSchema = t.Object({
  name: t.String({ minLength: 1, maxLength: 120 }),
  memberIds: t.Array(t.String({ format: 'uuid' }), { minItems: 1, maxItems: 100 })
});

export const SendChatMessageSchema = t.Object({
  body: t.String({ maxLength: 4000 }),
  clientMessageId: t.String({ minLength: 1, maxLength: 64 }),
  replyToMessageId: t.Optional(t.String({ format: 'uuid' })),
  attachmentIds: t.Optional(t.Array(t.String({ format: 'uuid' })))
});

export const ChatAttachmentSchema = t.Object({
  file: t.File()
});

export const EditChatMessageSchema = t.Object({
  body: t.String({ minLength: 1, maxLength: 4000 })
});

export const AddParticipantSchema = t.Object({
  userId: t.String({ format: 'uuid' })
});

export const RenameRoomSchema = t.Object({
  name: t.String({ minLength: 1, maxLength: 120 })
});

export const SendBuzzSchema = t.Object({
  conversationId: t.Optional(t.String()),
  targetUserId: t.Optional(t.String()),
  taskId: t.Optional(t.String()),
  note: t.Optional(t.String({ maxLength: 500 }))
});

export const UpdateWorkspaceSchema = t.Object({
  name: t.String({ minLength: 1, maxLength: 120 })
});

export const CreateInviteSchema = t.Object({
  email: t.String({ format: 'email' }),
  role: t.Optional(t.Union([t.Literal('member')]))
});

export const UpdateMemberRoleSchema = t.Object({
  role: t.Union([t.Literal('admin'), t.Literal('member')])
});

export const AcceptInviteSchema = t.Object({
  token: t.String({ minLength: 1 })
});

export const InviteTokenParam = t.Object({
  token: t.String({ minLength: 1 })
});

export const InviteIdParam = t.Object({
  workspaceId: t.String({ format: 'uuid' }),
  inviteId: t.String({ format: 'uuid' })
});

export const WorkflowIdParam = t.Object({
  workspaceId: t.String({ format: 'uuid' }),
  workflowId: t.String({ format: 'uuid' })
});

export const WorkflowStageParam = t.Object({
  workspaceId: t.String({ format: 'uuid' }),
  workflowId: t.String({ format: 'uuid' }),
  stageId: t.String({ format: 'uuid' })
});

export const WorkflowStageTemplateParam = t.Object({
  workspaceId: t.String({ format: 'uuid' }),
  workflowId: t.String({ format: 'uuid' }),
  stageId: t.String({ format: 'uuid' }),
  templateId: t.String({ format: 'uuid' })
});

export const WorkflowStageGroupParam = t.Object({
  workspaceId: t.String({ format: 'uuid' }),
  workflowId: t.String({ format: 'uuid' }),
  stageId: t.String({ format: 'uuid' }),
  groupId: t.String({ format: 'uuid' })
});

export const WorkflowCardParam = t.Object({
  workspaceId: t.String({ format: 'uuid' }),
  workflowId: t.String({ format: 'uuid' }),
  cardId: t.String({ format: 'uuid' })
});

export const WorkflowCardItemParam = t.Object({
  workspaceId: t.String({ format: 'uuid' }),
  workflowId: t.String({ format: 'uuid' }),
  cardId: t.String({ format: 'uuid' }),
  itemId: t.String({ format: 'uuid' })
});

export const CreateWorkflowSchema = t.Object({
  name: t.String({ minLength: 1, maxLength: 120 }),
  description: t.Optional(t.Union([t.String({ maxLength: 2000 }), t.Null()])),
  label: t.Optional(t.Union([t.String({ maxLength: 50 }), t.Null()])),
  labels: t.Optional(t.Array(t.String({ minLength: 1, maxLength: 50 }))),
  workspaceMemberGroupId: t.Optional(t.Union([t.String({ format: 'uuid' }), t.Null()])),
  workspaceMemberGroupIds: t.Optional(t.Array(t.String({ format: 'uuid' }))),
  allowedUserIds: t.Optional(t.Array(t.String({ format: 'uuid' }))),
  ownerId: t.Optional(t.String({ format: 'uuid' })),
  defaultAssigneeId: t.Optional(t.Union([t.String({ format: 'uuid' }), t.Null()])),
  defaultAssigneeIds: t.Optional(t.Array(t.String({ format: 'uuid' }))),
  urgency: t.Optional(t.Union([t.Literal('high'), t.Literal('medium'), t.Literal('low')])),
  deadlineValue: t.Optional(t.Union([t.Integer({ minimum: 1, maximum: 365 }), t.Null()])),
  deadlineUnit: t.Optional(t.Union([t.Literal('hours'), t.Literal('days')])),
  reminderBeforeValue: t.Optional(t.Union([t.Integer({ minimum: 1, maximum: 720 }), t.Null()])),
  reminderBeforeUnit: t.Optional(t.Union([t.Literal('hours'), t.Literal('days')])),
  repeatRule: t.Optional(t.Union([t.Literal('none'), t.Literal('daily'), t.Literal('weekly'), t.Literal('monthly')])),
  closureBy: t.Optional(t.Union([t.Literal('initiator'), t.Literal('assignee')]))
});

export const UpdateWorkflowSchema = t.Object({
  name: t.Optional(t.String({ minLength: 1, maxLength: 120 })),
  description: t.Optional(t.Union([t.String({ maxLength: 2000 }), t.Null()])),
  label: t.Optional(t.Union([t.String({ maxLength: 50 }), t.Null()])),
  labels: t.Optional(t.Array(t.String({ minLength: 1, maxLength: 50 }))),
  workspaceMemberGroupId: t.Optional(t.Union([t.String({ format: 'uuid' }), t.Null()])),
  workspaceMemberGroupIds: t.Optional(t.Array(t.String({ format: 'uuid' }))),
  allowedUserIds: t.Optional(t.Array(t.String({ format: 'uuid' }))),
  ownerId: t.Optional(t.String({ format: 'uuid' })),
  defaultAssigneeId: t.Optional(t.Union([t.String({ format: 'uuid' }), t.Null()])),
  defaultAssigneeIds: t.Optional(t.Array(t.String({ format: 'uuid' }))),
  urgency: t.Optional(t.Union([t.Literal('high'), t.Literal('medium'), t.Literal('low')])),
  deadlineValue: t.Optional(t.Union([t.Integer({ minimum: 1, maximum: 365 }), t.Null()])),
  deadlineUnit: t.Optional(t.Union([t.Literal('hours'), t.Literal('days')])),
  reminderBeforeValue: t.Optional(t.Union([t.Integer({ minimum: 1, maximum: 720 }), t.Null()])),
  reminderBeforeUnit: t.Optional(t.Union([t.Literal('hours'), t.Literal('days')])),
  repeatRule: t.Optional(t.Union([t.Literal('none'), t.Literal('daily'), t.Literal('weekly'), t.Literal('monthly')])),
  closureBy: t.Optional(t.Union([t.Literal('initiator'), t.Literal('assignee')]))
});

export const CreateStageSchema = t.Object({
  name: t.String({ minLength: 1, maxLength: 120 }),
  color: t.Optional(t.String({ minLength: 1, maxLength: 50 }))
});

export const UpdateStageSchema = t.Object({
  name: t.Optional(t.String({ minLength: 1, maxLength: 120 })),
  color: t.Optional(t.String({ minLength: 1, maxLength: 50 })),
  onReplyNotify: t.Optional(t.Boolean()),
  overdueReminderHours: t.Optional(t.Union([t.Integer({ minimum: 1, maximum: 720 }), t.Null()])),
  nextWorkflowId: t.Optional(t.Union([t.String({ format: 'uuid' }), t.Null()]))
});

export const BulkReassignSchema = t.Object({
  cardIds: t.Array(t.String({ format: 'uuid' }), { minItems: 1, maxItems: 100 }),
  assigneeId: t.Union([t.String({ format: 'uuid' }), t.Null()])
});

export const UpdateChecklistActionSchema = t.Object({
  kind: t.Union([t.Literal('none'), t.Literal('send'), t.Literal('followup')]),
  messageTemplate: t.Optional(t.Union([t.String({ maxLength: 2000 }), t.Null()])),
  delayMinutes: t.Optional(t.Integer({ minimum: 0, maximum: 10080 })),
  followupIfNoReply: t.Optional(t.Boolean())
});

export const WhatsappWebhookSchema = t.Object({
  wa: t.String({ minLength: 8, maxLength: 20 }),
  message: t.Optional(t.String({ maxLength: 2000 }))
});

export const NotificationIdParam = t.Object({
  workspaceId: t.String({ format: 'uuid' }),
  notificationId: t.String({ format: 'uuid' })
});

const ChecklistActionDraftSchema = t.Object({
  kind: t.Union([t.Literal('none'), t.Literal('send'), t.Literal('followup')]),
  messageTemplate: t.Optional(t.Union([t.String({ maxLength: 2000 }), t.Null()])),
  delayMinutes: t.Optional(t.Integer({ minimum: 0, maximum: 10080 })),
  followupIfNoReply: t.Optional(t.Boolean())
});

export const WorkflowDraftSchema = t.Object({
  name: t.String({ minLength: 1, maxLength: 120 }),
  workspaceMemberGroupId: t.Optional(t.Union([t.String({ format: 'uuid' }), t.Null()])),
  workspaceMemberGroupIds: t.Optional(t.Array(t.String({ format: 'uuid' }))),
  allowedUserIds: t.Optional(t.Array(t.String({ format: 'uuid' }))),
  label: t.Optional(t.Union([t.String({ maxLength: 50 }), t.Null()])),
  labels: t.Optional(t.Array(t.String({ minLength: 1, maxLength: 50 }))),
  stages: t.Array(
    t.Object({
      name: t.String({ minLength: 1, maxLength: 120 }),
      color: t.Optional(t.String({ maxLength: 50 })),
      onReplyNotify: t.Optional(t.Boolean()),
      overdueReminderHours: t.Optional(t.Union([t.Integer({ minimum: 1, maximum: 720 }), t.Null()])),
      autoMoveOnComplete: t.Optional(t.Boolean()),
      checklists: t.Array(
        t.Object({
          label: t.String({ minLength: 1, maxLength: 2000 }),
          groupPath: t.Optional(t.Array(t.String({ minLength: 1, maxLength: 120 }), { maxItems: 3 })),
          required: t.Optional(t.Boolean()),
          deadlineHours: t.Optional(t.Union([t.Integer({ minimum: 1, maximum: 720 }), t.Null()])),
          action: t.Optional(ChecklistActionDraftSchema)
        })
      )
    }),
    { minItems: 1 }
  ),
  urgency: t.Optional(t.Union([t.Literal('high'), t.Literal('medium'), t.Literal('low')])),
  deadlineValue: t.Optional(t.Union([t.Integer({ minimum: 1, maximum: 365 }), t.Null()])),
  deadlineUnit: t.Optional(t.Union([t.Literal('hours'), t.Literal('days')])),
  reminderBeforeValue: t.Optional(t.Union([t.Integer({ minimum: 1, maximum: 720 }), t.Null()])),
  reminderBeforeUnit: t.Optional(t.Union([t.Literal('hours'), t.Literal('days')])),
  repeatRule: t.Optional(t.Union([t.Literal('none'), t.Literal('daily'), t.Literal('weekly'), t.Literal('monthly')])),
  closureBy: t.Optional(t.Union([t.Literal('initiator'), t.Literal('assignee')]))
});

const WorkflowDraftImageSchema = t.Object({
  mimeType: t.Union([
    t.Literal('image/png'),
    t.Literal('image/jpeg'),
    t.Literal('image/webp'),
    t.Literal('image/gif')
  ]),
  dataUrl: t.String({
    minLength: 30,
    maxLength: 6_000_000,
    pattern: '^data:image/(png|jpeg|webp|gif);base64,'
  })
});

export const GenerateWorkflowDraftSchema = t.Object({
  prompt: t.String(),
  images: t.Optional(t.Array(WorkflowDraftImageSchema, { maxItems: 3 }))
});

export const McpCallSchema = t.Object({
  // workspaceId is resolved from the DB-managed API key; this field is
  // only used to address a specific workflow/card within that workspace.
  workspaceId: t.Optional(t.String({ format: 'uuid' })),
  tool: t.Union([
    t.Literal('create_card'),
    t.Literal('notify_assignee'),
    t.Literal('move_stage'),
    t.Literal('stop_followups'),
    t.Literal('toggle_checklist_item'),
    t.Literal('list_workflows'),
    t.Literal('get_workflow_stages'),
    t.Literal('get_card'),
    t.Literal('find_card_by_wa'),
    t.Literal('list_cards')
  ]),
  arguments: t.Record(t.String(), t.Unknown())
});

export const IntegrationCreateCardSchema = t.Object({
  workspaceId: t.Optional(t.String({ format: 'uuid' })),
  workflowId: t.String({ format: 'uuid' }),
  name: t.String({ minLength: 1, maxLength: 200 }),
  wa: t.String({ minLength: 8, maxLength: 20 }),
  product: t.Optional(t.String({ maxLength: 200 })),
  tag: t.Optional(t.String({ maxLength: 80 })),
  source: t.Optional(t.Union([t.Literal('mcp'), t.Literal('manual')]))
});

export const ReorderStagesSchema = t.Object({
  stageIds: t.Array(t.String({ format: 'uuid' }))
});

export const CreateChecklistTemplateSchema = t.Object({
  label: t.String({ minLength: 1, maxLength: 200 }),
  required: t.Optional(t.Boolean()),
  deadlineHours: t.Optional(t.Union([t.Integer({ minimum: 1, maximum: 720 }), t.Null()])),
  groupId: t.Optional(t.Union([t.String({ format: 'uuid' }), t.Null()]))
});

export const CreateChecklistGroupSchema = t.Object({
  name: t.String({ minLength: 1, maxLength: 200 }),
  parentId: t.Optional(t.Union([t.String({ format: 'uuid' }), t.Null()])),
  requiresCompletion: t.Optional(t.Boolean())
});

export const UpdateChecklistGroupSchema = t.Object({
  name: t.Optional(t.String({ minLength: 1, maxLength: 200 })),
  requiresCompletion: t.Optional(t.Boolean())
});

export const DeleteChecklistGroupQuery = t.Object({
  mode: t.Optional(t.Union([t.Literal('with_items'), t.Literal('move_up')]))
});

export const SaveChecklistLayoutSchema = t.Object({
  items: t.Array(
    t.Object({
      id: t.String({ format: 'uuid' }),
      groupId: t.Union([t.String({ format: 'uuid' }), t.Null()]),
      position: t.Number({ minimum: 0 })
    })
  )
});

export const MoveChecklistTemplateItemSchema = t.Object({
  groupId: t.Union([t.String({ format: 'uuid' }), t.Null()])
});

export const UpdateChecklistTemplateSchema = t.Object({
  label: t.Optional(t.String({ minLength: 1, maxLength: 200 })),
  required: t.Optional(t.Boolean()),
  deadlineHours: t.Optional(t.Union([t.Integer({ minimum: 1, maximum: 720 }), t.Null()]))
});

export const CreateCardSchema = t.Object({
  name: t.String({ minLength: 1, maxLength: 200 }),
  wa: t.String({ minLength: 8, maxLength: 20 }),
  product: t.Optional(t.String({ maxLength: 200 })),
  tag: t.Optional(t.String({ maxLength: 80 })),
  assigneeId: t.Optional(t.Union([t.String({ format: 'uuid' }), t.Null()])),
  source: t.Optional(
    t.Union([t.Literal('manual'), t.Literal('csv'), t.Literal('mcp'), t.Literal('estafet')])
  )
});

export const UpdateCardAssigneeSchema = t.Object({
  assigneeId: t.Union([t.String({ format: 'uuid' }), t.Null()])
});

export const ImportCardsSchema = t.Object({
  csv: t.String({ minLength: 1 }),
  mode: t.Optional(t.Union([t.Literal('skip'), t.Literal('update')])),
  columnMapping: t.Optional(t.Object({
    name: t.Number(),
    wa: t.Number(),
    product: t.Optional(t.Number()),
    tag: t.Optional(t.Number())
  }))
});

export const MoveCardSchema = t.Object({
  stageId: t.String({ format: 'uuid' })
});

export const ToggleChecklistItemSchema = t.Object({
  done: t.Boolean()
});

export const AddCardChecklistSchema = t.Object({
  label: t.String({ minLength: 1, maxLength: 500 }),
  required: t.Optional(t.Boolean()),
  groupId: t.Optional(t.Union([t.String({ format: 'uuid' }), t.Null()]))
});
const WajomToolLiteral = t.Union([
  t.Literal('get_onboarding_status'),
  t.Literal('register_customer'),
  t.Literal('complete_onboarding_step'),
  t.Literal('move_customer_stage'),
  t.Literal('handover_to_staff')
]);

export const WajomToolCallSchema = t.Object({
  tool: WajomToolLiteral,
  arguments: t.Record(t.String(), t.Unknown()),
  idempotencyKey: t.Optional(t.String({ minLength: 1, maxLength: 200 })),
  requestId: t.Optional(t.String({ minLength: 1, maxLength: 200 }))
});

export const WajomInboundReplySchema = t.Object({
  wa: t.String({ minLength: 8, maxLength: 24 }),
  message: t.Optional(t.String({ maxLength: 2000 })),
  requestId: t.String({ minLength: 1, maxLength: 200 })
});

export const WajomDeliveryStatusSchema = t.Object({
  status: t.Union([
    t.Literal('queued'),
    t.Literal('sent'),
    t.Literal('delivered'),
    t.Literal('read'),
    t.Literal('failed'),
    t.Literal('cancelled')
  ]),
  providerMessageId: t.Optional(t.String({ maxLength: 200 })),
  errorMessage: t.Optional(t.String({ maxLength: 2000 })),
  requestId: t.Optional(t.String({ minLength: 1, maxLength: 200 }))
});

export const WajomConnectionParam = t.Object({
  workspaceId: t.String({ format: 'uuid' }),
  connectionId: t.String({ format: 'uuid' })
});

const WajomEnabledTools = t.Optional(
  t.Array(WajomToolLiteral, { minItems: 1, maxItems: 5 })
);

export const CreateWajomConnectionSchema = t.Object({
  name: t.String({ minLength: 1, maxLength: 120 }),
  countryCode: t.Optional(t.String({ minLength: 1, maxLength: 3 })),
  sendApiKey: t.String({ minLength: 1, maxLength: 2000 }),
  enabledTools: WajomEnabledTools
});

export const UpdateWajomConnectionSchema = t.Object({
  name: t.Optional(t.String({ minLength: 1, maxLength: 120 })),
  instanceId: t.Optional(t.String({ minLength: 1, maxLength: 160 })),
  countryCode: t.Optional(t.String({ minLength: 1, maxLength: 3 })),
  sendApiKey: t.Optional(t.Union([t.String({ maxLength: 2000 }), t.Null()])),
  clearSendApiKey: t.Optional(t.Boolean()),
  enabledTools: WajomEnabledTools,
  enabled: t.Optional(t.Boolean())
});

export const WajomJobsQuery = t.Object({
  connectionId: t.Optional(t.String({ format: 'uuid' }))
});
export const WajomJobParam = t.Object({
  jobId: t.String({ format: 'uuid' })
});
export const WajomTestSendSchema = t.Object({
  to: t.String({ minLength: 8, maxLength: 24 }),
  message: t.String({ minLength: 1, maxLength: 2000 })
});

/* --------------------------------------------------------------- admin / billing */

export const CreatePlanSchema = t.Object({
  slug: t.String({ minLength: 2, maxLength: 60 }),
  name: t.String({ minLength: 1, maxLength: 120 }),
  description: t.Optional(t.Union([t.String({ maxLength: 500 }), t.Null()])),
  priceCents: t.Integer({ minimum: 0 }),
  currency: t.Optional(t.String({ minLength: 3, maxLength: 3 })),
  interval: t.Union([t.Literal('monthly'), t.Literal('yearly')]),
  seatsLimit: t.Integer({ minimum: 0 }),
  workflowsLimit: t.Integer({ minimum: 0 }),
  waMessagesPerMonth: t.Integer({ minimum: 0 }),
  trialDays: t.Optional(t.Integer({ minimum: 0, maximum: 365 })),
  sortOrder: t.Optional(t.Integer({ minimum: 0 }))
});

export const UpdatePlanSchema = t.Object({
  name: t.Optional(t.String({ minLength: 1, maxLength: 120 })),
  description: t.Optional(t.Union([t.String({ maxLength: 500 }), t.Null()])),
  priceCents: t.Optional(t.Integer({ minimum: 0 })),
  currency: t.Optional(t.String({ minLength: 3, maxLength: 3 })),
  interval: t.Optional(t.Union([t.Literal('monthly'), t.Literal('yearly')])),
  seatsLimit: t.Optional(t.Integer({ minimum: 0 })),
  workflowsLimit: t.Optional(t.Integer({ minimum: 0 })),
  waMessagesPerMonth: t.Optional(t.Integer({ minimum: 0 })),
  trialDays: t.Optional(t.Integer({ minimum: 0, maximum: 365 })),
  active: t.Optional(t.Boolean()),
  sortOrder: t.Optional(t.Integer({ minimum: 0 }))
});

export const CreateVoucherSchema = t.Object({
  code: t.String({ minLength: 4, maxLength: 40 }),
  type: t.Union([t.Literal('percent'), t.Literal('fixed'), t.Literal('trial_days')]),
  value: t.Integer({ minimum: 0 }),
  durationCycles: t.Optional(t.Union([t.Integer({ minimum: 1, maximum: 120 }), t.Null()])),
  planId: t.Optional(t.Union([t.String({ format: 'uuid' }), t.Null()])),
  maxRedemptions: t.Optional(t.Union([t.Integer({ minimum: 1 }), t.Null()])),
  maxRedemptionsPerWorkspace: t.Optional(t.Integer({ minimum: 1, maximum: 100 })),
  expiresAt: t.Optional(t.Union([t.String({ format: 'date-time' }), t.Null()])),
  note: t.Optional(t.Union([t.String({ maxLength: 500 }), t.Null()]))
});

export const UpdateVoucherSchema = t.Object({
  value: t.Optional(t.Integer({ minimum: 0 })),
  durationCycles: t.Optional(t.Union([t.Integer({ minimum: 1, maximum: 120 }), t.Null()])),
  planId: t.Optional(t.Union([t.String({ format: 'uuid' }), t.Null()])),
  maxRedemptions: t.Optional(t.Union([t.Integer({ minimum: 1 }), t.Null()])),
  maxRedemptionsPerWorkspace: t.Optional(t.Integer({ minimum: 1, maximum: 100 })),
  expiresAt: t.Optional(t.Union([t.String({ format: 'date-time' }), t.Null()])),
  active: t.Optional(t.Boolean()),
  note: t.Optional(t.Union([t.String({ maxLength: 500 }), t.Null()]))
});

export const AdminChangePlanSchema = t.Object({
  planId: t.String({ format: 'uuid' })
});

export const AdminExtendTrialSchema = t.Object({
  days: t.Integer({ minimum: 1, maximum: 365 })
});

export const AdminSetStatusSchema = t.Object({
  status: t.Union([
    t.Literal('trial'),
    t.Literal('active'),
    t.Literal('past_due'),
    t.Literal('canceled')
  ])
});

export const PlanIdParam = t.Object({
  planId: t.String({ format: 'uuid' })
});

export const VoucherIdParam = t.Object({
  voucherId: t.String({ format: 'uuid' })
});

export const AdminWorkspaceIdParam = t.Object({
  workspaceId: t.String({ format: 'uuid' })
});

export const AdminUserIdParam = t.Object({
  userId: t.String({ format: 'uuid' })
});

export const AdminImpersonateSchema = t.Object({
  userId: t.String({ format: 'uuid' })
});

/* --------------------------------------------------------------- MCP API keys */

export const CreateApiKeySchema = t.Object({
  label: t.String({ minLength: 1, maxLength: 80 }),
  scopeMode: t.Optional(t.Union([t.Literal('all'), t.Literal('selected')])),
  enabledTools: t.Optional(t.Array(t.String())),
  workflowIds: t.Optional(t.Array(t.String({ format: 'uuid' })))
});

export const ApiKeyParam = t.Object({
  workspaceId: t.String({ format: 'uuid' }),
  keyId: t.String({ format: 'uuid' })
});

export const UpdateApiKeySchema = t.Object({
  label: t.Optional(t.String({ minLength: 1, maxLength: 80 })),
  scopeMode: t.Optional(t.Union([t.Literal('all'), t.Literal('selected')])),
  enabledTools: t.Optional(t.Array(t.String())),
  workflowIds: t.Optional(t.Array(t.String({ format: 'uuid' })))
});

export const RevokeApiKeySchema = t.Object({
  keyId: t.String({ format: 'uuid' })
});

export const ApiKeyConfigSchema = t.Object({
  keyId: t.String({ format: 'uuid' }),
  apiKey: t.Optional(t.String({ minLength: 1 }))
});

export const UpdateNotificationSettingsSchema = t.Object({
  waFailed: t.Optional(t.Boolean()),
  customerReplied: t.Optional(t.Boolean()),
  cardOverdue: t.Optional(t.Boolean()),
  handover: t.Optional(t.Boolean()),
  emailWaFailed: t.Optional(t.Boolean()),
  emailCustomerReplied: t.Optional(t.Boolean()),
  emailCardOverdue: t.Optional(t.Boolean()),
  emailHandover: t.Optional(t.Boolean()),
  emailDigest: t.Optional(t.Boolean()),
  soundEnabled: t.Optional(t.Boolean())
});

export const PushSubscriptionSchema = t.Object({
  endpoint: t.String({ minLength: 1, maxLength: 2048 }),
  keys: t.Object({
    p256dh: t.String({ minLength: 1, maxLength: 200 }),
    auth: t.String({ minLength: 1, maxLength: 200 })
  })
});

export const PushSubscriptionEndpointSchema = t.Object({
  endpoint: t.String({ minLength: 1, maxLength: 2048 })
});


/* --------------------------------------------------------------- onboarding */

export const UpdateOnboardingSchema = t.Object({
  completedChallenges: t.Optional(t.Array(t.String())),
  seenTours: t.Optional(t.Array(t.String())),
  completeChallenge: t.Optional(t.String()),
  markTourSeen: t.Optional(t.String())
});

/* --------------------------------------------------------------- Google Sheets */

const ColumnMappingSchema = t.Object({
  name: t.Integer({ minimum: 0 }),
  wa: t.Integer({ minimum: 0 }),
  product: t.Optional(t.Union([t.Integer({ minimum: 0 }), t.Null()])),
  tag: t.Optional(t.Union([t.Integer({ minimum: 0 }), t.Null()]))
});

export const CreateSheetsConnectionSchema = t.Object({
  name: t.String({ minLength: 1, maxLength: 120 })
});

export const ConfigureSheetsConnectionSchema = t.Object({
  workflowId: t.String({ format: 'uuid' }),
  spreadsheetId: t.String({ minLength: 1 }),
  spreadsheetName: t.String({ minLength: 1, maxLength: 200 }),
  sheetName: t.String({ minLength: 1, maxLength: 100 }),
  columnMapping: ColumnMappingSchema,
  headerRowCount: t.Optional(t.Integer({ minimum: 1, maximum: 10 }))
});

export const UpdateSheetsConnectionSchema = t.Object({
  name: t.Optional(t.String({ minLength: 1, maxLength: 120 })),
  workflowId: t.Optional(t.Union([t.String({ format: 'uuid' }), t.Null()])),
  spreadsheetId: t.Optional(t.Union([t.String({ minLength: 1 }), t.Null()])),
  spreadsheetName: t.Optional(t.Union([t.String({ minLength: 1, maxLength: 200 }), t.Null()])),
  sheetName: t.Optional(t.String({ minLength: 1, maxLength: 100 })),
  columnMapping: t.Optional(t.Union([ColumnMappingSchema, t.Null()])),
  headerRowCount: t.Optional(t.Integer({ minimum: 1, maximum: 10 })),
  enabled: t.Optional(t.Boolean())
});

export const SheetsConnectionParam = t.Object({
  workspaceId: t.String({ format: 'uuid' }),
  connectionId: t.String({ format: 'uuid' })
});

export const SheetsSheetsQuery = t.Object({
  spreadsheetId: t.String({ minLength: 1 }),
  connectionId: t.Optional(t.String({ format: 'uuid' }))
});

export const SheetsHeadersQuery = t.Object({
  spreadsheetId: t.String({ minLength: 1 }),
  sheetName: t.String({ minLength: 1 }),
  connectionId: t.Optional(t.String({ format: 'uuid' }))
});

/* --------------------------------------------------------------- task boards */

export const TaskBoardIdParam = t.Object({
  workspaceId: t.String({ format: 'uuid' }),
  boardId: t.String({ format: 'uuid' })
});

export const TaskBoardColumnParam = t.Object({
  workspaceId: t.String({ format: 'uuid' }),
  boardId: t.String({ format: 'uuid' }),
  columnId: t.String({ format: 'uuid' })
});

export const TaskBoardTaskParam = t.Object({
  workspaceId: t.String({ format: 'uuid' }),
  boardId: t.String({ format: 'uuid' }),
  taskId: t.String({ format: 'uuid' })
});

export const TaskBoardLabelParam = t.Object({
  workspaceId: t.String({ format: 'uuid' }),
  boardId: t.String({ format: 'uuid' }),
  labelId: t.String({ format: 'uuid' })
});

export const TaskBoardCommentParam = t.Object({
  workspaceId: t.String({ format: 'uuid' }),
  boardId: t.String({ format: 'uuid' }),
  taskId: t.String({ format: 'uuid' }),
  commentId: t.String({ format: 'uuid' })
});

export const CreateTaskBoardSchema = t.Object({
  name: t.String({ minLength: 1, maxLength: 120 }),
  description: t.Optional(t.Union([t.String({ maxLength: 2000 }), t.Null()])),
  label: t.Optional(t.Union([t.String({ maxLength: 50 }), t.Null()])),
  labels: t.Optional(t.Array(t.String({ minLength: 1, maxLength: 50 }))),
  workspaceMemberGroupId: t.Optional(t.Union([t.String({ format: 'uuid' }), t.Null()])),
  workspaceMemberGroupIds: t.Optional(t.Array(t.String({ format: 'uuid' }))),
  allowedUserIds: t.Optional(t.Array(t.String({ format: 'uuid' }))),
});

export const UpdateTaskBoardSchema = t.Object({
  name: t.Optional(t.String({ minLength: 1, maxLength: 120 })),
  description: t.Optional(t.Union([t.String({ maxLength: 2000 }), t.Null()])),
  label: t.Optional(t.Union([t.String({ maxLength: 50 }), t.Null()])),
  labels: t.Optional(t.Array(t.String({ minLength: 1, maxLength: 50 }))),
  workspaceMemberGroupId: t.Optional(t.Union([t.String({ format: 'uuid' }), t.Null()])),
  workspaceMemberGroupIds: t.Optional(t.Array(t.String({ format: 'uuid' }))),
  allowedUserIds: t.Optional(t.Array(t.String({ format: 'uuid' }))),
});

export const CreateTaskColumnSchema = t.Object({
  name: t.String({ minLength: 1, maxLength: 120 }),
  color: t.Optional(t.String({ minLength: 1, maxLength: 50 }))
});

export const UpdateTaskColumnSchema = t.Object({
  name: t.Optional(t.String({ minLength: 1, maxLength: 120 })),
  color: t.Optional(t.String({ minLength: 1, maxLength: 50 }))
});

export const CreateTaskLabelSchema = t.Object({
  name: t.String({ minLength: 1, maxLength: 50 }),
  color: t.Optional(t.String({ minLength: 1, maxLength: 32 }))
});

export const UpdateTaskLabelSchema = t.Object({
  name: t.Optional(t.String({ minLength: 1, maxLength: 50 })),
  color: t.Optional(t.String({ minLength: 1, maxLength: 32 }))
});

export const ReorderTaskColumnsSchema = t.Object({
  columnIds: t.Array(t.String({ format: 'uuid' }))
});
const TaskRecurrenceSchema = t.Union([t.Literal('never'), t.Literal('daily'), t.Literal('weekly')]);
const TaskRecurrenceDaysSchema = t.Array(t.Integer({ minimum: 0, maximum: 6 }), { maxItems: 7 });
export const CreateTaskSchema = t.Object({
  columnId: t.Optional(t.String({ format: 'uuid' })),
  title: t.String({ minLength: 1, maxLength: 500 }),
  description: t.Optional(t.Union([t.String({ maxLength: 10000 }), t.Null()])),
  priority: t.Optional(t.Union([t.Literal('low'), t.Literal('medium'), t.Literal('high')])),
  labels: t.Optional(t.Array(t.String({ minLength: 1, maxLength: 50 }), { maxItems: 20 })),
  assigneeId: t.Optional(t.Union([t.String({ format: 'uuid' }), t.Null()])),
  startAt: t.Optional(t.Union([t.String({ minLength: 1 }), t.Null()])),
  dueAt: t.Optional(t.Union([t.String({ minLength: 1 }), t.Null()])),
  recurrence: t.Optional(TaskRecurrenceSchema),
  recurrenceDays: t.Optional(TaskRecurrenceDaysSchema)
});

export const UpdateTaskSchema = t.Object({
  title: t.Optional(t.String({ minLength: 1, maxLength: 500 })),
  description: t.Optional(t.Union([t.String({ maxLength: 10000 }), t.Null()])),
  priority: t.Optional(t.Union([t.Literal('low'), t.Literal('medium'), t.Literal('high')])),
  labels: t.Optional(t.Array(t.String({ minLength: 1, maxLength: 50 }), { maxItems: 20 })),
  assigneeId: t.Optional(t.Union([t.String({ format: 'uuid' }), t.Null()])),
  startAt: t.Optional(t.Union([t.String({ minLength: 1 }), t.Null()])),
  dueAt: t.Optional(t.Union([t.String({ minLength: 1 }), t.Null()])),
  recurrence: t.Optional(TaskRecurrenceSchema),
  recurrenceDays: t.Optional(TaskRecurrenceDaysSchema)
});

export const CompleteTaskSchema = t.Object({
  completed: t.Boolean()
});
export const MoveTaskSchema = t.Object({
  columnId: t.String({ format: 'uuid' }),
  position: t.Optional(t.Integer({ minimum: 0 }))
});

export const CreateTaskCommentSchema = t.Object({
  content: t.String({ minLength: 1, maxLength: 2000 }),
  mentionedUserIds: t.Optional(t.Array(t.String({ format: 'uuid' }), { maxItems: 50 }))
});
export const UpdateTaskCommentSchema = t.Object({
  content: t.String({ minLength: 1, maxLength: 2000 })
});


export const TaskAttachmentSchema = t.Object({
  file: t.File()
});

export const TaskAttachmentLinkSchema = t.Object({
  url: t.String({ minLength: 1, maxLength: 2000 }),
  displayText: t.Optional(t.String({ maxLength: 200 }))
});

export const TaskBoardAttachmentParam = t.Object({
  workspaceId: t.String({ format: 'uuid' }),
  boardId: t.String({ format: 'uuid' }),
  taskId: t.String({ format: 'uuid' }),
  attachmentId: t.String({ format: 'uuid' })
});

/* --------------------------------------------------------------- MCP sign-in */

const OAuthValue = t.Optional(t.String({ maxLength: 2000 }));

export const McpAuthorizeParams = t.Object({
  client_id: OAuthValue,
  redirect_uri: OAuthValue,
  response_type: OAuthValue,
  code_challenge: OAuthValue,
  code_challenge_method: OAuthValue,
  scope: OAuthValue,
  state: OAuthValue,
  resource: OAuthValue
});

export const McpDecisionSchema = t.Object({
  params: McpAuthorizeParams,
  allow: t.Boolean()
});

export const McpConnectionParam = t.Object({
  connectionId: t.String({ format: 'uuid' })
});
