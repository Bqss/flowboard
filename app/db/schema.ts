import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
  type AnyPgColumn
} from 'drizzle-orm/pg-core';

export const workspaceRoleEnum = pgEnum('workspace_role', ['owner', 'admin', 'member']);
export const checklistActionKindEnum = pgEnum('checklist_action_kind', ['none', 'send', 'followup']);
export const whatsappJobStatusEnum = pgEnum('whatsapp_job_status', [
  'pending',
  'queued',
  'sent',
  'delivered',
  'read',
  'failed',
  'cancelled'
]);
export const notificationTypeEnum = pgEnum('notification_type', [
  'wa_failed',
  'customer_replied',
  'card_overdue',
  'card_due_soon',
  'handover',
  'workflow_action',
  'chat_message',
  'chat_reaction',
  'task_assigned',
  'task_comment',
  'task_mention',
  'task_due_soon',
  'task_overdue'
]);
export const urgencyEnum = pgEnum('urgency', ['high', 'medium', 'low']);
export const deadlineUnitEnum = pgEnum('deadline_unit', ['hours', 'days']);
export const repeatRuleEnum = pgEnum('repeat_rule', ['none', 'daily', 'weekly', 'monthly']);
export const closureByEnum = pgEnum('closure_by', ['initiator', 'assignee']);
export const cardSourceEnum = pgEnum('card_source', ['manual', 'csv', 'mcp', 'estafet', 'sheets']);
export const subscriptionStatusEnum = pgEnum('subscription_status', [
  'trial',
  'active',
  'past_due',
  'canceled'
]);
export const planIntervalEnum = pgEnum('plan_interval', ['monthly', 'yearly']);
export const voucherTypeEnum = pgEnum('voucher_type', ['percent', 'fixed', 'trial_days']);
export const chatConversationKindEnum = pgEnum('chat_conversation_kind', ['direct', 'group', 'taskboard', 'workflow']);
export const chatConversationContextEnum = pgEnum('chat_conversation_context', ['group', 'taskboard', 'workflow']);
export const chatParticipantRoleEnum = pgEnum('chat_participant_role', ['admin', 'member']);
export const taskPriorityEnum = pgEnum('task_priority', ['low', 'medium', 'high']);
export const taskRecurrenceEnum = pgEnum('task_recurrence', ['never', 'daily', 'weekly']);


export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash'),
  provider: text('provider'),
  providerId: text('provider_id'),
  phone: text('phone'),
  avatarUrl: text('avatar_url'),
  activeWorkspaceId: uuid('active_workspace_id'),
  platformAdmin: boolean('platform_admin').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
}, (table) => [
  uniqueIndex('users_provider_provider_id_idx').on(table.provider, table.providerId).where(sql`provider IS NOT NULL`)
]);
// Partial unique index: only one OAuth account per (provider, provider_id) pair.
// Users who registered with email/password have NULL provider — excluded from the index.

export const sessions = pgTable('sessions', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});
export const mobileSessions = pgTable(
  'mobile_sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    accessTokenHash: text('access_token_hash').notNull(),
    refreshTokenHash: text('refresh_token_hash').notNull(),
    accessExpiresAt: timestamp('access_expires_at', { withTimezone: true }).notNull(),
    refreshExpiresAt: timestamp('refresh_expires_at', { withTimezone: true }).notNull(),
    deviceName: text('device_name'),
    platform: text('platform'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    lastUsedAt: timestamp('last_used_at', { withTimezone: true }),
    revokedAt: timestamp('revoked_at', { withTimezone: true })
  },
  (table) => [
    uniqueIndex('mobile_sessions_access_token_hash_idx').on(table.accessTokenHash),
    uniqueIndex('mobile_sessions_refresh_token_hash_idx').on(table.refreshTokenHash),
    index('mobile_sessions_user_idx').on(table.userId)
  ]
);


export const workspaces = pgTable('workspaces', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});

export const workspaceMembers = pgTable(
  'workspace_members',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    workspaceId: uuid('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: workspaceRoleEnum('role').notNull().default('member'),
    joinedAt: timestamp('joined_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [uniqueIndex('workspace_members_workspace_user_idx').on(table.workspaceId, table.userId)]
);

export const workspaceMemberGroups = pgTable(
  'workspace_member_groups',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    workspaceId: uuid('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    createdById: uuid('created_by_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [uniqueIndex('workspace_member_groups_workspace_name_idx').on(table.workspaceId, table.name)]
);

export const workspaceMemberGroupMembers = pgTable(
  'workspace_member_group_members',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    groupId: uuid('group_id')
      .notNull()
      .references(() => workspaceMemberGroups.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex('workspace_member_group_members_group_user_idx').on(table.groupId, table.userId),
    index('workspace_member_group_members_user_idx').on(table.userId)
  ]
);


export const directConversations = pgTable(
  'direct_conversations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    workspaceId: uuid('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    memberOneId: uuid('member_one_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    memberTwoId: uuid('member_two_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex('direct_conversations_workspace_members_idx').on(
      table.workspaceId,
      table.memberOneId,
      table.memberTwoId
    ),
    index('direct_conversations_workspace_member_one_idx').on(table.workspaceId, table.memberOneId),
    index('direct_conversations_workspace_member_two_idx').on(table.workspaceId, table.memberTwoId),
    check('direct_conversations_member_order_check', sql`${table.memberOneId} < ${table.memberTwoId}`)
  ]
);

export const directMessages = pgTable(
  'direct_messages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    conversationId: uuid('conversation_id')
      .notNull()
      .references(() => directConversations.id, { onDelete: 'cascade' }),
    senderId: uuid('sender_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    body: text('body').notNull(),
    readAt: timestamp('read_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    index('direct_messages_conversation_created_idx').on(table.conversationId, table.createdAt),
    index('direct_messages_conversation_sender_read_idx').on(
      table.conversationId,
      table.senderId,
      table.readAt
    )
  ]
);

export const chatConversations = pgTable(
  'chat_conversations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    workspaceId: uuid('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    kind: chatConversationKindEnum('kind').notNull(),
    contextType: chatConversationContextEnum('context_type'),
    contextId: uuid('context_id'),
    groupId: uuid('group_id').references(() => workspaceMemberGroups.id, { onDelete: 'set null' }),
    name: text('name'),
    directKey: text('direct_key'),
    isGlobal: boolean('is_global').notNull().default(false),
    createdById: uuid('created_by_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    archivedAt: timestamp('archived_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex('chat_conversations_workspace_direct_key_idx').on(
      table.workspaceId,
      table.directKey
    ),
    uniqueIndex('chat_conversations_global_direct_key_idx')
      .on(table.directKey)
      .where(sql`${table.isGlobal} = true`),
    uniqueIndex('chat_conversations_context_idx').on(table.workspaceId, table.contextType, table.contextId),
    index('chat_conversations_group_idx').on(table.groupId),
    index('chat_conversations_workspace_updated_idx').on(table.workspaceId, table.updatedAt),
    index('chat_conversations_workspace_archived_idx').on(table.workspaceId, table.archivedAt),
    check(
      'chat_conversations_kind_check',
      sql`(kind = 'direct' AND direct_key IS NOT NULL AND name IS NULL) OR (kind IN ('group', 'taskboard', 'workflow') AND name IS NOT NULL AND direct_key IS NULL)`
    )
  ]
);

export const chatParticipants = pgTable(
  'chat_participants',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    conversationId: uuid('conversation_id')
      .notNull()
      .references(() => chatConversations.id, { onDelete: 'cascade' }),
    workspaceId: uuid('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: chatParticipantRoleEnum('role').notNull().default('member'),
    joinedAt: timestamp('joined_at', { withTimezone: true }).notNull().defaultNow(),
    lastReadAt: timestamp('last_read_at', { withTimezone: true }),
    lastDeliveredAt: timestamp('last_delivered_at', { withTimezone: true }),
    leftAt: timestamp('left_at', { withTimezone: true })
  },
  (table) => [
    uniqueIndex('chat_participants_conversation_user_idx').on(
      table.conversationId,
      table.userId
    ),
    index('chat_participants_workspace_user_left_idx').on(
      table.workspaceId,
      table.userId,
      table.leftAt
    ),
    index('chat_participants_conversation_idx').on(table.conversationId)
  ]
);

export const chatMessages = pgTable(
  'chat_messages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    conversationId: uuid('conversation_id')
      .notNull()
      .references(() => chatConversations.id, { onDelete: 'cascade' }),
    senderId: uuid('sender_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    clientMessageId: text('client_message_id').notNull(),
    body: text('body').notNull(),
    replyToMessageId: uuid('reply_to_message_id'),
    editedAt: timestamp('edited_at', { withTimezone: true }),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    pinnedAt: timestamp('pinned_at', { withTimezone: true }),
    pinnedById: uuid('pinned_by_id').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex('chat_messages_idempotency_idx').on(
      table.conversationId,
      table.senderId,
      table.clientMessageId
    ),
    index('chat_messages_conversation_created_idx').on(
      table.conversationId,
      table.createdAt,
      table.id
    )
  ]
);

export const chatReactions = pgTable(
  'chat_reactions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    messageId: uuid('message_id')
      .notNull()
      .references(() => chatMessages.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    reaction: text('reaction').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex('chat_reactions_message_user_idx').on(table.messageId, table.userId),
    index('chat_reactions_message_idx').on(table.messageId)
  ]
);

export const chatAttachments = pgTable(
  'chat_attachments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    messageId: uuid('message_id').references(() => chatMessages.id, { onDelete: 'cascade' }),
    conversationId: uuid('conversation_id')
      .notNull()
      .references(() => chatConversations.id, { onDelete: 'cascade' }),
    workspaceId: uuid('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    uploaderId: uuid('uploader_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    fileName: text('file_name').notNull(),
    filePath: text('file_path').notNull(),
    fileType: text('file_type').notNull(),
    fileSize: integer('file_size').notNull(),
    width: integer('width'),
    height: integer('height'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    index('chat_attachments_message_idx').on(table.messageId),
    index('chat_attachments_conversation_idx').on(table.conversationId)
  ]
);

export const workspaceInvites = pgTable('workspace_invites', {
  id: uuid('id').primaryKey().defaultRandom(),
  workspaceId: uuid('workspace_id')
    .notNull()
    .references(() => workspaces.id, { onDelete: 'cascade' }),
  email: text('email').notNull(),
  role: workspaceRoleEnum('role').notNull().default('member'),
  token: text('token').notNull().unique(),
  invitedById: uuid('invited_by_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  acceptedAt: timestamp('accepted_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});

export const workflows = pgTable('workflows', {
  id: uuid('id').primaryKey().defaultRandom(),
  workspaceId: uuid('workspace_id')
    .notNull()
    .references(() => workspaces.id, { onDelete: 'cascade' }),
  workspaceMemberGroupId: uuid('workspace_member_group_id').references(() => workspaceMemberGroups.id, {
    onDelete: 'set null'
  }),
  workspaceMemberGroupIds: text('workspace_member_group_ids').array().notNull().default(sql`'{}'::text[]`),
  allowedUserIds: text('allowed_user_ids').array().notNull().default(sql`'{}'::text[]`),
  name: text('name').notNull(),
  description: text('description'),
  labels: text('labels').array().notNull().default(sql`ARRAY[]::text[]`),
  ownerId: uuid('owner_id')
    .notNull()
    .references(() => users.id, { onDelete: 'restrict' }),
  defaultAssigneeId: uuid('default_assignee_id').references(() => users.id, { onDelete: 'set null' }),
  defaultAssigneeIds: text('default_assignee_ids').array().notNull().default(sql`'{}'::text[]`),
  urgency: urgencyEnum('urgency').notNull().default('medium'),
  deadlineValue: integer('deadline_value'),
  deadlineUnit: deadlineUnitEnum('deadline_unit').notNull().default('days'),
  reminderBeforeValue: integer('reminder_before_value'),
  reminderBeforeUnit: deadlineUnitEnum('reminder_before_unit').notNull().default('hours'),
  repeatRule: repeatRuleEnum('repeat_rule').notNull().default('none'),
  closureBy: closureByEnum('closure_by').notNull().default('initiator'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});

export const wajomConnections = pgTable(
  'wajom_connections',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    workspaceId: uuid('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    instanceId: text('instance_id').notNull(),
    countryCode: text('country_code').notNull().default('60'),
    sendEndpoint: text('send_endpoint').notNull(),
    healthEndpoint: text('health_endpoint'),
    sendApiKeyEncrypted: text('send_api_key_encrypted'),
    connectorTokenHash: text('connector_token_hash').unique(),
    connectorTokenPrefix: text('connector_token_prefix'),
    enabledTools: text('enabled_tools')
      .array()
      .notNull()
      .default(
        sql`ARRAY['get_onboarding_status', 'register_customer', 'complete_onboarding_step', 'move_customer_stage', 'handover_to_staff']::text[]`
      ),
    enabled: boolean('enabled').notNull().default(true),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    lastUsedAt: timestamp('last_used_at', { withTimezone: true }),
    lastCheckedAt: timestamp('last_checked_at', { withTimezone: true }),
    lastError: text('last_error'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [index('wajom_connections_workspace_idx').on(table.workspaceId)]
);

export const integrationAuditLogs = pgTable(
  'integration_audit_logs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    workspaceId: uuid('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    connectionId: uuid('connection_id').references(() => wajomConnections.id, {
      onDelete: 'set null'
    }),
    requestId: text('request_id').notNull(),
    tool: text('tool').notNull(),
    method: text('method').notNull(),
    inputKeys: text('input_keys').array().notNull().default(sql`ARRAY[]::text[]`),
    success: boolean('success').notNull(),
    statusCode: integer('status_code').notNull(),
    latencyMs: integer('latency_ms').notNull(),
    resultSummary: jsonb('result_summary'),
    errorCode: text('error_code'),
    errorMessage: text('error_message'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    index('integration_audit_logs_workspace_created_idx').on(table.workspaceId, table.createdAt),
    index('integration_audit_logs_connection_created_idx').on(table.connectionId, table.createdAt)
  ]
);

export const integrationIdempotencyKeys = pgTable(
  'integration_idempotency_keys',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    connectionId: uuid('connection_id')
      .notNull()
      .references(() => wajomConnections.id, { onDelete: 'cascade' }),
    key: text('key').notNull(),
    tool: text('tool').notNull(),
    status: text('status').notNull().default('processing'),
    response: jsonb('response'),
    statusCode: integer('status_code'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex('integration_idempotency_connection_key_idx').on(table.connectionId, table.key)
  ]
);

export const stages = pgTable(
  'stages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    workflowId: uuid('workflow_id')
      .notNull()
      .references(() => workflows.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    color: text('color').notNull().default('indigo'),
    position: integer('position').notNull().default(0),
    onReplyNotify: boolean('on_reply_notify').notNull().default(false),
    overdueReminderHours: integer('overdue_reminder_hours'),
    autoMoveOnComplete: boolean('auto_move_on_complete').notNull().default(false),
    nextWorkflowId: uuid('next_workflow_id').references(() => workflows.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [uniqueIndex('stages_workflow_position_idx').on(table.workflowId, table.position)]
);

/**
 * Folder/group of checklist templates within a stage. Nested via parentId (max 3 levels, enforced in service).
 * requiresCompletion: when true, all required items inside this group (incl. sub-groups) must be done
 * before the card can advance to the next stage.
 */
export const checklistTemplateGroups = pgTable('checklist_template_groups', {
  id: uuid('id').primaryKey().defaultRandom(),
  stageId: uuid('stage_id')
    .notNull()
    .references(() => stages.id, { onDelete: 'cascade' }),
  parentId: uuid('parent_id').references((): AnyPgColumn => checklistTemplateGroups.id, {
    onDelete: 'cascade'
  }),
  name: text('name').notNull(),
  requiresCompletion: boolean('requires_completion').notNull().default(false),
  position: integer('position').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});

export const checklistTemplates = pgTable('checklist_templates', {
  id: uuid('id').primaryKey().defaultRandom(),
  stageId: uuid('stage_id')
    .notNull()
    .references(() => stages.id, { onDelete: 'cascade' }),
  groupId: uuid('group_id').references(() => checklistTemplateGroups.id, { onDelete: 'set null' }),
  label: text('label').notNull(),
  required: boolean('required').notNull().default(true),
  deadlineHours: integer('deadline_hours'),
  position: integer('position').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});

export const checklistActions = pgTable('checklist_actions', {
  id: uuid('id').primaryKey().defaultRandom(),
  templateId: uuid('template_id')
    .notNull()
    .references(() => checklistTemplates.id, { onDelete: 'cascade' }),
  kind: checklistActionKindEnum('kind').notNull().default('none'),
  messageTemplate: text('message_template'),
  delayMinutes: integer('delay_minutes').notNull().default(0),
  followupIfNoReply: boolean('followup_if_no_reply').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
}, (table) => [uniqueIndex('checklist_actions_template_idx').on(table.templateId)]);

export const customers = pgTable(
  'customers',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    workspaceId: uuid('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    wa: text('wa').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [uniqueIndex('customers_workspace_wa_idx').on(table.workspaceId, table.wa)]
);

export const cards = pgTable('cards', {
  id: uuid('id').primaryKey().defaultRandom(),
  workflowId: uuid('workflow_id')
    .notNull()
    .references(() => workflows.id, { onDelete: 'cascade' }),
  stageId: uuid('stage_id')
    .notNull()
    .references(() => stages.id, { onDelete: 'restrict' }),
  customerId: uuid('customer_id')
    .notNull()
    .references(() => customers.id, { onDelete: 'restrict' }),
  product: text('product'),
  tag: text('tag'),
  assigneeId: uuid('assignee_id').references(() => users.id, { onDelete: 'set null' }),
  stageEnteredAt: timestamp('stage_entered_at', { withTimezone: true }).notNull().defaultNow(),
  waFollowupsStopped: boolean('wa_followups_stopped').notNull().default(false),
  handoverReason: text('handover_reason'),
  handedOverAt: timestamp('handed_over_at', { withTimezone: true }),
  waErrorFlag: boolean('wa_error_flag').notNull().default(false),
  source: cardSourceEnum('source').notNull().default('manual'),
  dueAt: timestamp('due_at', { withTimezone: true }),
  dueSoonNotifiedAt: timestamp('due_soon_notified_at', { withTimezone: true }),
  overdueNotifiedAt: timestamp('overdue_notified_at', { withTimezone: true }),
  completedAt: timestamp('completed_at', { withTimezone: true }),
  completedById: uuid('completed_by_id').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});

/**
 * Per-card copy of a stage's checklist group tree. templateGroupId links back to the template group so
 * template-level edits can be synced to existing cards. Set null when the template group is detached.
 */
export const checklistItemGroups = pgTable('checklist_item_groups', {
  id: uuid('id').primaryKey().defaultRandom(),
  cardId: uuid('card_id')
    .notNull()
    .references(() => cards.id, { onDelete: 'cascade' }),
  stageId: uuid('stage_id')
    .notNull()
    .references(() => stages.id, { onDelete: 'cascade' }),
  parentId: uuid('parent_id').references((): AnyPgColumn => checklistItemGroups.id, {
    onDelete: 'cascade'
  }),
  templateGroupId: uuid('template_group_id').references(() => checklistTemplateGroups.id, {
    onDelete: 'set null'
  }),
  name: text('name').notNull(),
  requiresCompletion: boolean('requires_completion').notNull().default(false),
  position: integer('position').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});

export const checklistItems = pgTable('checklist_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  cardId: uuid('card_id')
    .notNull()
    .references(() => cards.id, { onDelete: 'cascade' }),
  stageId: uuid('stage_id')
    .notNull()
    .references(() => stages.id, { onDelete: 'cascade' }),
  templateId: uuid('template_id').references(() => checklistTemplates.id, { onDelete: 'set null' }),
  groupId: uuid('group_id').references(() => checklistItemGroups.id, { onDelete: 'set null' }),
  label: text('label').notNull(),
  required: boolean('required').notNull().default(true),
  done: boolean('done').notNull().default(false),
  position: integer('position').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});

export const whatsappJobs = pgTable(
  'whatsapp_jobs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    workspaceId: uuid('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    connectionId: uuid('connection_id').references(() => wajomConnections.id, {
      onDelete: 'set null'
    }),
    cardId: uuid('card_id')
      .notNull()
      .references(() => cards.id, { onDelete: 'cascade' }),
    checklistItemId: uuid('checklist_item_id').references(() => checklistItems.id, {
      onDelete: 'set null'
    }),
    templateId: uuid('template_id').references(() => checklistTemplates.id, { onDelete: 'set null' }),
    toWa: text('to_wa').notNull(),
    messageBody: text('message_body').notNull(),
    scheduledAt: timestamp('scheduled_at', { withTimezone: true }).notNull(),
    status: whatsappJobStatusEnum('status').notNull().default('pending'),
    providerMessageId: text('provider_message_id'),
    providerStatus: text('provider_status'),
    attempts: integer('attempts').notNull().default(0),
    lastAttemptAt: timestamp('last_attempt_at', { withTimezone: true }),
    sentAt: timestamp('sent_at', { withTimezone: true }),
    deliveredAt: timestamp('delivered_at', { withTimezone: true }),
    readAt: timestamp('read_at', { withTimezone: true }),
    errorMessage: text('error_message'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    index('whatsapp_jobs_due_idx').on(table.status, table.scheduledAt),
    index('whatsapp_jobs_connection_idx').on(table.connectionId, table.status),
    index('whatsapp_jobs_provider_message_idx').on(table.providerMessageId)
  ]
);

export const notifications = pgTable('notifications', {
  id: uuid('id').primaryKey().defaultRandom(),
  workspaceId: uuid('workspace_id')
    .notNull()
    .references(() => workspaces.id, { onDelete: 'cascade' }),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  cardId: uuid('card_id').references(() => cards.id, { onDelete: 'set null' }),
  conversationId: uuid('conversation_id').references(() => chatConversations.id, { onDelete: 'set null' }),
  boardId: uuid('board_id').references(() => taskBoards.id, { onDelete: 'set null' }),
  taskId: uuid('task_id').references(() => tasks.id, { onDelete: 'set null' }),
  type: notificationTypeEnum('type').notNull(),
  title: text('title').notNull(),
  body: text('body').notNull(),
  read: boolean('read').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});

export const notificationSettings = pgTable(
  'notification_settings',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    workspaceId: uuid('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    waFailed: boolean('wa_failed').notNull().default(true),
    customerReplied: boolean('customer_replied').notNull().default(true),
    cardOverdue: boolean('card_overdue').notNull().default(true),
    handover: boolean('handover').notNull().default(true),
    emailWaFailed: boolean('email_wa_failed').notNull().default(false),
    emailCustomerReplied: boolean('email_customer_replied').notNull().default(false),
    emailCardOverdue: boolean('email_card_overdue').notNull().default(true),
    emailHandover: boolean('email_handover').notNull().default(true),
    emailDigest: boolean('email_digest').notNull().default(false),
    soundEnabled: boolean('sound_enabled').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [uniqueIndex('notification_settings_workspace_user_idx').on(table.workspaceId, table.userId)]
);
export const pushSubscriptions = pgTable(
  'push_subscriptions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    endpoint: text('endpoint').notNull().unique(),
    p256dh: text('p256dh').notNull(),
    auth: text('auth').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [index('push_subscriptions_user_idx').on(table.userId)]
);


export const plans = pgTable(
  'plans',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: text('slug').notNull().unique(),
    name: text('name').notNull(),
    description: text('description'),
    priceCents: integer('price_cents').notNull().default(0),
    currency: text('currency').notNull().default('MYR'),
    interval: planIntervalEnum('interval').notNull().default('monthly'),
    seatsLimit: integer('seats_limit').notNull().default(0),
    workflowsLimit: integer('workflows_limit').notNull().default(0),
    waMessagesPerMonth: integer('wa_messages_per_month').notNull().default(0),
    trialDays: integer('trial_days').notNull().default(0),
    active: boolean('active').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [index('plans_active_sort_idx').on(table.active, table.sortOrder)]
);

export const subscriptions = pgTable(
  'subscriptions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    workspaceId: uuid('workspace_id')
      .notNull()
      .unique()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    planId: uuid('plan_id')
      .notNull()
      .references(() => plans.id, { onDelete: 'restrict' }),
    status: subscriptionStatusEnum('status').notNull().default('trial'),
    trialEndsAt: timestamp('trial_ends_at', { withTimezone: true }),
    currentPeriodStart: timestamp('current_period_start', { withTimezone: true }),
    currentPeriodEnd: timestamp('current_period_end', { withTimezone: true }),
    canceledAt: timestamp('canceled_at', { withTimezone: true }),
    graceEndsAt: timestamp('grace_ends_at', { withTimezone: true }),
    chipPurchaseId: text('chip_purchase_id'),
    chipRecurringToken: text('chip_recurring_token'),
    chipClientEmail: text('chip_client_email'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [index('subscriptions_status_idx').on(table.status)]
);

export const vouchers = pgTable(
  'vouchers',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    code: text('code').notNull().unique(),
    type: voucherTypeEnum('type').notNull(),
    value: integer('value').notNull(),
    // For percent/fixed: how many billing cycles the discount applies (null = forever).
    durationCycles: integer('duration_cycles'),
    // Optional: restrict redemption to a specific plan.
    planId: uuid('plan_id').references(() => plans.id, { onDelete: 'set null' }),
    maxRedemptions: integer('max_redemptions'),
    maxRedemptionsPerWorkspace: integer('max_redemptions_per_workspace').notNull().default(1),
    redeemedCount: integer('redeemed_count').notNull().default(0),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    active: boolean('active').notNull().default(true),
    note: text('note'),
    createdById: uuid('created_by_id').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [index('vouchers_active_idx').on(table.active)]
);

export const voucherRedemptions = pgTable(
  'voucher_redemptions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    voucherId: uuid('voucher_id')
      .notNull()
      .references(() => vouchers.id, { onDelete: 'cascade' }),
    workspaceId: uuid('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    subscriptionId: uuid('subscription_id').references(() => subscriptions.id, {
      onDelete: 'set null'
    }),
    redeemedById: uuid('redeemed_by_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex('voucher_redemptions_voucher_workspace_idx').on(table.voucherId, table.workspaceId),
    index('voucher_redemptions_workspace_idx').on(table.workspaceId)
  ]
);

export const workflowInboundEndpoints = pgTable(
  'workflow_inbound_endpoints',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    workflowId: uuid('workflow_id')
      .notNull()
      .references(() => workflows.id, { onDelete: 'cascade' }),
    workspaceId: uuid('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    apiKeyHash: text('api_key_hash').notNull().unique(),
    apiKeyPrefix: text('api_key_prefix').notNull(),
    enabled: boolean('enabled').notNull().default(true),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    lastUsedAt: timestamp('last_used_at', { withTimezone: true }),
    lastRequestAt: timestamp('last_request_at', { withTimezone: true }),
    lastError: text('last_error'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex('workflow_inbound_endpoints_workflow_idx').on(table.workflowId),
    index('workflow_inbound_endpoints_workspace_idx').on(table.workspaceId)
  ]
);

export const inboundRequestLogs = pgTable(
  'inbound_request_logs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    workspaceId: uuid('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    endpointId: uuid('endpoint_id')
      .notNull()
      .references(() => workflowInboundEndpoints.id, { onDelete: 'cascade' }),
    requestId: text('request_id').notNull(),
    source: text('source'),
    payloadSummary: jsonb('payload_summary'),
    success: boolean('success').notNull(),
    statusCode: integer('status_code').notNull(),
    cardId: uuid('card_id').references(() => cards.id, { onDelete: 'set null' }),
    customerId: uuid('customer_id').references(() => customers.id, { onDelete: 'set null' }),
    idempotentReplay: boolean('idempotent_replay').notNull().default(false),
    errorCode: text('error_code'),
    errorMessage: text('error_message'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    index('inbound_request_logs_endpoint_created_idx').on(table.endpointId, table.createdAt),
    index('inbound_request_logs_workspace_created_idx').on(table.workspaceId, table.createdAt)
  ]
);

export const inboundIdempotencyKeys = pgTable(
  'inbound_idempotency_keys',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    endpointId: uuid('endpoint_id')
      .notNull()
      .references(() => workflowInboundEndpoints.id, { onDelete: 'cascade' }),
    key: text('key').notNull(),
    status: text('status').notNull().default('processing'),
    response: jsonb('response'),
    statusCode: integer('status_code'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex('inbound_idempotency_endpoint_key_idx').on(table.endpointId, table.key)
  ]
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Session = typeof sessions.$inferSelect;
export type Workspace = typeof workspaces.$inferSelect;
export type WorkspaceMember = typeof workspaceMembers.$inferSelect;
export type WorkspaceInvite = typeof workspaceInvites.$inferSelect;
export type WorkspaceRole = (typeof workspaceRoleEnum.enumValues)[number];
export type DirectConversation = typeof directConversations.$inferSelect;
export type DirectMessage = typeof directMessages.$inferSelect;
export type ChatConversation = typeof chatConversations.$inferSelect;
export type ChatParticipant = typeof chatParticipants.$inferSelect;
export type ChatMessage = typeof chatMessages.$inferSelect;
export type ChatReaction = typeof chatReactions.$inferSelect;
export type ChatAttachment = typeof chatAttachments.$inferSelect;
export type ChatConversationKind = (typeof chatConversationKindEnum.enumValues)[number];
export type ChatParticipantRole = (typeof chatParticipantRoleEnum.enumValues)[number];
export type Workflow = typeof workflows.$inferSelect;
export type Stage = typeof stages.$inferSelect;
export type ChecklistTemplate = typeof checklistTemplates.$inferSelect;
export type ChecklistTemplateGroup = typeof checklistTemplateGroups.$inferSelect;
export type ChecklistItemGroup = typeof checklistItemGroups.$inferSelect;
export type ChecklistAction = typeof checklistActions.$inferSelect;
export type Customer = typeof customers.$inferSelect;
export type Card = typeof cards.$inferSelect;
export type ChecklistItem = typeof checklistItems.$inferSelect;
export type WhatsappJob = typeof whatsappJobs.$inferSelect;
export type WajomConnection = typeof wajomConnections.$inferSelect;
export type IntegrationAuditLog = typeof integrationAuditLogs.$inferSelect;
export type IntegrationIdempotencyKey = typeof integrationIdempotencyKeys.$inferSelect;
export type Notification = typeof notifications.$inferSelect;
export type WorkflowInboundEndpoint = typeof workflowInboundEndpoints.$inferSelect;
export type InboundRequestLog = typeof inboundRequestLogs.$inferSelect;
export type InboundIdempotencyKey = typeof inboundIdempotencyKeys.$inferSelect;
export type Plan = typeof plans.$inferSelect;
export type Subscription = typeof subscriptions.$inferSelect;
export type Voucher = typeof vouchers.$inferSelect;
export type VoucherRedemption = typeof voucherRedemptions.$inferSelect;
export type SubscriptionStatus = (typeof subscriptionStatusEnum.enumValues)[number];
export type PlanInterval = (typeof planIntervalEnum.enumValues)[number];
export type VoucherType = (typeof voucherTypeEnum.enumValues)[number];
export type ChecklistActionKind = (typeof checklistActionKindEnum.enumValues)[number];
export type WhatsappJobStatus = (typeof whatsappJobStatusEnum.enumValues)[number];
export type NotificationType = (typeof notificationTypeEnum.enumValues)[number];
export type NotificationSettings = typeof notificationSettings.$inferSelect;
export type CardSource = (typeof cardSourceEnum.enumValues)[number];
export type Urgency = (typeof urgencyEnum.enumValues)[number];
export type DeadlineUnit = (typeof deadlineUnitEnum.enumValues)[number];
export type RepeatRule = (typeof repeatRuleEnum.enumValues)[number];
export type ClosureBy = (typeof closureByEnum.enumValues)[number];

export const mcpApiKeys = pgTable(
  'mcp_api_keys',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    workspaceId: uuid('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    label: text('label').notNull(),
    keyHash: text('key_hash').notNull().unique(),
    keyPrefix: text('key_prefix').notNull(),
    scopeMode: text('scope_mode').notNull().default('all'),
    enabledTools: text('enabled_tools').array().notNull().default(sql`'{}'::text[]`),
    lastUsedAt: timestamp('last_used_at', { withTimezone: true }),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [index('mcp_api_keys_workspace_idx').on(table.workspaceId)]
);

export type McpApiKey = typeof mcpApiKeys.$inferSelect;

export const mcpApiKeyWorkflows = pgTable(
  'mcp_api_key_workflows',
  {
    apiKeyId: uuid('api_key_id')
      .notNull()
      .references(() => mcpApiKeys.id, { onDelete: 'cascade' }),
    workflowId: uuid('workflow_id')
      .notNull()
      .references(() => workflows.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex('mcp_api_key_workflows_key_workflow_idx').on(table.apiKeyId, table.workflowId),
    index('mcp_api_key_workflows_workflow_idx').on(table.workflowId)
  ]
);

export type McpApiKeyWorkflow = typeof mcpApiKeyWorkflows.$inferSelect;

// ---------------------------------------------------------------------------
// MCP OAuth — apps (ChatGPT, Claude, ...) a person connected by signing in.
// Codes and tokens are stored as SHA-256 hashes only.
// ---------------------------------------------------------------------------

/** An app that registered itself (RFC 7591). Public clients have no secret. */
export const mcpOauthClients = pgTable('mcp_oauth_clients', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  redirectUris: text('redirect_uris').array().notNull(),
  tokenEndpointAuthMethod: text('token_endpoint_auth_method').notNull().default('none'),
  secretHash: text('secret_hash'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});

export type McpOauthClient = typeof mcpOauthClients.$inferSelect;

/** One row is one connection: a person, an app, and the current token pair. */
export const mcpOauthGrants = pgTable(
  'mcp_oauth_grants',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    clientId: text('client_id')
      .notNull()
      .references(() => mcpOauthClients.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    scope: text('scope').notNull(),
    accessTokenHash: text('access_token_hash').notNull(),
    refreshTokenHash: text('refresh_token_hash').notNull(),
    // The pair before the last refresh, so a client whose answer got lost can retry once.
    previousRefreshTokenHash: text('previous_refresh_token_hash'),
    accessExpiresAt: timestamp('access_expires_at', { withTimezone: true }).notNull(),
    refreshExpiresAt: timestamp('refresh_expires_at', { withTimezone: true }).notNull(),
    refreshedAt: timestamp('refreshed_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    lastUsedAt: timestamp('last_used_at', { withTimezone: true }),
    revokedAt: timestamp('revoked_at', { withTimezone: true })
  },
  (table) => [
    uniqueIndex('mcp_oauth_grants_access_token_hash_idx').on(table.accessTokenHash),
    uniqueIndex('mcp_oauth_grants_refresh_token_hash_idx').on(table.refreshTokenHash),
    index('mcp_oauth_grants_previous_refresh_idx').on(table.previousRefreshTokenHash),
    index('mcp_oauth_grants_user_idx').on(table.userId)
  ]
);

export type McpOauthGrant = typeof mcpOauthGrants.$inferSelect;

/** Single-use authorization code. Reusing one revokes the grant it produced. */
export const mcpOauthCodes = pgTable(
  'mcp_oauth_codes',
  {
    codeHash: text('code_hash').primaryKey(),
    clientId: text('client_id')
      .notNull()
      .references(() => mcpOauthClients.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    redirectUri: text('redirect_uri').notNull(),
    scope: text('scope').notNull(),
    codeChallenge: text('code_challenge').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    grantId: uuid('grant_id').references(() => mcpOauthGrants.id, { onDelete: 'set null' })
  },
  (table) => [index('mcp_oauth_codes_expires_idx').on(table.expiresAt)]
);

export const onboardingState = pgTable(
  'onboarding_state',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    // Which challenges the user has completed (array of challenge keys)
    completedChallenges: jsonb('completed_challenges').notNull().default([]),
    // Which page tours the user has seen (array of route keys)
    seenTours: jsonb('seen_tours').notNull().default([]),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [uniqueIndex('onboarding_state_user_idx').on(table.userId)]
);

export type OnboardingState = typeof onboardingState.$inferSelect;
export type NewOnboardingState = typeof onboardingState.$inferInsert;

// ---------------------------------------------------------------------------
// Google Sheets integration — OAuth connection + polling sync
// ---------------------------------------------------------------------------

export const googleSheetsConnections = pgTable(
  'google_sheets_connections',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    workspaceId: uuid('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    workflowId: uuid('workflow_id')
      .references(() => workflows.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    spreadsheetId: text('spreadsheet_id'),
    spreadsheetName: text('spreadsheet_name'),
    sheetName: text('sheet_name').notNull().default('Sheet1'),
    // AES-256-GCM encrypted refresh token (format: iv.tag.ciphertext)
    refreshTokenEncrypted: text('refresh_token_encrypted').notNull(),
    // Maps sheet columns to card fields: { name: 0, wa: 1, product: 2, tag: 3 }
    // Values are 0-based column indices in the sheet
    columnMapping: jsonb('column_mapping'),
    // 1-based row number where data starts (row 1 is typically the header)
    headerRowCount: integer('header_row_count').notNull().default(1),
    // Last row index (0-based) that was successfully synced
    lastSyncedRow: integer('last_synced_row').notNull().default(0),
    lastSyncedAt: timestamp('last_synced_at', { withTimezone: true }),
    lastError: text('last_error'),
    enabled: boolean('enabled').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    index('google_sheets_connections_workspace_idx').on(table.workspaceId),
    index('google_sheets_connections_workflow_idx').on(table.workflowId)
  ]
);

export type GoogleSheetsConnection = typeof googleSheetsConnections.$inferSelect;
export type NewGoogleSheetsConnection = typeof googleSheetsConnections.$inferInsert;

// ---------------------------------------------------------------------------
// Task Boards — workspace-scoped generic kanban alongside workflows
// ---------------------------------------------------------------------------

export const taskLabels = pgTable(
  'task_labels',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    workspaceId: uuid('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 50 }).notNull(),
    color: varchar('color', { length: 32 }).notNull().default('indigo'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [uniqueIndex('task_labels_workspace_name_idx').on(table.workspaceId, table.name)]
);

export type TaskLabel = typeof taskLabels.$inferSelect;

export const taskBoards = pgTable('task_boards', {
  id: uuid('id').primaryKey().defaultRandom(),
  workspaceId: uuid('workspace_id')
    .notNull()
    .references(() => workspaces.id, { onDelete: 'cascade' }),
  workspaceMemberGroupId: uuid('workspace_member_group_id').references(() => workspaceMemberGroups.id, {
    onDelete: 'set null'
  }),
  name: text('name').notNull(),
  description: text('description'),
  workspaceMemberGroupIds: text('workspace_member_group_ids').array().notNull().default(sql`'{}'::text[]`),
  allowedUserIds: text('allowed_user_ids').array().notNull().default(sql`'{}'::text[]`),
  labels: text('labels').array().notNull().default(sql`ARRAY[]::text[]`),
  ownerId: uuid('owner_id')
    .notNull()
    .references(() => users.id, { onDelete: 'restrict' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  reminderBeforeHours: integer('reminder_before_hours').default(2),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});

export const taskColumns = pgTable(
  'task_columns',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    boardId: uuid('board_id')
      .notNull()
      .references(() => taskBoards.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    color: text('color').notNull().default('indigo'),
    position: integer('position').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [uniqueIndex('task_columns_board_position_idx').on(table.boardId, table.position)]
);

export const tasks = pgTable('tasks', {
  id: uuid('id').primaryKey().defaultRandom(),
  boardId: uuid('board_id')
    .notNull()
    .references(() => taskBoards.id, { onDelete: 'cascade' }),
  columnId: uuid('column_id')
    .notNull()
    .references(() => taskColumns.id, { onDelete: 'restrict' }),
  title: varchar('title', { length: 500 }).notNull(),
  description: text('description'),
  priority: taskPriorityEnum('priority').notNull().default('medium'),
  labels: text('labels').array().notNull().default(sql`ARRAY[]::text[]`),
  assigneeId: uuid('assignee_id').references(() => users.id, { onDelete: 'set null' }),
  startAt: timestamp('start_at', { withTimezone: true }),
  dueAt: timestamp('due_at', { withTimezone: true }),
  recurrence: taskRecurrenceEnum('recurrence').notNull().default('never'),
  recurrenceDays: integer('recurrence_days').array().notNull().default(sql`ARRAY[]::integer[]`),
  position: integer('position').notNull().default(0),
  createdById: uuid('created_by_id').references(() => users.id, { onDelete: 'set null' }),
  completedAt: timestamp('completed_at', { withTimezone: true }),
  dueSoonNotifiedAt: timestamp('due_soon_notified_at', { withTimezone: true }),
  overdueNotifiedAt: timestamp('overdue_notified_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});

export const taskComments = pgTable(
  'task_comments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    taskId: uuid('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    content: text('content').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [index('task_comments_task_created_idx').on(table.taskId, table.createdAt)]
);
export const taskCommentMentions = pgTable(
  'task_comment_mentions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    commentId: uuid('comment_id')
      .notNull()
      .references(() => taskComments.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [uniqueIndex('task_comment_mentions_comment_user_idx').on(table.commentId, table.userId)]
);


export const taskActivities = pgTable(
  'task_activities',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    boardId: uuid('board_id')
      .notNull()
      .references(() => taskBoards.id, { onDelete: 'cascade' }),
    eventType: text('event_type').notNull(),
    description: text('description').notNull(),
    actorId: uuid('actor_id').references(() => users.id, { onDelete: 'set null' }),
    taskId: uuid('task_id').references(() => tasks.id, { onDelete: 'set null' }),
    meta: jsonb('meta'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [index('task_activities_board_created_idx').on(table.boardId, table.createdAt)]
);

export const taskAttachments = pgTable(
  'task_attachments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    taskId: uuid('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    boardId: uuid('board_id')
      .notNull()
      .references(() => taskBoards.id, { onDelete: 'cascade' }),
    uploaderId: uuid('uploader_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    fileName: text('file_name').notNull(),
    filePath: text('file_path').notNull(),
    fileType: text('file_type').notNull(),
    fileSize: integer('file_size').notNull(),
    width: integer('width'),
    height: integer('height'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [index('task_attachments_task_idx').on(table.taskId)]
);

export type TaskBoard = typeof taskBoards.$inferSelect;
export type NewTaskBoard = typeof taskBoards.$inferInsert;
export type TaskColumn = typeof taskColumns.$inferSelect;
export type Task = typeof tasks.$inferSelect;
export type NewTask = typeof tasks.$inferInsert;
export type TaskComment = typeof taskComments.$inferSelect;
export type TaskActivity = typeof taskActivities.$inferSelect;
export type TaskPriority = (typeof taskPriorityEnum.enumValues)[number];
export type TaskRecurrence = (typeof taskRecurrenceEnum.enumValues)[number];
export type TaskAttachment = typeof taskAttachments.$inferSelect;
export type WorkspaceMemberGroup = typeof workspaceMemberGroups.$inferSelect;
export type WorkspaceMemberGroupMember = typeof workspaceMemberGroupMembers.$inferSelect;
