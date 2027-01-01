import { z } from 'zod';
import { id, ids, text, workspaceId, type ToolDefinition } from './define';

const groupId = () => id('Member group id from list_member_groups.');

export const workspaceTools: ToolDefinition[] = [
  {
    name: 'get_my_profile',
    title: 'My profile',
    description: 'The signed-in person: id, name, email, phone and active workspace. Use the id as assigneeId for "me".',
    effect: 'read',
    input: {},
    call: 'GET /auth/me',
    shape: ({ user, workspace }) => ({ user, activeWorkspace: workspace })
  },
  {
    name: 'list_workspaces',
    title: 'List workspaces',
    description: 'Workspaces the person belongs to, with their role (owner, admin or member). Start here: nearly every tool needs a workspaceId.',
    effect: 'read',
    input: {},
    call: 'GET /workspaces'
  },
  {
    name: 'create_workspace',
    title: 'Create workspace',
    description: 'Create a new workspace owned by the person.',
    effect: 'write',
    input: { name: text(120) },
    call: 'POST /workspaces'
  },
  {
    name: 'rename_workspace',
    title: 'Rename workspace',
    description: 'Rename a workspace. Owner only.',
    effect: 'write',
    input: { workspaceId: workspaceId(), name: text(120) },
    call: 'PATCH /workspaces/:workspaceId'
  },
  {
    name: 'set_active_workspace',
    title: 'Set active workspace',
    description: 'Change which workspace ActJom opens for the person in the app. Not needed for the other tools.',
    effect: 'write',
    input: { workspaceId: workspaceId() },
    call: 'POST /workspaces/:workspaceId/switch'
  },
  {
    name: 'list_members',
    title: 'List members',
    description: 'Members of a workspace with user id, name, email and role. Use it to turn a name into a user id.',
    effect: 'read',
    input: { workspaceId: workspaceId() },
    call: 'GET /workspaces/:workspaceId/members'
  },
  {
    name: 'change_member_role',
    title: 'Change member role',
    description: 'Make a member an admin, or an admin a member. Owner only.',
    effect: 'write',
    input: {
      workspaceId: workspaceId(),
      userId: id('User id from list_members.'),
      role: z.enum(['admin', 'member'])
    },
    call: 'PATCH /workspaces/:workspaceId/members/:userId/role'
  },
  {
    name: 'remove_member',
    title: 'Remove member',
    description: 'Remove someone from a workspace. They lose access at once. Owner or admin; admins can only remove members.',
    effect: 'delete',
    input: { workspaceId: workspaceId(), userId: id('User id from list_members.') },
    call: 'DELETE /workspaces/:workspaceId/members/:userId'
  },
  {
    name: 'list_member_groups',
    title: 'List member groups',
    description: 'Member groups (divisions) with their members. Groups decide who sees a workflow or board. Members see only their own groups.',
    effect: 'read',
    input: { workspaceId: workspaceId() },
    call: 'GET /workspaces/:workspaceId/groups'
  },
  {
    name: 'create_member_group',
    title: 'Create member group',
    description: 'Create a member group. Owner only.',
    effect: 'write',
    input: { workspaceId: workspaceId(), name: text(120), memberIds: ids('User ids from list_members.') },
    people: ['memberIds'],
    call: 'POST /workspaces/:workspaceId/groups'
  },
  {
    name: 'update_member_group',
    title: 'Update member group',
    description: 'Rename a member group or replace its members (memberIds is the full new list). Owner only.',
    effect: 'write',
    input: {
      workspaceId: workspaceId(),
      groupId: groupId(),
      name: text(120).optional(),
      memberIds: ids('The complete new member list.').optional()
    },
    people: ['memberIds'],
    call: 'PATCH /workspaces/:workspaceId/groups/:groupId'
  },
  {
    name: 'delete_member_group',
    title: 'Delete member group',
    description: 'Delete a member group. Owner only. Its members stay in the workspace.',
    effect: 'delete',
    input: { workspaceId: workspaceId(), groupId: groupId() },
    call: 'DELETE /workspaces/:workspaceId/groups/:groupId'
  },
  {
    name: 'list_invites',
    title: 'List invites',
    description: 'Invitations to a workspace that are still open. Owner or admin.',
    effect: 'read',
    input: { workspaceId: workspaceId() },
    call: 'GET /workspaces/:workspaceId/invites'
  },
  {
    name: 'invite_member',
    title: 'Invite member',
    description: 'Invite someone to a workspace by email. ActJom emails them a link. Owner or admin.',
    effect: 'email',
    input: { workspaceId: workspaceId(), email: z.email() },
    call: 'POST /workspaces/:workspaceId/invites'
  },
  {
    name: 'resend_invite',
    title: 'Resend invite',
    description: 'Email an open invitation again and extend it by 7 days. Owner or admin.',
    effect: 'email',
    input: { workspaceId: workspaceId(), inviteId: id('Invite id from list_invites.') },
    call: 'POST /workspaces/:workspaceId/invites/:inviteId/resend'
  },
  {
    name: 'cancel_invite',
    title: 'Cancel invite',
    description: 'Cancel an open invitation; its link stops working. Owner or admin.',
    effect: 'delete',
    input: { workspaceId: workspaceId(), inviteId: id('Invite id from list_invites.') },
    call: 'DELETE /workspaces/:workspaceId/invites/:inviteId'
  },
  {
    name: 'list_my_invites',
    title: 'My invitations',
    description: 'Workspaces that invited the signed-in person and wait for an answer.',
    effect: 'read',
    input: {},
    call: 'GET /workspaces/my-invites'
  },
  {
    name: 'accept_invite',
    title: 'Accept invitation',
    description: 'Join a workspace with the token from list_my_invites.',
    effect: 'write',
    input: { token: text(200, 'Token from list_my_invites.') },
    call: 'POST /workspaces/invites/accept'
  },
  {
    name: 'list_notifications',
    title: 'List notifications',
    description: "The person's notifications in a workspace, newest first, with the unread count.",
    effect: 'read',
    input: { workspaceId: workspaceId() },
    call: 'GET /workspaces/:workspaceId/notifications'
  },
  {
    name: 'mark_notification_read',
    title: 'Mark notification read',
    description: 'Mark one notification as read.',
    effect: 'write',
    input: { workspaceId: workspaceId(), notificationId: id('Notification id from list_notifications.') },
    call: 'PATCH /workspaces/:workspaceId/notifications/:notificationId/read'
  },
  {
    name: 'mark_all_notifications_read',
    title: 'Mark all notifications read',
    description: "Mark all of the person's notifications in a workspace as read.",
    effect: 'write',
    input: { workspaceId: workspaceId() },
    call: 'POST /workspaces/:workspaceId/notifications/read-all'
  },
  {
    name: 'get_notification_settings',
    title: 'Notification settings',
    description: 'Which events notify the person in the app and by email.',
    effect: 'read',
    input: { workspaceId: workspaceId() },
    call: 'GET /workspaces/:workspaceId/notifications/settings'
  },
  {
    name: 'update_notification_settings',
    title: 'Update notification settings',
    description: 'Turn notification types on or off for the person. Only the fields given change.',
    effect: 'write',
    input: {
      workspaceId: workspaceId(),
      waFailed: z.boolean().optional(),
      customerReplied: z.boolean().optional(),
      cardOverdue: z.boolean().optional(),
      handover: z.boolean().optional(),
      emailWaFailed: z.boolean().optional(),
      emailCustomerReplied: z.boolean().optional(),
      emailCardOverdue: z.boolean().optional(),
      emailHandover: z.boolean().optional(),
      emailDigest: z.boolean().optional(),
      soundEnabled: z.boolean().optional()
    },
    call: 'PUT /workspaces/:workspaceId/notifications/settings'
  }
];
