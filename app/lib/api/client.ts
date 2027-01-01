/**
 * Tiny fetch wrapper for talking to the Elysia API.
 *
 * All calls are same-origin (`/api/...`) so the session cookie rides along
 * automatically. On the server (SSR) pass SvelteKit's `fetch` so requests
 * are resolved internally without a network hop.
 */

export type ApiUser = {
  id: string;
  email: string;
  name: string;
  phone?: string | null;
  avatarUrl?: string | null;
  activeWorkspaceId?: string | null;
  platformAdmin?: boolean;
};

export type ApiAccount = Pick<ApiUser, 'id' | 'email' | 'name' | 'avatarUrl'>;

export type ApiWorkspace = {
  id: string;
  name: string;
  slug: string;
  role: 'owner' | 'admin' | 'member';
};

export type ApiWorkflow = {
  id: string;
  name: string;
  description?: string | null;
  label?: string | null;
  labels?: string[];
  workspaceMemberGroupId?: string | null;
  workspaceMemberGroupIds?: string[];
  allowedUserIds?: string[];
  ownerId: string;
  ownerName?: string;
  defaultAssigneeId: string | null;
  defaultAssigneeIds?: string[];
  urgency?: 'high' | 'medium' | 'low';
  deadlineValue?: number | null;
  deadlineUnit?: 'hours' | 'days';
  reminderBeforeValue?: number | null;
  reminderBeforeUnit?: 'hours' | 'days';
  repeatRule?: 'none' | 'daily' | 'weekly' | 'monthly';
  closureBy?: 'initiator' | 'assignee';
  createdAt?: string;
  updatedAt?: string;
};

export type ApiWajomConnection = {
  id: string;
  workspaceId: string;
  name: string;
  instanceId: string;
  countryCode: string;
  sendEndpoint: string;
  healthEndpoint: string | null;
  enabledTools: string[];
  enabled: boolean;
  revokedAt: string | null;
  lastUsedAt: string | null;
  lastCheckedAt: string | null;
  lastError: string | null;
  hasSendApiKey: boolean;
  createdAt: string;
  updatedAt: string;
};

export type ApiWajomJob = {
  id: string;
  workspaceId: string;
  connectionId: string | null;
  cardId: string;
  checklistItemId: string | null;
  templateId: string | null;
  toWa: string;
  messageBody: string;
  scheduledAt: string;
  status: 'pending' | 'queued' | 'sent' | 'delivered' | 'read' | 'failed' | 'cancelled';
  providerMessageId: string | null;
  providerStatus: string | null;
  attempts: number;
  lastAttemptAt: string | null;
  sentAt: string | null;
  deliveredAt: string | null;
  readAt: string | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ApiWajomCustomAction = {
  name: string;
  description: string;
  action_type: 'api_call';
  method: 'POST';
  endpoint: string;
  headers: Record<string, string>;
  payload_template: Record<string, unknown>;
  query_params: unknown[];
  parameters: Record<string, Record<string, unknown>>;
  required_params: string[];
  is_active: boolean;
  metadata?: {
    readOnly: boolean;
    sideEffect: boolean;
    requiresConfirmation: boolean;
  };
};

export type ApiWajomActionExport = {
  format: 'wajom-custom-actions';
  version: number;
  provider: 'flowboard';
  preset: string;
  baseUrl: string;
  auth: {
    type: 'bearer';
    header: 'Authorization';
    tokenPlaceholder: string;
  };
  connection: {
    id: string;
    name: string;
    instanceId: string;
    enabledTools: string[];
  };
  actions: ApiWajomCustomAction[];
};

export type ApiBoardColumn = {
  id: string;
  name: string;
  color: string;
  position: number;
  hasMore: boolean;
  totalCount: number;
  cards: Array<{
    id: string;
    customerName: string;
    customerWa: string;
    product: string | null;
    tag: string | null;
    assigneeId: string | null;
    assigneeName: string | null;
    stageId: string;
    checklistDone: number;
    checklistTotal: number;
    checklistDoneOverall: number;
    checklistTotalOverall: number;
    waErrorFlag?: boolean;
    dueAt: string | null;
    completedAt: string | null;
    createdAt: string;
  }>;
};

export type ApiCardDetail = {
  card: {
    id: string;
    handoverReason: string | null;
    handedOverAt: string | null;
    product: string | null;
    tag: string | null;
    assigneeId: string | null;
    stageId: string;
    customerId: string;
    dueAt: string | null;
    dueSoonNotifiedAt: string | null;
    overdueNotifiedAt: string | null;
    completedAt: string | null;
    completedById: string | null;
    createdAt: string;
    updatedAt: string;
  };
  customer: {
    id: string;
    name: string;
    wa: string;
  } | null;
  stage: {
    id: string;
    name: string;
    color: string;
    position: number;
  } | null;
  checklist: Array<{
    id: string;
    label: string;
    required: boolean;
    done: boolean;
    position: number;
    groupId?: string | null;
    templateId?: string | null;
  }>;
  groups?: ApiChecklistGroup[];
  assigneeName: string | null;
  nextStage: { id: string; name: string; color: string; position: number } | null;
  nextWorkflow?: { id: string; name: string } | null;
  waErrorFlag?: boolean;
  waFollowupsStopped?: boolean;
};

export type ApiTaskPriority = 'low' | 'medium' | 'high';
export type ApiTaskRecurrence = 'never' | 'daily' | 'weekly';

export type ApiTaskBoard = {
  id: string;
  workspaceId?: string;
  name: string;
  description: string | null;
  label?: string | null;
  labels?: string[];
  workspaceMemberGroupId?: string | null;
  workspaceMemberGroupIds?: string[];
  allowedUserIds?: string[];
  ownerId: string;
  ownerName?: string;
  taskCount?: number;
  createdAt: string;
  updatedAt: string;
};

export type ApiTask = {
  id: string;
  title: string;
  description: string | null;
  priority: ApiTaskPriority;
  labels?: string[];
  assigneeId: string | null;
  assigneeName: string | null;
  startAt: string | null;
  dueAt: string | null;
  recurrence: ApiTaskRecurrence;
  recurrenceDays: number[];
  position: number;
  createdById: string | null;
  commentCount: number;
  attachmentCount: number;
  completedAt: string | null;
  createdAt: string;
  viewerMode: 'all' | 'group';
  viewerGroupIds: string[];
};

export type ApiTaskBoardColumn = {
  id: string;
  name: string;
  color: string;
  position: number;
  tasks: ApiTask[];
};

export type ApiTaskComment = {
  id: string;
  content: string;
  authorId: string | null;
  authorName: string | null;
  mentionedUserIds: string[];
  createdAt: string;
};

export type ApiTaskAttachment = {
  id: string;
  fileName: string;
  filePath: string;
  fileType: string;
  fileSize: number;
  width: number | null;
  height: number | null;
  uploaderId: string;
  uploaderName: string | null;
  createdAt: string;
};

export type ApiTaskDetail = {
  id: string;
  boardId: string;
  columnId: string;
  title: string;
  description: string | null;
  priority: ApiTaskPriority;
  labels?: string[];
  assigneeId: string | null;
  assigneeName: string | null;
  viewerMode: 'all' | 'group';
  viewerGroupIds: string[];
  startAt: string | null;
  dueAt: string | null;
  recurrence: ApiTaskRecurrence;
  recurrenceDays: number[];
  position: number;
  createdById: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  comments?: ApiTaskComment[];
  attachments?: ApiTaskAttachment[];
};

export type ApiTaskLabel = {
  id: string;
  workspaceId: string;
  name: string;
  color: string;
  createdAt: string;
  updatedAt: string;
};

export type ApiTaskActivity = {
  id: string;
  eventType: string;
  description: string;
  actorId: string | null;
  actorName: string | null;
  taskId: string | null;
  taskTitle: string | null;
  meta: { from?: string; to?: string } | null;
  createdAt: string;
};

export type ApiWorkflowDraftImage = {
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif';
  dataUrl: string;
};

export type ApiWorkflowDraft = {
  label?: string | null;
  labels?: string[];
  name: string;
  stages: Array<{
    name: string;
    color?: string;
    onReplyNotify?: boolean;
    overdueReminderHours?: number | null;
    autoMoveOnComplete?: boolean;
    checklists: Array<{
      label: string;
      groupPath?: string[];
      required?: boolean;
      deadlineHours?: number | null;
      action?: ApiChecklistAction;
    }>;
  }>;
  urgency?: 'high' | 'medium' | 'low';
  deadlineValue?: number | null;
  deadlineUnit?: 'hours' | 'days';
  reminderBeforeValue?: number | null;
  reminderBeforeUnit?: 'hours' | 'days';
  repeatRule?: 'none' | 'daily' | 'weekly' | 'monthly';
  closureBy?: 'initiator' | 'assignee';
};

export type ApiChecklistAction = {
  kind: 'none' | 'send' | 'followup';
  messageTemplate: string | null;
  delayMinutes: number;
  followupIfNoReply: boolean;
};

export type ApiCardChecklistBoardGroup = {
  id: string;
  parentId: string | null;
  name: string;
  requiresCompletion: boolean;
  position: number;
};

export type ApiCardChecklistBoardItem = {
  id: string;
  label: string;
  required: boolean;
  deadlineHours?: number | null;
  done: boolean;
  groupId: string | null;
  /** True for upcoming stages: template preview, not yet on the card. */
  preview: boolean;
  /** Items from any stage can be checked; preview templates are materialized on first toggle. */
  editable: boolean;
};

export type ApiCardChecklistBoard = {
  cardId: string;
  customerName: string;
  assigneeId: string | null;
  currentStageId: string;
  stages: Array<{
    stage: { id: string; name: string; color: string; position: number };
    status: 'current' | 'past' | 'upcoming';
    groups: ApiCardChecklistBoardGroup[];
    items: ApiCardChecklistBoardItem[];
  }>;
};

export type ApiChecklistGroup = {
  id: string;
  stageId?: string;
  parentId: string | null;
  templateGroupId?: string | null;
  name: string;
  requiresCompletion: boolean;
  position: number;
};

export type ApiWorkflowSetupStage = {
  id: string;
  name: string;
  color: string;
  position: number;
  onReplyNotify?: boolean;
  overdueReminderHours?: number | null;
  nextWorkflowId?: string | null;
  groups?: ApiChecklistGroup[];
  templates: Array<{
    id: string;
    label: string;
    required: boolean;
    deadlineHours?: number | null;
    position: number;
    groupId?: string | null;
    action?: ApiChecklistAction;
  }>;
};

export type ApiNotification = {
  id: string;
  type:
    | 'wa_failed'
    | 'customer_replied'
    | 'card_overdue'
    | 'card_due_soon'
    | 'handover'
    | 'workflow_action'
    | 'chat_message'
    | 'chat_reaction'
    | 'task_assigned'
    | 'task_comment'
    | 'task_mention'
    | 'task_due_soon'
    | 'task_overdue';
  title: string;
  body: string;
  cardId: string | null;
  conversationId: string | null;
  boardId: string | null;
  taskId: string | null;
  read: boolean;
  createdAt: string;
};

export type ApiNotificationSettings = {
  waFailed: boolean;
  customerReplied: boolean;
  cardOverdue: boolean;
  handover: boolean;
  emailWaFailed: boolean;
  emailCustomerReplied: boolean;
  emailCardOverdue: boolean;
  emailHandover: boolean;
  emailDigest: boolean;
  soundEnabled: boolean;
};

export type ApiMcpScopeMode = 'all' | 'selected';

export type ApiMcpApiKey = {
  id: string;
  label: string;
  keyPrefix: string;
  scopeMode: ApiMcpScopeMode;
  enabledTools: string[];
  allowedWorkflowIds: string[];
  lastUsedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
};

export type ApiMcpApiKeyWithSecret = ApiMcpApiKey & { key: string };

export type ApiMcpApiKeyInput = {
  label: string;
  scopeMode?: ApiMcpScopeMode;
  enabledTools?: string[];
  workflowIds?: string[];
};

export type ApiMcpApiKeyUpdate = {
  keyId: string;
  label?: string;
  scopeMode?: ApiMcpScopeMode;
  enabledTools?: string[];
  workflowIds?: string[];
};

export type ApiMcpConfig = {
  mcpServers: Record<string, { url: string; headers: Record<string, string> }>;
};

export type ApiMcpAuthorizeCheck =
  | { kind: 'error'; error: 'unknown_app' | 'invalid_redirect' }
  | { kind: 'redirect'; redirectTo: string }
  | { kind: 'consent'; app: { name: string; host: string }; canWrite: boolean };

/** An app (ChatGPT, Claude, …) the person connected to ActJom over MCP. */
export type ApiMcpConnection = {
  id: string;
  name: string;
  host: string;
  canWrite: boolean;
  createdAt: string;
  lastUsedAt: string | null;
};

export type ApiSheetsConnection = {
  id: string;
  workspaceId: string;
  workflowId: string | null;
  name: string;
  spreadsheetId: string | null;
  spreadsheetName: string | null;
  sheetName: string;
  columnMapping: { name: number; wa: number; product?: number | null; tag?: number | null } | null;
  headerRowCount: number;
  lastSyncedRow: number;
  lastSyncedAt: string | null;
  lastError: string | null;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
};

export type ApiSpreadsheetInfo = { id: string; name: string };
export type ApiSheetTabInfo = { title: string; index: number };
export type ApiDriveItem = { id: string; name: string; mimeType: string; isFolder: boolean };

export type ApiSheetsConnectionInput = {
  name: string;
};

export type ApiSheetsConfigureInput = {
  workflowId: string;
  spreadsheetId: string;
  spreadsheetName: string;
  sheetName: string;
  columnMapping: { name: number; wa: number; product?: number | null; tag?: number | null };
  headerRowCount?: number;
};

export type ApiSheetsConnectionUpdate = {
  name?: string;
  workflowId?: string | null;
  spreadsheetId?: string | null;
  spreadsheetName?: string | null;
  sheetName?: string;
  columnMapping?: ApiSheetsConnection['columnMapping'];
  headerRowCount?: number;
  enabled?: boolean;
};

export type ApiWaitingActionCard = {
  cardId: string;
  workflowId: string;
  workflowName: string;
  customerName: string;
  customerWa: string;
  stageName: string;
  assigneeId: string | null;
  assigneeName: string | null;
  waErrorFlag: boolean;
  waFollowupsStopped: boolean;
  product: string | null;
  tag: string | null;
};

export type ApiDashboardStats = {
  pending: number;
  progress: number;
  waiting: number;
  done: number;
  totalCustomers?: number;
};

export type ApiWorkflowStats = {
  workflowId: string;
  totals: {
    active: number;
    waiting: number;
    overdue: number;
    done: number;
  };
  byStage: Array<{
    stageId: string;
    stageName: string;
    position: number;
    total: number;
    overdue: number;
  }>;
  byAssignee: Array<{
    assigneeId: string | null;
    assigneeName: string | null;
    active: number;
    overdue: number;
    waiting: number;
    done: number;
  }>;
  byTime: Array<{
    date: string;
    created: number;
    completed: number;
  }>;
};

export type ApiWorkspaceMember = {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  role: 'owner' | 'admin' | 'member';
  joinedAt: string;
};
export type ApiWorkspaceMemberGroup = {
  id: string;
  workspaceId: string;
  name: string;
  createdById: string;
  chatConversationId: string | null;
  createdAt: string;
  updatedAt: string;
  members: Array<Pick<ApiWorkspaceMember, 'id' | 'name' | 'email' | 'avatarUrl'>>;
};

export type ApiChatAttachment = {
  id: string;
  fileName: string;
  filePath: string;
  fileType: string;
  fileSize: number;
  width: number | null;
  height: number | null;
};

export type ApiChatReaction = {
  reaction: string;
  userId: string;
  userName: string;
};
export type ApiChatMessage = {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatarUrl: string | null;
  body: string;
  replyToMessageId: string | null;
  replyToBody: string | null;
  replyToSenderName: string | null;
  replyToDeleted: boolean | null;
  editedAt: string | null;
  deletedAt: string | null;
  pinnedAt?: string | null;
  pinnedById?: string | null;
  createdAt: string;
  reactions: ApiChatReaction[];
  attachments: ApiChatAttachment[];
};

export interface ApiChatReceiptCursor {
  userId: string;
  name: string;
  avatarUrl: string | null;
  joinedAt: string;
  lastDeliveredAt: string | null;
  lastReadAt: string | null;
}

export type ChatMessageStatus = 'sent' | 'delivered' | 'read';

export type ChatReceiptWsEvent = {
  type: 'receipt';
  conversationId: string;
  userId: string;
  deliveredAt: string | null;
  readAt: string | null;
};

export type ApiChatConversation = {
  id: string;
  kind: 'direct' | 'group' | 'taskboard' | 'workflow';
  category?: 'personal' | 'group' | 'taskboard' | 'workflow';
  contextType?: 'group' | 'taskboard' | 'workflow' | null;
  contextId?: string | null;
  groupId?: string | null;
  name: string | null;
  partner: {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
  } | null;
  lastMessage: {
    id: string;
    body: string;
    senderId: string;
    senderName: string;
    createdAt: string;
    deletedAt: string | null;
  } | null;
  unreadCount: number;
  updatedAt: string;
};

export type ApiChatInboxWorkspace = { id: string; name: string; slug: string };
export type ApiChatInboxConversation = ApiChatConversation & {
  isGlobal: boolean;
  workspaceId: string;
  workspaceName: string;
  workspaceSlug: string;
};

export type ApiChatConversationDetail = {
  id: string;
  kind: 'direct' | 'group' | 'taskboard' | 'workflow';
  contextType?: 'group' | 'taskboard' | 'workflow' | null;
  contextId?: string | null;
  groupId?: string | null;
  name: string | null;
  description?: string | null;
  ownerId?: string | null;
  isOwner?: boolean;
  canManageMembers?: boolean;
  mediaCount?: number;
  starredCount?: number;
  partner: {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
    role: string;
  } | null;
  participants: Array<{
    userId: string;
    name: string;
    email: string;
    avatarUrl: string | null;
    role: string;
    isOwner?: boolean;
  }>;
  userRole: 'admin' | 'member';
};

export type ApiChatMember = {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  role: 'owner' | 'admin' | 'member';
};

export type MeResponse = {
  user: ApiUser;
  workspace: ApiWorkspace | null;
  impersonator?: {
    id: string;
    name: string;
    email: string;
  } | null;
};

/* ----------------------------------------------------------- admin / billing */

export type SubscriptionStatus = 'trial' | 'active' | 'past_due' | 'canceled';
export type VoucherType = 'percent' | 'fixed' | 'trial_days';

export type ApiPlan = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  priceCents: number;
  currency: string;
  interval: 'monthly' | 'yearly';
  seatsLimit: number;
  workflowsLimit: number;
  waMessagesPerMonth: number;
  trialDays: number;
  active: boolean;
  sortOrder: number;
};

export type ApiVoucher = {
  id: string;
  code: string;
  type: VoucherType;
  value: number;
  durationCycles: number | null;
  planId: string | null;
  maxRedemptions: number | null;
  maxRedemptionsPerWorkspace: number;
  redeemedCount: number;
  expiresAt: string | null;
  active: boolean;
  note: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ApiAdminOverview = {
  workspaces: number;
  users: number;
  subscriptionsByStatus: Record<SubscriptionStatus, number>;
};

export type ApiAdminWorkspace = {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
};

export type ApiAdminUser = {
  id: string;
  email: string;
  name: string;
  platformAdmin: boolean;
  activeWorkspaceId: string | null;
  createdAt: string;
};

export type ApiAdminSubscription = {
  id: string;
  status: SubscriptionStatus;
  trialEndsAt: string | null;
  currentPeriodEnd: string | null;
  canceledAt: string | null;
  graceEndsAt: string | null;
  plan: {
    id: string;
    slug: string;
    name: string;
    priceCents: number;
    currency: string;
    interval: 'monthly' | 'yearly';
  };
  workspace: { id: string; name: string; slug: string };
};

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type FetchLike = typeof fetch;

async function request<T>(
  path: string,
  options: RequestInit & { fetch?: FetchLike } = {}
): Promise<T> {
  const { fetch: fetchFn = fetch, headers, ...rest } = options;

  // Don't set Content-Type for FormData — the browser sets multipart boundary
  const isFormData = rest.body instanceof FormData;
  const defaultHeaders: Record<string, string> = {};
  if (!isFormData) {
    defaultHeaders['Content-Type'] = 'application/json';
  }

  const res = await fetchFn(`/api${path}`, {
    ...rest,
    headers: {
      ...defaultHeaders,
      ...headers
    }
  });

  const isJson = res.headers.get('content-type')?.includes('application/json');
  const payload = isJson ? await res.json() : null;

  if (!res.ok) {
    const message =
      (payload && typeof payload === 'object' && 'error' in payload
        ? String((payload as { error: unknown }).error)
        : res.statusText) || 'Request failed';
    throw new ApiError(res.status, message, payload);
  }

  return payload as T;
}

export const api = {
  /** Generic GET for endpoints without a dedicated helper. */
  get: <T>(path: string, fetchFn?: FetchLike) => request<T>(path, { fetch: fetchFn }),

  register: (body: { email: string; name: string; phone: string; password: string }, fetchFn?: FetchLike) =>
    request<MeResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
      fetch: fetchFn
    }),

  login: (body: { email: string; password: string }, fetchFn?: FetchLike) =>
    request<MeResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
      fetch: fetchFn
    }),

  logout: (fetchFn?: FetchLike) =>
    request<{ ok: true }>('/auth/logout', { method: 'POST', fetch: fetchFn }),

  listAccounts: (fetchFn?: FetchLike) =>
    request<{ accounts: ApiAccount[] }>('/auth/accounts', { fetch: fetchFn }),

  switchAccount: (userId: string, fetchFn?: FetchLike) =>
    request<MeResponse>('/auth/switch-account', {
      method: 'POST',
      body: JSON.stringify({ userId }),
      fetch: fetchFn
    }),
  stopImpersonating: (fetchFn?: FetchLike) =>
    request<MeResponse>('/auth/stop-impersonating', {
      method: 'POST',
      fetch: fetchFn
    }),

  me: (fetchFn?: FetchLike) => request<MeResponse>('/auth/me', { fetch: fetchFn }),

  listUsers: (fetchFn?: FetchLike) => request<{ users: ApiUser[] }>('/users', { fetch: fetchFn }),

  createUser: (body: { email: string; name: string; phone: string; password: string }, fetchFn?: FetchLike) =>
    request<{ user: ApiUser }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
      fetch: fetchFn
    }),

  updateUser: (id: string, body: { name: string; phone?: string }, fetchFn?: FetchLike) =>
    request<{ user: ApiUser }>(`/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
      fetch: fetchFn
    }),

  deleteUser: (id: string, fetchFn?: FetchLike) =>
    request<{ ok: boolean }>(`/users/${id}`, { method: 'DELETE', fetch: fetchFn }),

  checkMcpAuthorize: (params: Record<string, string>, fetchFn?: FetchLike) =>
    request<ApiMcpAuthorizeCheck>(`/mcp/authorize?${new URLSearchParams(params)}`, { fetch: fetchFn }),

  decideMcpAuthorize: (params: Record<string, string>, allow: boolean, fetchFn?: FetchLike) =>
    request<{ redirectTo: string }>('/mcp/authorize', {
      method: 'POST',
      body: JSON.stringify({ params, allow }),
      fetch: fetchFn
    }),

  listMcpConnections: (fetchFn?: FetchLike) =>
    request<{ url: string; connections: ApiMcpConnection[] }>('/mcp/connections', { fetch: fetchFn }),

  removeMcpConnection: (connectionId: string, fetchFn?: FetchLike) =>
    request<{ ok: true }>(`/mcp/connections/${connectionId}`, { method: 'DELETE', fetch: fetchFn }),

  changePassword: (body: { currentPassword: string; newPassword: string }, fetchFn?: FetchLike) =>
    request<{ ok: true }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(body),
      fetch: fetchFn
    }),

  uploadAvatar: async (file: File) => {
    const formData = new FormData();
    formData.append('avatar', file);
    const res = await fetch('/api/auth/avatar', {
      method: 'POST',
      body: formData
    });
    const payload = await res.json();
    if (!res.ok) throw new ApiError(res.status, payload.error || 'Upload failed');
    return payload as { ok: true; avatarUrl: string };
  },

  listWorkspaceMembers: (workspaceId: string, fetchFn?: FetchLike) =>
    request<{ members: ApiWorkspaceMember[] }>(`/workspaces/${workspaceId}/members`, {
      fetch: fetchFn
    }),
  listWorkspaceMemberGroups: (workspaceId: string, fetchFn?: FetchLike) =>
    request<{ groups: ApiWorkspaceMemberGroup[] }>(`/workspaces/${workspaceId}/groups`, {
      fetch: fetchFn
    }),

  createWorkspaceMemberGroup: (
    workspaceId: string,
    body: { name: string; memberIds: string[] },
    fetchFn?: FetchLike
  ) =>
    request<{ group: ApiWorkspaceMemberGroup }>(`/workspaces/${workspaceId}/groups`, {
      method: 'POST',
      body: JSON.stringify(body),
      fetch: fetchFn
    }),

  updateWorkspaceMemberGroup: (
    workspaceId: string,
    groupId: string,
    body: { name?: string; memberIds?: string[] },
    fetchFn?: FetchLike
  ) =>
    request<{ group: ApiWorkspaceMemberGroup }>(`/workspaces/${workspaceId}/groups/${groupId}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
      fetch: fetchFn
    }),

  deleteWorkspaceMemberGroup: (workspaceId: string, groupId: string, fetchFn?: FetchLike) =>
    request<{ ok: true }>(`/workspaces/${workspaceId}/groups/${groupId}`, {
      method: 'DELETE',
      fetch: fetchFn
    }),

  listAllChatConversations: (search?: string, fetchFn?: FetchLike) =>
    request<{ workspaces: ApiChatInboxWorkspace[]; conversations: ApiChatInboxConversation[] }>(
      `/chat/inbox${search ? `?search=${encodeURIComponent(search)}` : ''}`,
      { fetch: fetchFn }
    ),

  getAllChatUnread: (fetchFn?: FetchLike) =>
    request<{ unread: number }>('/chat/inbox/unread', { fetch: fetchFn }),

  listChatConversations: (workspaceId: string, search?: string, fetchFn?: FetchLike) =>
    request<{ conversations: ApiChatConversation[] }>(
      `/workspaces/${workspaceId}/chat/conversations${search ? `?search=${encodeURIComponent(search)}` : ''}`,
      { fetch: fetchFn }
    ),

  getChatUnread: (workspaceId: string, fetchFn?: FetchLike) =>
    request<{ unread: number }>(`/workspaces/${workspaceId}/chat/unread`, {
      fetch: fetchFn
    }),

  getChatPresence: (workspaceId: string, fetchFn?: FetchLike) =>
    request<{ onlineUserIds: string[] }>(`/workspaces/${workspaceId}/chat/presence`, {
      fetch: fetchFn
    }),

  listChatMembers: (workspaceId: string, fetchFn?: FetchLike) =>
    request<{ members: ApiChatMember[] }>(`/workspaces/${workspaceId}/chat/members`, {
      fetch: fetchFn
    }),

  createDirectChat: (workspaceId: string, memberId: string, fetchFn?: FetchLike) =>
    request<{ conversation: { id: string; kind: 'direct' }; partner: { id: string; name: string; email: string; avatarUrl: string | null; role: string } }>(
      `/workspaces/${workspaceId}/chat/direct`,
      { method: 'POST', body: JSON.stringify({ memberId }), fetch: fetchFn }
    ),

  createGlobalDirectChat: (workspaceId: string, email: string, fetchFn?: FetchLike) =>
    request<{ conversation: { id: string; kind: 'direct' }; partner: { id: string; name: string; email: string; avatarUrl: string | null; role: string } }>(
      `/workspaces/${workspaceId}/chat/direct/global`,
      { method: 'POST', body: JSON.stringify({ email }), fetch: fetchFn }
    ),

  createGroupRoom: (workspaceId: string, name: string, memberIds: string[], fetchFn?: FetchLike) =>
    request<{ conversation: { id: string; kind: 'group'; name: string }; participants: Array<{ userId: string; name: string; role: string }> }>(
      `/workspaces/${workspaceId}/chat/rooms`,
      { method: 'POST', body: JSON.stringify({ name, memberIds }), fetch: fetchFn }
    ),

  getChatConversation: (workspaceId: string, conversationId: string, fetchFn?: FetchLike) =>
    request<ApiChatConversationDetail>(
      `/workspaces/${workspaceId}/chat/conversations/${conversationId}`,
      { fetch: fetchFn }
    ),

  getContextConversation: (
    workspaceId: string,
    contextType: 'taskboard' | 'workflow',
    contextId: string,
    fetchFn?: FetchLike
  ) =>
    request<{ conversation: ApiChatConversationDetail }>(
      `/workspaces/${workspaceId}/chat/context/${contextType}/${contextId}`,
      { fetch: fetchFn }
    ),

  renameChatRoom: (workspaceId: string, conversationId: string, name: string, fetchFn?: FetchLike) =>
    request<{ ok: boolean }>(
      `/workspaces/${workspaceId}/chat/conversations/${conversationId}`,
      { method: 'PATCH', body: JSON.stringify({ name }), fetch: fetchFn }
    ),

  addChatParticipant: (workspaceId: string, conversationId: string, userId: string, fetchFn?: FetchLike) =>
    request<{ ok: boolean }>(
      `/workspaces/${workspaceId}/chat/conversations/${conversationId}/participants`,
      { method: 'POST', body: JSON.stringify({ userId }), fetch: fetchFn }
    ),

  removeChatParticipant: (workspaceId: string, conversationId: string, userId: string, fetchFn?: FetchLike) =>
    request<{ ok: boolean }>(
      `/workspaces/${workspaceId}/chat/conversations/${conversationId}/participants/${userId}`,
      { method: 'DELETE', fetch: fetchFn }
    ),

  getChatMessages: (workspaceId: string, conversationId: string, before?: string, fetchFn?: FetchLike) =>
    request<{ messages: ApiChatMessage[]; receipts?: ApiChatReceiptCursor[] }>(
      `/workspaces/${workspaceId}/chat/conversations/${conversationId}/messages${before ? `?before=${encodeURIComponent(before)}` : ''}`,
      { fetch: fetchFn }
    ),

  sendChatMessage: (
    workspaceId: string,
    conversationId: string,
    body: string,
    clientMessageId: string,
    replyToMessageId?: string,
    attachmentIds?: string[],
    fetchFn?: FetchLike
  ) =>
    request<{ message: ApiChatMessage }>(
      `/workspaces/${workspaceId}/chat/conversations/${conversationId}/messages`,
      {
        method: 'POST',
        body: JSON.stringify({ body, clientMessageId, replyToMessageId, attachmentIds }),
        fetch: fetchFn
      }
    ),

  sendBuzz: (
    workspaceId: string,
    payload: {
      conversationId?: string;
      targetUserId?: string;
      taskId?: string;
      note?: string;
    },
    fetchFn?: FetchLike
  ) =>
    request<{ success: boolean; message?: ApiChatMessage; cooldownUntil?: string; error?: string }>(
      payload.conversationId
        ? `/workspaces/${workspaceId}/chat/conversations/${payload.conversationId}/buzz`
        : `/workspaces/${workspaceId}/chat/buzz`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
        fetch: fetchFn
      }
    ),

  uploadChatAttachment: (
    workspaceId: string,
    conversationId: string,
    file: File,
    fetchFn?: FetchLike
  ) => {
    const formData = new FormData();
    formData.append('file', file);
    return request<{ attachment: ApiChatAttachment }>(
      `/workspaces/${workspaceId}/chat/conversations/${conversationId}/attachments`,
      { method: 'POST', body: formData, fetch: fetchFn }
    );
  },

  editChatMessage: (workspaceId: string, conversationId: string, messageId: string, body: string, fetchFn?: FetchLike) =>
    request<{ ok: boolean }>(
      `/workspaces/${workspaceId}/chat/conversations/${conversationId}/messages/${messageId}`,
      { method: 'PATCH', body: JSON.stringify({ body }), fetch: fetchFn }
    ),

  deleteChatMessage: (workspaceId: string, conversationId: string, messageId: string, fetchFn?: FetchLike) =>
    request<{ ok: boolean }>(
      `/workspaces/${workspaceId}/chat/conversations/${conversationId}/messages/${messageId}`,
      { method: 'DELETE', fetch: fetchFn }
    ),

  togglePinChatMessage: (
    workspaceId: string,
    conversationId: string,
    messageId: string,
    fetchFn?: FetchLike
  ) =>
    request<{ ok: boolean; pinnedAt: string | null; pinnedById: string | null }>(
      `/workspaces/${workspaceId}/chat/conversations/${conversationId}/messages/${messageId}/pin`,
      { method: 'POST', fetch: fetchFn }
    ),

  forwardChatMessage: (
    workspaceId: string,
    conversationId: string,
    messageId: string,
    targetConversationIds: string[],
    fetchFn?: FetchLike
  ) =>
    request<{ ok: boolean; count: number }>(
      `/workspaces/${workspaceId}/chat/conversations/${conversationId}/messages/${messageId}/forward`,
      {
        method: 'POST',
        body: JSON.stringify({ targetConversationIds }),
        fetch: fetchFn
      }
    ),
  toggleChatReaction: (workspaceId: string, conversationId: string, messageId: string, reaction: string, fetchFn?: FetchLike) =>
    request<{ action: 'added' | 'removed' }>(
      `/workspaces/${workspaceId}/chat/conversations/${conversationId}/messages/${messageId}/reactions/${encodeURIComponent(reaction)}`,
      { method: 'PUT', fetch: fetchFn }
    ),

  markChatRead: (workspaceId: string, conversationId: string, fetchFn?: FetchLike) =>
    request<{ ok: boolean }>(
      `/workspaces/${workspaceId}/chat/conversations/${conversationId}/read`,
      { method: 'POST', fetch: fetchFn }
    ),

  listWorkspaces: (fetchFn?: FetchLike) =>
    request<{
      workspaces: Array<{
        id: string;
        name: string;
        slug: string;
        role: 'owner' | 'admin' | 'member';
        joinedAt: string;
      }>;
    }>('/workspaces', { fetch: fetchFn }),

  createWorkspace: (name: string, fetchFn?: FetchLike) =>
    request<{ workspace: ApiWorkspace }>('/workspaces', {
      method: 'POST',
      body: JSON.stringify({ name }),
      fetch: fetchFn
    }),

  myInvites: (fetchFn?: FetchLike) =>
    request<{
      invites: Array<{
        id: string;
        token: string;
        email: string;
        role: string;
        expiresAt: string;
        workspaceName: string;
      }>;
    }>('/workspaces/my-invites', { fetch: fetchFn }),

  switchWorkspace: (workspaceId: string, fetchFn?: FetchLike) =>
    request<{ ok: true; workspace: ApiWorkspace }>(`/workspaces/${workspaceId}/switch`, {
      method: 'POST',
      fetch: fetchFn
    }),

  createWorkspaceInvite: (
    workspaceId: string,
    body: { email: string },
    fetchFn?: FetchLike
  ) =>
    request<{ invite: { id: string; email: string; token: string; expiresAt: string } }>(
      `/workspaces/${workspaceId}/invites`,
      { method: 'POST', body: JSON.stringify(body), fetch: fetchFn }
    ),

  listWorkspaceInvites: (workspaceId: string, fetchFn?: FetchLike) =>
    request<{
      invites: Array<{ id: string; email: string; role: string; expiresAt: string; createdAt: string }>;
    }>(`/workspaces/${workspaceId}/invites`, { fetch: fetchFn }),

  deleteWorkspaceInvite: (workspaceId: string, inviteId: string, fetchFn?: FetchLike) =>
    request<{ ok: true }>(`/workspaces/${workspaceId}/invites/${inviteId}`, {
      method: 'DELETE',
      fetch: fetchFn
    }),

  resendWorkspaceInvite: (workspaceId: string, inviteId: string, fetchFn?: FetchLike) =>
    request<{
      ok: true;
      invite: { id: string; email: string; role: string; token: string; expiresAt: string };
    }>(`/workspaces/${workspaceId}/invites/${inviteId}/resend`, {
      method: 'POST',
      fetch: fetchFn
    }),

  removeWorkspaceMember: (workspaceId: string, userId: string, fetchFn?: FetchLike) =>
    request<{ ok: true }>(`/workspaces/${workspaceId}/members/${userId}`, {
      method: 'DELETE',
      fetch: fetchFn
    }),

  updateWorkspaceMemberRole: (
    workspaceId: string,
    userId: string,
    role: 'admin' | 'member',
    fetchFn?: FetchLike
  ) =>
    request<{ member: { id: string; role: 'admin' | 'member' } }>(
      `/workspaces/${workspaceId}/members/${userId}/role`,
      {
        method: 'PATCH',
        body: JSON.stringify({ role }),
        fetch: fetchFn
      }
    ),

  getInvite: (token: string, fetchFn?: FetchLike) =>
    request<{
      invite: { email: string; workspaceName: string; role: string; expiresAt: string };
    }>(`/workspaces/invites/${token}`, { fetch: fetchFn }),

  acceptInvite: (token: string, fetchFn?: FetchLike) =>
    request<{ ok: true; workspaceId: string; alreadyMember: boolean }>(
      '/workspaces/invites/accept',
      { method: 'POST', body: JSON.stringify({ token }), fetch: fetchFn }
    ),

  updateWorkspace: (workspaceId: string, body: { name: string }, fetchFn?: FetchLike) =>
    request<{ workspace: ApiWorkspace }>(`/workspaces/${workspaceId}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
      fetch: fetchFn
    }),

  listWorkflows: (workspaceId: string, fetchFn?: FetchLike) =>
    request<{ workflows: ApiWorkflow[] }>(`/workspaces/${workspaceId}/workflows`, { fetch: fetchFn }),

  createWorkflow: (
    workspaceId: string,
    body: {
      name: string;
      description?: string | null;
      label?: string | null;
      labels?: string[];
      workspaceMemberGroupId?: string | null;
      workspaceMemberGroupIds?: string[];
      allowedUserIds?: string[];
      ownerId?: string;
      defaultAssigneeId?: string | null;
      defaultAssigneeIds?: string[];
      urgency?: 'high' | 'medium' | 'low';
      deadlineValue?: number | null;
      deadlineUnit?: 'hours' | 'days';
      reminderBeforeValue?: number | null;
      reminderBeforeUnit?: 'hours' | 'days';
      repeatRule?: 'none' | 'daily' | 'weekly' | 'monthly';
      closureBy?: 'initiator' | 'assignee';
    },
    fetchFn?: FetchLike
  ) =>
    request<{ workflow: ApiWorkflow }>(`/workspaces/${workspaceId}/workflows`, {
      method: 'POST',
      body: JSON.stringify(body),
      fetch: fetchFn
    }),

  generateWorkflowDraft: (
    workspaceId: string,
    body: { prompt: string; images?: ApiWorkflowDraftImage[] },
    fetchFn?: FetchLike
  ) =>
    request<{ draft: ApiWorkflowDraft; provider: 'ai' | 'heuristic' }>(
      `/workspaces/${workspaceId}/workflows/ai/draft`,
      { method: 'POST', body: JSON.stringify(body), fetch: fetchFn }
    ),

  saveWorkflowDraft: (workspaceId: string, body: ApiWorkflowDraft, fetchFn?: FetchLike) =>
    request<{
      workflow: ApiWorkflow;
      stages: Array<{ id: string; name: string; color: string; position: number }>;
    }>(`/workspaces/${workspaceId}/workflows/ai/save`, {
      method: 'POST',
      body: JSON.stringify(body),
      fetch: fetchFn
    }),

  getWorkflowBoard: (
    workspaceId: string,
    workflowId: string,
    options?: {
      stageId?: string;
      offset?: number;
      limit?: number;
      search?: string;
      assigneeId?: string;
      tag?: string;
    },
    fetchFn?: FetchLike
  ) => {
    const query = new URLSearchParams();
    if (options?.stageId) query.set('stageId', options.stageId);
    if (options?.offset !== undefined) query.set('offset', String(options.offset));
    if (options?.limit !== undefined) query.set('limit', String(options.limit));
    if (options?.search) query.set('search', options.search);
    if (options?.assigneeId) query.set('assigneeId', options.assigneeId);
    if (options?.tag) query.set('tag', options.tag);
    const queryString = query.toString();
    return request<{ board: { columns: ApiBoardColumn[]; tags: string[] } }>(
      `/workspaces/${workspaceId}/workflows/${workflowId}/board${queryString ? `?${queryString}` : ''}`,
      { fetch: fetchFn }
    );
  },

  getWorkflowStats: (workspaceId: string, workflowId: string, rangeDays?: number, fetchFn?: FetchLike) =>
    request<{ stats: ApiWorkflowStats }>(
      `/workspaces/${workspaceId}/workflows/${workflowId}/stats${rangeDays ? `?range=${rangeDays}` : ''}`,
      { fetch: fetchFn }
    ),

  getWorkflowSetup: (workspaceId: string, workflowId: string, fetchFn?: FetchLike) =>
    request<{ stages: ApiWorkflowSetupStage[] }>(
      `/workspaces/${workspaceId}/workflows/${workflowId}/setup`,
      { fetch: fetchFn }
    ),

  getDashboardWorkflowStats: (workspaceId: string, workflowId?: string, fetchFn?: FetchLike) =>
    request<{ stats: ApiDashboardStats }>(
      `/workspaces/${workspaceId}/workflows/stats${workflowId ? `?workflowId=${workflowId}` : ''}`,
      { fetch: fetchFn }
    ),

  listWaitingAction: (workspaceId: string, fetchFn?: FetchLike) =>
    request<{ cards: ApiWaitingActionCard[] }>(
      `/workspaces/${workspaceId}/workflows/waiting-action`,
      { fetch: fetchFn }
    ),

  bulkReassignCards: (
    workspaceId: string,
    body: { cardIds: string[]; assigneeId: string | null },
    fetchFn?: FetchLike
  ) =>
    request<{ updated: number }>(`/workspaces/${workspaceId}/workflows/cards/bulk-assign`, {
      method: 'POST',
      body: JSON.stringify(body),
      fetch: fetchFn
    }),

  createCard: (
    workspaceId: string,
    workflowId: string,
    body: {
      name: string;
      wa: string;
      product?: string;
      tag?: string;
      assigneeId?: string | null;
      source?: 'manual' | 'csv' | 'mcp' | 'estafet';
    },
    fetchFn?: FetchLike
  ) =>
    request<{ card: { id: string }; customer: { id: string; name: string; wa: string } }>(
      `/workspaces/${workspaceId}/workflows/${workflowId}/cards`,
      {
        method: 'POST',
        body: JSON.stringify(body),
        fetch: fetchFn
      }
    ),

  importCardsCsv: (
    workspaceId: string,
    workflowId: string,
    body: {
      csv: string;
      mode?: 'skip' | 'update';
      columnMapping?: { name: number; wa: number; product?: number; tag?: number };
    },
    fetchFn?: FetchLike
  ) =>
    request<{
      result: { created: number; skipped: number; updated: number; errors: Array<{ row: number; reason: string }> };
    }>(`/workspaces/${workspaceId}/workflows/${workflowId}/cards/import`, {
      method: 'POST',
      body: JSON.stringify(body),
      fetch: fetchFn
    }),

  updateCardAssignee: (
    workspaceId: string,
    workflowId: string,
    cardId: string,
    body: { assigneeId: string | null },
    fetchFn?: FetchLike
  ) =>
    request<{ card: { id: string; assigneeId: string | null } }>(
      `/workspaces/${workspaceId}/workflows/${workflowId}/cards/${cardId}/assignee`,
      { method: 'PATCH', body: JSON.stringify(body), fetch: fetchFn }
    ),

  getCardChecklistBoard: (workspaceId: string, workflowId: string, cardId: string, fetchFn?: FetchLike) =>
    request<{ board: ApiCardChecklistBoard }>(
      `/workspaces/${workspaceId}/workflows/${workflowId}/cards/${cardId}/checklist-board`,
      { fetch: fetchFn }
    ),

  getCardDetail: (workspaceId: string, workflowId: string, cardId: string, fetchFn?: FetchLike) =>
    request<{ detail: ApiCardDetail }>(
      `/workspaces/${workspaceId}/workflows/${workflowId}/cards/${cardId}`,
      { fetch: fetchFn }
    ),

  deleteCard: (workspaceId: string, workflowId: string, cardId: string, fetchFn?: FetchLike) =>
    request<{ ok: true; cardId: string }>(
      `/workspaces/${workspaceId}/workflows/${workflowId}/cards/${cardId}`,
      { method: 'DELETE', fetch: fetchFn }
    ),

  moveCard: (
    workspaceId: string,
    workflowId: string,
    cardId: string,
    body: { stageId: string },
    fetchFn?: FetchLike
  ) =>
    request<{ card: { id: string; stageId: string } }>(
      `/workspaces/${workspaceId}/workflows/${workflowId}/cards/${cardId}/move`,
      { method: 'POST', body: JSON.stringify(body), fetch: fetchFn }
    ),

  relayCard: (workspaceId: string, workflowId: string, cardId: string, fetchFn?: FetchLike) =>
    request<{
      sourceCardId: string;
      card: { id: string };
      workflow: { id: string; name: string };
    }>(`/workspaces/${workspaceId}/workflows/${workflowId}/cards/${cardId}/relay`, {
      method: 'POST',
      fetch: fetchFn
    }),

  toggleChecklistItem: (
    workspaceId: string,
    workflowId: string,
    cardId: string,
    itemId: string,
    body: { done: boolean },
    fetchFn?: FetchLike
  ) =>
    request<{ item: { id: string; done: boolean } }>(
      `/workspaces/${workspaceId}/workflows/${workflowId}/cards/${cardId}/checklist/${itemId}`,
      { method: 'PATCH', body: JSON.stringify(body), fetch: fetchFn }
    ),

  addCardChecklistItem: (
    workspaceId: string,
    workflowId: string,
    cardId: string,
    body: { label: string; required?: boolean; groupId?: string | null },
    fetchFn?: FetchLike
  ) =>
    request<{ item: { id: string; label: string; required: boolean; done: boolean; position: number } }>(
      `/workspaces/${workspaceId}/workflows/${workflowId}/cards/${cardId}/checklist`,
      { method: 'POST', body: JSON.stringify(body), fetch: fetchFn }
    ),

  deleteCardChecklistItem: (
    workspaceId: string,
    workflowId: string,
    cardId: string,
    itemId: string,
    fetchFn?: FetchLike
  ) =>
    request<{ ok: boolean }>(
      `/workspaces/${workspaceId}/workflows/${workflowId}/cards/${cardId}/checklist/${itemId}`,
      { method: 'DELETE', fetch: fetchFn }
    ),

  updateWorkflow: (
    workspaceId: string,
    workflowId: string,
    body: {
      name?: string;
      description?: string | null;
      workspaceMemberGroupId?: string | null;
      workspaceMemberGroupIds?: string[];
      allowedUserIds?: string[];
      label?: string | null;
      labels?: string[];
      ownerId?: string;
      defaultAssigneeId?: string | null;
      defaultAssigneeIds?: string[];
      urgency?: 'high' | 'medium' | 'low';
      deadlineValue?: number | null;
      deadlineUnit?: 'hours' | 'days';
      reminderBeforeValue?: number | null;
      reminderBeforeUnit?: 'hours' | 'days';
      repeatRule?: 'none' | 'daily' | 'weekly' | 'monthly';
      closureBy?: 'initiator' | 'assignee';
    },
    fetchFn?: FetchLike
  ) =>
    request<{ workflow: ApiWorkflow }>(`/workspaces/${workspaceId}/workflows/${workflowId}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
      fetch: fetchFn
    }),

  deleteWorkflow: (workspaceId: string, workflowId: string, fetchFn?: FetchLike) =>
    request<{ ok: true }>(`/workspaces/${workspaceId}/workflows/${workflowId}`, {
      method: 'DELETE',
      fetch: fetchFn
    }),

  createStage: (
    workspaceId: string,
    workflowId: string,
    body: { name: string; color?: string },
    fetchFn?: FetchLike
  ) =>
    request<{ stage: { id: string } }>(
      `/workspaces/${workspaceId}/workflows/${workflowId}/stages`,
      { method: 'POST', body: JSON.stringify(body), fetch: fetchFn }
    ),

  updateStage: (
    workspaceId: string,
    workflowId: string,
    stageId: string,
    body: {
      name?: string;
      color?: string;
      onReplyNotify?: boolean;
      overdueReminderHours?: number | null;
      nextWorkflowId?: string | null;
    },
    fetchFn?: FetchLike
  ) =>
    request<{ stage: { id: string; name: string; color: string } }>(
      `/workspaces/${workspaceId}/workflows/${workflowId}/stages/${stageId}`,
      { method: 'PATCH', body: JSON.stringify(body), fetch: fetchFn }
    ),

  deleteStage: (
    workspaceId: string,
    workflowId: string,
    stageId: string,
    fetchFn?: FetchLike
  ) =>
    request<{ ok: true }>(
      `/workspaces/${workspaceId}/workflows/${workflowId}/stages/${stageId}`,
      { method: 'DELETE', fetch: fetchFn }
    ),

  reorderStages: (
    workspaceId: string,
    workflowId: string,
    body: { stageIds: string[] },
    fetchFn?: FetchLike
  ) =>
    request<{ stages: ApiWorkflowSetupStage[] }>(
      `/workspaces/${workspaceId}/workflows/${workflowId}/stages/reorder`,
      { method: 'POST', body: JSON.stringify(body), fetch: fetchFn }
    ),

  createChecklistTemplate: (
    workspaceId: string,
    workflowId: string,
    stageId: string,
    body: { label: string; required?: boolean; deadlineHours?: number | null; groupId?: string | null },
    fetchFn?: FetchLike
  ) =>
    request<{ template: { id: string } }>(
      `/workspaces/${workspaceId}/workflows/${workflowId}/stages/${stageId}/templates`,
      { method: 'POST', body: JSON.stringify(body), fetch: fetchFn }
    ),

  updateChecklistTemplate: (
    workspaceId: string,
    workflowId: string,
    stageId: string,
    templateId: string,
    body: { label?: string; required?: boolean; deadlineHours?: number | null },
    fetchFn?: FetchLike
  ) =>
    request<{ template: { id: string; label: string; required: boolean } }>(
      `/workspaces/${workspaceId}/workflows/${workflowId}/stages/${stageId}/templates/${templateId}`,
      { method: 'PATCH', body: JSON.stringify(body), fetch: fetchFn }
    ),

  updateChecklistAction: (
    workspaceId: string,
    workflowId: string,
    stageId: string,
    templateId: string,
    body: {
      kind: 'none' | 'send' | 'followup';
      messageTemplate?: string | null;
      delayMinutes?: number;
      followupIfNoReply?: boolean;
    },
    fetchFn?: FetchLike
  ) =>
    request<{ action: ApiChecklistAction }>(
      `/workspaces/${workspaceId}/workflows/${workflowId}/stages/${stageId}/templates/${templateId}/action`,
      { method: 'PATCH', body: JSON.stringify(body), fetch: fetchFn }
    ),

  deleteChecklistTemplate: (
    workspaceId: string,
    workflowId: string,
    stageId: string,
    templateId: string,
    fetchFn?: FetchLike
  ) =>
    request<{ ok: true }>(
      `/workspaces/${workspaceId}/workflows/${workflowId}/stages/${stageId}/templates/${templateId}`,
      { method: 'DELETE', fetch: fetchFn }
    ),

  moveChecklistTemplateItem: (
    workspaceId: string,
    workflowId: string,
    stageId: string,
    templateId: string,
    body: { groupId: string | null },
    fetchFn?: FetchLike
  ) =>
    request<{ template: { id: string; groupId: string | null; position: number } }>(
      `/workspaces/${workspaceId}/workflows/${workflowId}/stages/${stageId}/templates/${templateId}/group`,
      { method: 'PATCH', body: JSON.stringify(body), fetch: fetchFn }
    ),

  saveChecklistLayout: (
    workspaceId: string,
    workflowId: string,
    stageId: string,
    body: { items: Array<{ id: string; groupId: string | null; position: number }> },
    fetchFn?: FetchLike
  ) =>
    request<{ ok: true }>(
      `/workspaces/${workspaceId}/workflows/${workflowId}/stages/${stageId}/checklist-layout`,
      { method: 'PUT', body: JSON.stringify(body), fetch: fetchFn }
    ),

  createChecklistGroup: (
    workspaceId: string,
    workflowId: string,
    stageId: string,
    body: { name: string; parentId?: string | null; requiresCompletion?: boolean },
    fetchFn?: FetchLike
  ) =>
    request<{ group: ApiChecklistGroup }>(
      `/workspaces/${workspaceId}/workflows/${workflowId}/stages/${stageId}/checklist-groups`,
      { method: 'POST', body: JSON.stringify(body), fetch: fetchFn }
    ),

  updateChecklistGroup: (
    workspaceId: string,
    workflowId: string,
    stageId: string,
    groupId: string,
    body: { name?: string; requiresCompletion?: boolean },
    fetchFn?: FetchLike
  ) =>
    request<{ group: ApiChecklistGroup | null }>(
      `/workspaces/${workspaceId}/workflows/${workflowId}/stages/${stageId}/checklist-groups/${groupId}`,
      { method: 'PATCH', body: JSON.stringify(body), fetch: fetchFn }
    ),

  deleteChecklistGroup: (
    workspaceId: string,
    workflowId: string,
    stageId: string,
    groupId: string,
    mode: 'with_items' | 'move_up',
    fetchFn?: FetchLike
  ) =>
    request<{ ok: true }>(
      `/workspaces/${workspaceId}/workflows/${workflowId}/stages/${stageId}/checklist-groups/${groupId}?mode=${mode}`,
      { method: 'DELETE', fetch: fetchFn }
    ),

  listNotifications: (workspaceId: string, fetchFn?: FetchLike) =>
    request<{ notifications: ApiNotification[]; unread: number }>(
      `/workspaces/${workspaceId}/notifications`,
      { fetch: fetchFn }
    ),

  markNotificationRead: (workspaceId: string, notificationId: string, fetchFn?: FetchLike) =>
    request<{ ok: true }>(`/workspaces/${workspaceId}/notifications/${notificationId}/read`, {
      method: 'PATCH',
      fetch: fetchFn
    }),

  markAllNotificationsRead: (workspaceId: string, fetchFn?: FetchLike) =>
    request<{ ok: true }>(`/workspaces/${workspaceId}/notifications/read-all`, {
      method: 'POST',
      fetch: fetchFn
    }),

  getNotificationSettings: (workspaceId: string, fetchFn?: FetchLike) =>
    request<{ settings: ApiNotificationSettings }>(
      `/workspaces/${workspaceId}/notifications/settings`,
      { fetch: fetchFn }
    ),

  updateNotificationSettings: (
    workspaceId: string,
    body: Partial<ApiNotificationSettings>,
    fetchFn?: FetchLike
  ) =>
    request<{ settings: ApiNotificationSettings }>(
      `/workspaces/${workspaceId}/notifications/settings`,
      { method: 'PUT', body: JSON.stringify(body), fetch: fetchFn }
    ),
  getPushConfig: (workspaceId: string, fetchFn?: FetchLike) =>
    request<{ enabled: boolean; publicKey: string | null }>(
      `/workspaces/${workspaceId}/notifications/push-config`,
      { fetch: fetchFn }
    ),

  savePushSubscription: (
    workspaceId: string,
    body: { endpoint: string; keys: { p256dh: string; auth: string } },
    fetchFn?: FetchLike
  ) =>
    request<{ id: string }>(`/workspaces/${workspaceId}/notifications/push-subscription`, {
      method: 'POST',
      body: JSON.stringify(body),
      fetch: fetchFn
    }),

  removePushSubscription: (workspaceId: string, endpoint: string, fetchFn?: FetchLike) =>
    request<{ ok: true }>(`/workspaces/${workspaceId}/notifications/push-subscription`, {
      method: 'DELETE',
      body: JSON.stringify({ endpoint }),
      fetch: fetchFn
    }),

  /* ------------------------------------------------------------- MCP API keys */

  listApiKeys: (workspaceId: string, fetchFn?: FetchLike) =>
    request<{ keys: ApiMcpApiKey[] }>(`/workspaces/${workspaceId}/api-keys`, {
      fetch: fetchFn
    }),

  createApiKey: (workspaceId: string, input: ApiMcpApiKeyInput, fetchFn?: FetchLike) =>
    request<{ key: ApiMcpApiKeyWithSecret }>(`/workspaces/${workspaceId}/api-keys`, {
      method: 'POST',
      body: JSON.stringify(input),
      fetch: fetchFn
    }),

  updateApiKey: (workspaceId: string, input: ApiMcpApiKeyUpdate, fetchFn?: FetchLike) => {
    const { keyId, ...body } = input;
    return request<{ key: ApiMcpApiKey }>(
      `/workspaces/${workspaceId}/api-keys/${keyId}`,
      { method: 'PATCH', body: JSON.stringify(body), fetch: fetchFn }
    );
  },

  revokeApiKey: (workspaceId: string, keyId: string, fetchFn?: FetchLike) =>
    request<{ ok: true }>(
      `/workspaces/${workspaceId}/api-keys/revoke`,
      { method: 'POST', body: JSON.stringify({ keyId }), fetch: fetchFn }
    ),

  rotateApiKey: (workspaceId: string, keyId: string, fetchFn?: FetchLike) =>
    request<{ key: ApiMcpApiKeyWithSecret }>(
      `/workspaces/${workspaceId}/api-keys/rotate`,
      { method: 'POST', body: JSON.stringify({ keyId }), fetch: fetchFn }
    ),

  getApiKeyPrompt: (workspaceId: string, keyId: string, fetchFn?: FetchLike) =>
    request<{ prompt: string }>(
      `/workspaces/${workspaceId}/api-keys/prompt`,
      { method: 'POST', body: JSON.stringify({ keyId }), fetch: fetchFn }
    ),

  getApiKeyConfig: (workspaceId: string, keyId: string, apiKey?: string, fetchFn?: FetchLike) =>
    request<{ config: ApiMcpConfig }>(
      `/workspaces/${workspaceId}/api-keys/config`,
      { method: 'POST', body: JSON.stringify({ keyId, ...(apiKey ? { apiKey } : {}) }), fetch: fetchFn }
    ),

  exportWajomActions: (workspaceId: string, connectionId: string, fetchFn?: FetchLike) =>
    request<{ export: ApiWajomActionExport }>(
      `/workspaces/${workspaceId}/integrations/wajom/${connectionId}/export`,
      { fetch: fetchFn }
    ),

  listWajomConnections: (workspaceId: string, fetchFn?: FetchLike) =>
    request<{ connections: ApiWajomConnection[] }>(
      `/workspaces/${workspaceId}/integrations/wajom`,
      { fetch: fetchFn }
    ),


  listWajomJobs: (workspaceId: string, connectionId?: string, fetchFn?: FetchLike) =>
    request<{ jobs: ApiWajomJob[] }>(
      `/workspaces/${workspaceId}/integrations/wajom/jobs${connectionId ? `?connectionId=${connectionId}` : ''}`,
      { fetch: fetchFn }
    ),

  createWajomConnection: (
    workspaceId: string,
    body: {
      name: string;
      countryCode?: string;
      sendApiKey?: string | null;
      enabledTools?: string[];
    },
    fetchFn?: FetchLike
  ) =>
    request<{ connection: ApiWajomConnection }>(
      `/workspaces/${workspaceId}/integrations/wajom`,
      { method: 'POST', body: JSON.stringify(body), fetch: fetchFn }
    ),

  updateWajomConnection: (
    workspaceId: string,
    connectionId: string,
    body: {
      name?: string;
      instanceId?: string;
      countryCode?: string;
      sendApiKey?: string | null;
      clearSendApiKey?: boolean;
      enabledTools?: string[];
      enabled?: boolean;
    },
    fetchFn?: FetchLike
  ) =>
    request<{ connection: ApiWajomConnection }>(
      `/workspaces/${workspaceId}/integrations/wajom/${connectionId}`,
      { method: 'PATCH', body: JSON.stringify(body), fetch: fetchFn }
    ),

  revokeWajomConnection: (workspaceId: string, connectionId: string, fetchFn?: FetchLike) =>
    request<{ connection: ApiWajomConnection }>(
      `/workspaces/${workspaceId}/integrations/wajom/${connectionId}/revoke`,
      { method: 'POST', fetch: fetchFn }
    ),


  testWajomConnection: (workspaceId: string, connectionId: string, fetchFn?: FetchLike) =>
    request<{ result: { ok: boolean; checked: boolean; error?: string; message?: string } }>(
      `/workspaces/${workspaceId}/integrations/wajom/${connectionId}/test`,
      { method: 'POST', fetch: fetchFn }
    ),

  testWajomSend: (
    workspaceId: string,
    connectionId: string,
    body: { to: string; message: string },
    fetchFn?: FetchLike
  ) =>
    request<{ ok: true; result: { status: string; providerMessageId: string | null } }>(
      `/workspaces/${workspaceId}/integrations/wajom/${connectionId}/test-send`,
      { method: 'POST', body: JSON.stringify(body), fetch: fetchFn }
    ),

  /* --------------------------------------------------------- admin / billing */

  adminOverview: (fetchFn?: FetchLike) =>
    request<ApiAdminOverview>('/admin/overview', { fetch: fetchFn }),

  adminListWorkspaces: (fetchFn?: FetchLike) =>
    request<{ workspaces: ApiAdminWorkspace[] }>('/admin/workspaces', { fetch: fetchFn }),

  adminListUsers: (fetchFn?: FetchLike) =>
    request<{ users: ApiAdminUser[] }>('/admin/users', { fetch: fetchFn }),

  adminImpersonateUser: (userId: string, fetchFn?: FetchLike) =>
    request<MeResponse>(`/admin/users/${userId}/impersonate`, {
      method: 'POST',
      body: JSON.stringify({ userId }),
      fetch: fetchFn
    }),

  adminListSubscriptions: (fetchFn?: FetchLike) =>
    request<{ subscriptions: ApiAdminSubscription[] }>('/admin/subscriptions', { fetch: fetchFn }),

  adminListPlans: (fetchFn?: FetchLike) =>
    request<{ plans: ApiPlan[] }>('/admin/plans', { fetch: fetchFn }),

  adminCreatePlan: (
    body: {
      slug: string;
      name: string;
      description?: string | null;
      priceCents: number;
      currency?: string;
      interval: 'monthly' | 'yearly';
      seatsLimit: number;
      workflowsLimit: number;
      waMessagesPerMonth: number;
      trialDays?: number;
      sortOrder?: number;
    },
    fetchFn?: FetchLike
  ) =>
    request<{ plan: ApiPlan }>('/admin/plans', {
      method: 'POST',
      body: JSON.stringify(body),
      fetch: fetchFn
    }),

  adminUpdatePlan: (planId: string, body: Partial<ApiPlan>, fetchFn?: FetchLike) =>
    request<{ plan: ApiPlan }>(`/admin/plans/${planId}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
      fetch: fetchFn
    }),

  adminListVouchers: (fetchFn?: FetchLike) =>
    request<{ vouchers: ApiVoucher[] }>('/admin/vouchers', { fetch: fetchFn }),

  adminCreateVoucher: (
    body: {
      code: string;
      type: VoucherType;
      value: number;
      durationCycles?: number | null;
      planId?: string | null;
      maxRedemptions?: number | null;
      maxRedemptionsPerWorkspace?: number;
      expiresAt?: string | null;
      note?: string | null;
    },
    fetchFn?: FetchLike
  ) =>
    request<{ voucher: ApiVoucher }>('/admin/vouchers', {
      method: 'POST',
      body: JSON.stringify(body),
      fetch: fetchFn
    }),

  adminUpdateVoucher: (
    voucherId: string,
    body: Partial<ApiVoucher> & { expiresAt?: string | null },
    fetchFn?: FetchLike
  ) =>
    request<{ voucher: ApiVoucher }>(`/admin/vouchers/${voucherId}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
      fetch: fetchFn
    }),

  adminChangePlan: (workspaceId: string, planId: string, fetchFn?: FetchLike) =>
    request<{ subscription: { id: string; planId: string; status: SubscriptionStatus } }>(
      `/admin/workspaces/${workspaceId}/change-plan`,
      { method: 'POST', body: JSON.stringify({ planId }), fetch: fetchFn }
    ),

  adminExtendTrial: (workspaceId: string, days: number, fetchFn?: FetchLike) =>
    request<{
      subscription: { id: string; status: SubscriptionStatus; trialEndsAt: string | null };
    }>(`/admin/workspaces/${workspaceId}/extend-trial`, {
      method: 'POST',
      body: JSON.stringify({ days }),
      fetch: fetchFn
    }),

  adminSetStatus: (workspaceId: string, status: SubscriptionStatus, fetchFn?: FetchLike) =>
    request<{
      subscription: {
        id: string;
        status: SubscriptionStatus;
        trialEndsAt?: string | null;
        graceEndsAt?: string | null;
      };
    }>(`/admin/workspaces/${workspaceId}/status`, {
      method: 'POST',
      body: JSON.stringify({ status }),
      fetch: fetchFn
    }),

  adminListWorkspaceMembers: (workspaceId: string, fetchFn?: FetchLike) =>
    request<{
      members: Array<{
        id: string;
        email: string;
        name: string;
        role: 'owner' | 'admin' | 'member';
        joinedAt: string;
      }>;
    }>(`/admin/workspaces/${workspaceId}/members`, { fetch: fetchFn }),

  /* --------------------------------------------------------------- Google Sheets */

  listSheetsConnections: (workspaceId: string, fetchFn?: FetchLike) =>
    request<{ connections: ApiSheetsConnection[] }>(
      `/workspaces/${workspaceId}/integrations/google-sheets`,
      { fetch: fetchFn }
    ),

  listSheetsSpreadsheets: (workspaceId: string, connectionId?: string, fetchFn?: FetchLike) =>
    request<{ spreadsheets: ApiSpreadsheetInfo[] }>(
      `/workspaces/${workspaceId}/integrations/google-sheets/spreadsheets${connectionId ? `?connectionId=${connectionId}` : ''}`,
      { fetch: fetchFn }
    ),

  browseSheetsDrive: (workspaceId: string, connectionId: string, parentId?: string, fetchFn?: FetchLike) =>
    request<{ items: ApiDriveItem[] }>(
      `/workspaces/${workspaceId}/integrations/google-sheets/browse?connectionId=${connectionId}${parentId ? `&parentId=${encodeURIComponent(parentId)}` : ''}`,
      { fetch: fetchFn }
    ),

  listSheetsTabs: (workspaceId: string, spreadsheetId: string, connectionId?: string, fetchFn?: FetchLike) =>
    request<{ sheets: ApiSheetTabInfo[] }>(
      `/workspaces/${workspaceId}/integrations/google-sheets/sheets?spreadsheetId=${encodeURIComponent(spreadsheetId)}${connectionId ? `&connectionId=${connectionId}` : ''}`,
      { fetch: fetchFn }
    ),

  getSheetsHeaders: (
    workspaceId: string,
    spreadsheetId: string,
    sheetName: string,
    connectionId?: string,
    fetchFn?: FetchLike
  ) =>
    request<{ headers: string[][] }>(
      `/workspaces/${workspaceId}/integrations/google-sheets/headers?spreadsheetId=${encodeURIComponent(spreadsheetId)}&sheetName=${encodeURIComponent(sheetName)}${connectionId ? `&connectionId=${connectionId}` : ''}`,
      { fetch: fetchFn }
    ),

  createSheetsConnection: (workspaceId: string, input: ApiSheetsConnectionInput, fetchFn?: FetchLike) =>
    request<{ connection: ApiSheetsConnection }>(
      `/workspaces/${workspaceId}/integrations/google-sheets`,
      { method: 'POST', body: JSON.stringify(input), fetch: fetchFn }
    ),

  listSheetsConnectionsForWorkflow: (workspaceId: string, workflowId: string, fetchFn?: FetchLike) =>
    request<{ connections: ApiSheetsConnection[] }>(
      `/workspaces/${workspaceId}/integrations/google-sheets/workflow/${workflowId}`,
      { fetch: fetchFn }
    ),

  configureSheetsConnection: (
    workspaceId: string,
    connectionId: string,
    input: ApiSheetsConfigureInput,
    fetchFn?: FetchLike
  ) =>
    request<{ connection: ApiSheetsConnection }>(
      `/workspaces/${workspaceId}/integrations/google-sheets/${connectionId}/configure`,
      { method: 'PUT', body: JSON.stringify(input), fetch: fetchFn }
    ),

  updateSheetsConnection: (
    workspaceId: string,
    connectionId: string,
    input: ApiSheetsConnectionUpdate,
    fetchFn?: FetchLike
  ) =>
    request<{ connection: ApiSheetsConnection }>(
      `/workspaces/${workspaceId}/integrations/google-sheets/${connectionId}`,
      { method: 'PATCH', body: JSON.stringify(input), fetch: fetchFn }
    ),

  deleteSheetsConnection: (workspaceId: string, connectionId: string, fetchFn?: FetchLike) =>
    request<{ ok: true }>(
      `/workspaces/${workspaceId}/integrations/google-sheets/${connectionId}`,
      { method: 'DELETE', fetch: fetchFn }
    ),

  syncSheetsConnection: (workspaceId: string, connectionId: string, fetchFn?: FetchLike) =>
    request<{ result: { created: number; skipped: number; error?: string } }>(
      `/workspaces/${workspaceId}/integrations/google-sheets/${connectionId}/sync`,
      { method: 'POST', fetch: fetchFn }
    ),

  getOnboardingState: (fetchFn?: FetchLike) =>
    request<{
      state: {
        completedChallenges: string[];
        seenTours: string[];
      };
    }>('/onboarding/state', { fetch: fetchFn }),

  updateOnboardingState: (
    body: {
      completedChallenges?: string[];
      seenTours?: string[];
      completeChallenge?: string;
      markTourSeen?: string;
    },
    fetchFn?: FetchLike
  ) =>
    request<{
      state: {
        completedChallenges: string[];
        seenTours: string[];
      };
    }>('/onboarding/state', {
      method: 'PATCH',
      body: JSON.stringify(body),
      fetch: fetchFn
    }),

  resetOnboardingState: (fetchFn?: FetchLike) =>
    request<{
      state: {
        completedChallenges: string[];
        seenTours: string[];
      };
    }>('/onboarding/reset', {
      method: 'POST',
      fetch: fetchFn
    }),

  listTaskBoards: (workspaceId: string, fetchFn?: FetchLike) =>
    request<{ boards: ApiTaskBoard[] }>(`/workspaces/${workspaceId}/boards`, { fetch: fetchFn }),

  createTaskBoard: (
    workspaceId: string,
    body: { name: string; description?: string | null; label?: string | null; labels?: string[]; workspaceMemberGroupId?: string | null; workspaceMemberGroupIds?: string[]; allowedUserIds?: string[] },
    fetchFn?: FetchLike
  ) =>
    request<{ board: ApiTaskBoard; columns: ApiTaskBoardColumn[] }>(
      `/workspaces/${workspaceId}/boards`,
      { method: 'POST', body: JSON.stringify(body), fetch: fetchFn }
    ),

  getTaskBoard: (workspaceId: string, boardId: string, fetchFn?: FetchLike) =>
    request<{ board: ApiTaskBoard }>(`/workspaces/${workspaceId}/boards/${boardId}`, {
      fetch: fetchFn
    }),

  updateTaskBoard: (
    workspaceId: string,
    boardId: string,
    body: { name?: string; description?: string | null; label?: string | null; labels?: string[]; workspaceMemberGroupId?: string | null; workspaceMemberGroupIds?: string[]; allowedUserIds?: string[] },
    fetchFn?: FetchLike
  ) =>
    request<{ board: ApiTaskBoard }>(`/workspaces/${workspaceId}/boards/${boardId}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
      fetch: fetchFn
    }),

  deleteTaskBoard: (workspaceId: string, boardId: string, fetchFn?: FetchLike) =>
    request<{ ok: true }>(`/workspaces/${workspaceId}/boards/${boardId}`, {
      method: 'DELETE',
      fetch: fetchFn
    }),

  getTaskBoardView: (workspaceId: string, boardId: string, fetchFn?: FetchLike) =>
    request<{ board: { columns: ApiTaskBoardColumn[] } }>(
      `/workspaces/${workspaceId}/boards/${boardId}/board`,
      { fetch: fetchFn }
    ),

  listTaskLabels: (workspaceId: string, boardId: string, fetchFn?: FetchLike) =>
    request<{ labels: ApiTaskLabel[] }>(
      `/workspaces/${workspaceId}/boards/${boardId}/labels`,
      { fetch: fetchFn }
    ),

  createTaskLabel: (
    workspaceId: string,
    boardId: string,
    body: { name: string; color?: string },
    fetchFn?: FetchLike
  ) =>
    request<{ label: ApiTaskLabel }>(
      `/workspaces/${workspaceId}/boards/${boardId}/labels`,
      { method: 'POST', body: JSON.stringify(body), fetch: fetchFn }
    ),

  updateTaskLabel: (
    workspaceId: string,
    boardId: string,
    labelId: string,
    body: { name?: string; color?: string },
    fetchFn?: FetchLike
  ) =>
    request<{ label: ApiTaskLabel }>(
      `/workspaces/${workspaceId}/boards/${boardId}/labels/${labelId}`,
      { method: 'PATCH', body: JSON.stringify(body), fetch: fetchFn }
    ),

  deleteTaskLabel: (
    workspaceId: string,
    boardId: string,
    labelId: string,
    fetchFn?: FetchLike
  ) =>
    request<{ ok: true }>(
      `/workspaces/${workspaceId}/boards/${boardId}/labels/${labelId}`,
      { method: 'DELETE', fetch: fetchFn }
    ),

  createTaskColumn: (
    workspaceId: string,
    boardId: string,
    body: { name: string; color?: string },
    fetchFn?: FetchLike
  ) =>
    request<{ column: Pick<ApiTaskBoardColumn, 'id' | 'name' | 'color' | 'position'> }>(
      `/workspaces/${workspaceId}/boards/${boardId}/columns`,
      { method: 'POST', body: JSON.stringify(body), fetch: fetchFn }
    ),

  updateTaskColumn: (
    workspaceId: string,
    boardId: string,
    columnId: string,
    body: { name?: string; color?: string },
    fetchFn?: FetchLike
  ) =>
    request<{ column: Pick<ApiTaskBoardColumn, 'id' | 'name' | 'color' | 'position'> }>(
      `/workspaces/${workspaceId}/boards/${boardId}/columns/${columnId}`,
      { method: 'PATCH', body: JSON.stringify(body), fetch: fetchFn }
    ),

  deleteTaskColumn: (workspaceId: string, boardId: string, columnId: string, fetchFn?: FetchLike) =>
    request<{ ok: true }>(`/workspaces/${workspaceId}/boards/${boardId}/columns/${columnId}`, {
      method: 'DELETE',
      fetch: fetchFn
    }),

  reorderTaskColumns: (
    workspaceId: string,
    boardId: string,
    body: { columnIds: string[] },
    fetchFn?: FetchLike
  ) =>
    request<{ columns: Array<Pick<ApiTaskBoardColumn, 'id' | 'name' | 'color' | 'position'>> }>(
      `/workspaces/${workspaceId}/boards/${boardId}/columns/reorder`,
      { method: 'POST', body: JSON.stringify(body), fetch: fetchFn }
    ),

  createTask: (
    workspaceId: string,
    boardId: string,
    body: {
      columnId?: string;
      title: string;
      description?: string | null;
      priority?: ApiTaskPriority;
      labels?: string[];
      assigneeId?: string | null;
      startAt?: string | null;
      dueAt?: string | null;
      recurrence?: ApiTaskRecurrence;
      recurrenceDays?: number[];
    },
    fetchFn?: FetchLike
  ) =>
    request<{ task: ApiTaskDetail }>(`/workspaces/${workspaceId}/boards/${boardId}/tasks`, {
      method: 'POST',
      body: JSON.stringify(body),
      fetch: fetchFn
    }),

  getTaskDetail: (
    workspaceId: string,
    boardId: string,
    taskId: string,
    fetchFn?: FetchLike,
    options?: { commentsLimit?: number }
  ) => {
    const query =
      options?.commentsLimit !== undefined ? `?commentsLimit=${options.commentsLimit}` : '';
    return request<{ task: ApiTaskDetail & { comments: ApiTaskComment[]; attachments: ApiTaskAttachment[] } }>(
      `/workspaces/${workspaceId}/boards/${boardId}/tasks/${taskId}${query}`,
      { fetch: fetchFn }
    );
  },

  updateTask: (
    workspaceId: string,
    boardId: string,
    taskId: string,
    body: {
      title?: string;
      description?: string | null;
      priority?: ApiTaskPriority;
      labels?: string[];
      assigneeId?: string | null;
      startAt?: string | null;
      dueAt?: string | null;
      recurrence?: ApiTaskRecurrence;
      recurrenceDays?: number[];
    },
    fetchFn?: FetchLike
  ) =>
    request<{ task: ApiTaskDetail }>(
      `/workspaces/${workspaceId}/boards/${boardId}/tasks/${taskId}`,
      { method: 'PATCH', body: JSON.stringify(body), fetch: fetchFn }
    ),
  completeTask: (
    workspaceId: string,
    boardId: string,
    taskId: string,
    body: { completed: boolean },
    fetchFn?: FetchLike
  ) =>
    request<{ task: ApiTaskDetail }>(
      `/workspaces/${workspaceId}/boards/${boardId}/tasks/${taskId}/complete`,
      { method: 'POST', body: JSON.stringify(body), fetch: fetchFn }
    ),

  deleteTask: (workspaceId: string, boardId: string, taskId: string, fetchFn?: FetchLike) =>
    request<{ ok: true }>(`/workspaces/${workspaceId}/boards/${boardId}/tasks/${taskId}`, {
      method: 'DELETE',
      fetch: fetchFn
    }),

  moveTask: (
    workspaceId: string,
    boardId: string,
    taskId: string,
    body: { columnId: string; position?: number },
    fetchFn?: FetchLike
  ) =>
    request<{ task: ApiTaskDetail }>(
      `/workspaces/${workspaceId}/boards/${boardId}/tasks/${taskId}/move`,
      { method: 'POST', body: JSON.stringify(body), fetch: fetchFn }
    ),

  listTaskComments: (workspaceId: string, boardId: string, taskId: string, fetchFn?: FetchLike) =>
    request<{ comments: ApiTaskComment[] }>(
      `/workspaces/${workspaceId}/boards/${boardId}/tasks/${taskId}/comments`,
      { fetch: fetchFn }
    ),

  createTaskComment: (
    workspaceId: string,
    boardId: string,
    taskId: string,
    body: { content: string; mentionedUserIds?: string[] },
    fetchFn?: FetchLike
  ) =>
    request<{ comment: ApiTaskComment }>(
      `/workspaces/${workspaceId}/boards/${boardId}/tasks/${taskId}/comments`,
      { method: 'POST', body: JSON.stringify(body), fetch: fetchFn }
    ),
  updateTaskComment: (
    workspaceId: string,
    boardId: string,
    taskId: string,
    commentId: string,
    body: { content: string },
    fetchFn?: FetchLike
  ) =>
    request<{ comment: ApiTaskComment }>(
      `/workspaces/${workspaceId}/boards/${boardId}/tasks/${taskId}/comments/${commentId}`,
      { method: 'PATCH', body: JSON.stringify(body), fetch: fetchFn }
    ),

  deleteTaskComment: (
    workspaceId: string,
    boardId: string,
    taskId: string,
    commentId: string,
    fetchFn?: FetchLike
  ) =>
    request<{ ok: true }>(
      `/workspaces/${workspaceId}/boards/${boardId}/tasks/${taskId}/comments/${commentId}`,
      { method: 'DELETE', fetch: fetchFn }
    ),

  listTaskAttachments: (workspaceId: string, boardId: string, taskId: string, fetchFn?: FetchLike) =>
    request<{ attachments: ApiTaskAttachment[] }>(
      `/workspaces/${workspaceId}/boards/${boardId}/tasks/${taskId}/attachments`,
      { fetch: fetchFn }
    ),

  uploadTaskAttachment: (
    workspaceId: string,
    boardId: string,
    taskId: string,
    file: File,
    fetchFn?: FetchLike
  ) => {
    const formData = new FormData();
    formData.append('file', file);
    return request<{ attachment: ApiTaskAttachment }>(
      `/workspaces/${workspaceId}/boards/${boardId}/tasks/${taskId}/attachments`,
      { method: 'POST', body: formData, fetch: fetchFn }
    );
  },
  uploadTaskDescriptionImage: (
    workspaceId: string,
    boardId: string,
    taskId: string,
    file: File,
    fetchFn?: FetchLike
  ) => {
    const formData = new FormData();
    formData.append('file', file);
    return request<{ filePath: string }>(
      `/workspaces/${workspaceId}/boards/${boardId}/tasks/${taskId}/description-images`,
      { method: 'POST', body: formData, fetch: fetchFn }
    );
  },

  createTaskLinkAttachment: (
    workspaceId: string,
    boardId: string,
    taskId: string,
    body: { url: string; displayText?: string },
    fetchFn?: FetchLike
  ) =>
    request<{ attachment: ApiTaskAttachment }>(
      `/workspaces/${workspaceId}/boards/${boardId}/tasks/${taskId}/attachments/link`,
      { method: 'POST', body: JSON.stringify(body), fetch: fetchFn }
    ),

  deleteTaskAttachment: (
    workspaceId: string,
    boardId: string,
    taskId: string,
    attachmentId: string,
    fetchFn?: FetchLike
  ) =>
    request<{ ok: true }>(
      `/workspaces/${workspaceId}/boards/${boardId}/tasks/${taskId}/attachments/${attachmentId}`,
      { method: 'DELETE', fetch: fetchFn }
    ),

  listTaskBoardActivity: (
    workspaceId: string,
    boardId: string,
    limit?: number,
    fetchFn?: FetchLike,
    taskId?: string
  ) => {
    const query = [
      limit !== undefined ? `limit=${limit}` : '',
      taskId ? `taskId=${encodeURIComponent(taskId)}` : ''
    ]
      .filter((value) => value.length > 0)
      .join('&');
    return request<{ activity: ApiTaskActivity[] }>(
      `/workspaces/${workspaceId}/boards/${boardId}/activity${query ? `?${query}` : ''}`,
      { fetch: fetchFn }
    );
  }
};
