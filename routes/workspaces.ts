import { Elysia } from 'elysia';
import * as workspaces from '@handlers/workspaces';
import * as apiKeys from '@handlers/api-keys';
import { createRequireAuth } from '@middlewares';
import { resolveWorkspaceMember } from '@middlewares/workspace';
import {
  WorkspaceIdParam,
  WorkspaceMemberParam,
  WorkspaceMemberGroupParam,
  UpdateWorkspaceSchema,
  UpdateMemberRoleSchema,
  CreateInviteSchema,
  CreateWorkspaceSchema,
  AcceptInviteSchema,
  InviteTokenParam,
  InviteIdParam,
  CreateWorkspaceMemberGroupSchema,
  UpdateWorkspaceMemberGroupSchema,
  CreateApiKeySchema,
  ApiKeyParam,
  UpdateApiKeySchema,
  RevokeApiKeySchema,
  ApiKeyConfigSchema
} from '@validators';

export const createWorkspacesRoutes = () => {
  const workspaceMemberGuard = new Elysia()
    .derive({ as: 'scoped' }, async ({ cookie, params, request }) =>
      resolveWorkspaceMember(cookie, params.workspaceId, request)
    )
    .onBeforeHandle({ as: 'scoped' }, (ctx) => {
      const { workspace, membership, set } = ctx as typeof ctx & {
        workspace: unknown;
        membership: unknown;
      };
      if (!workspace || !membership) {
        set.status = 403;
        return { error: 'Forbidden' };
      }
    });

  return new Elysia({ prefix: '/workspaces' })
    // Public — invite links must work before the recipient logs in.
    .get('/invites/:token', workspaces.showInvite, { params: InviteTokenParam })
    .use(createRequireAuth())
    .get('/', workspaces.list)
    .post('/', workspaces.create, { body: CreateWorkspaceSchema })
    .get('/my-invites', workspaces.myInvites)
    .post('/invites/accept', workspaces.acceptInvite, { body: AcceptInviteSchema })
    .group('/:workspaceId', (app) =>
      app
        .use(workspaceMemberGuard)
        .get('/', workspaces.show, { params: WorkspaceIdParam })
        .patch('/', workspaces.update, { params: WorkspaceIdParam, body: UpdateWorkspaceSchema })
        .post('/switch', workspaces.switchActive, { params: WorkspaceIdParam })
        .get('/members', workspaces.members, { params: WorkspaceIdParam })
        .get('/groups', workspaces.groups, { params: WorkspaceIdParam })
        .get('/member-groups', workspaces.groups, { params: WorkspaceIdParam })
        .post('/groups', workspaces.createGroup, {
          params: WorkspaceIdParam,
          body: CreateWorkspaceMemberGroupSchema
        })
        .post('/member-groups', workspaces.createGroup, {
          params: WorkspaceIdParam,
          body: CreateWorkspaceMemberGroupSchema
        })
        .patch('/groups/:groupId', workspaces.updateGroup, {
          params: WorkspaceMemberGroupParam,
          body: UpdateWorkspaceMemberGroupSchema
        })
        .patch('/member-groups/:groupId', workspaces.updateGroup, {
          params: WorkspaceMemberGroupParam,
          body: UpdateWorkspaceMemberGroupSchema
        })
        .delete('/groups/:groupId', workspaces.deleteGroup, { params: WorkspaceMemberGroupParam })
        .delete('/member-groups/:groupId', workspaces.deleteGroup, { params: WorkspaceMemberGroupParam })
        .delete('/members/:userId', workspaces.removeMember, { params: WorkspaceMemberParam })
        .patch('/members/:userId/role', workspaces.updateMemberRole, {
          params: WorkspaceMemberParam,
          body: UpdateMemberRoleSchema
        })
        .get('/invites', workspaces.invites, { params: WorkspaceIdParam })
        .post('/invites', workspaces.createInvite, {
          params: WorkspaceIdParam,
          body: CreateInviteSchema
        })
        .delete('/invites/:inviteId', workspaces.deleteInviteHandler, { params: InviteIdParam })
        .post('/invites/:inviteId/resend', workspaces.resendInviteHandler, { params: InviteIdParam })
        // MCP API keys — owner only (guard inside handlers).
        .get('/api-keys', apiKeys.listApiKeys, { params: WorkspaceIdParam })
        .post('/api-keys', apiKeys.createApiKeyHandler, {
          params: WorkspaceIdParam,
          body: CreateApiKeySchema
        })
        .patch('/api-keys/:keyId', apiKeys.updateApiKeyHandler, {
          params: ApiKeyParam,
          body: UpdateApiKeySchema
        })
        .post('/api-keys/revoke', apiKeys.revokeApiKeyHandler, {
          params: WorkspaceIdParam,
          body: RevokeApiKeySchema
        })
        .post('/api-keys/rotate', apiKeys.rotateApiKeyHandler, {
          params: WorkspaceIdParam,
          body: RevokeApiKeySchema
        })
        .post('/api-keys/prompt', apiKeys.getApiKeyPromptHandler, {
          params: WorkspaceIdParam,
          body: RevokeApiKeySchema
        })
        .post('/api-keys/config', apiKeys.getApiKeyConfigHandler, {
          params: WorkspaceIdParam,
          body: ApiKeyConfigSchema
        })
    );
};
