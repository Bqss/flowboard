import { Elysia } from 'elysia';
import type { Ctx } from '@core';
import * as users from '@handlers/users';
import { createRequireAuth } from '@middlewares';
import { UserIdParam, UpdateUserSchema } from '@validators';

type Caller = Pick<Ctx, 'user' | 'set'>;

const platformAdminOnly = ({ user, set }: Caller) => {
  if (user?.platformAdmin) return;
  set.status = 403;
  return { error: 'Platform admin access required' };
};

const selfOrPlatformAdmin = ({ user, params, set }: Caller & { params: { id: string } }) => {
  if (user && (user.id === params.id.toLowerCase() || user.platformAdmin)) return;
  set.status = 403;
  return { error: 'Forbidden' };
};

/**
 * Users route table. Everyone signed in can read and edit their own profile;
 * the rest is for platform admins. People in a workspace come from
 * `/workspaces/:workspaceId/members`.
 */
export const createUsersRoutes = () =>
  new Elysia({ prefix: '/users' })
    .use(createRequireAuth())
    .get('/', users.list, { beforeHandle: platformAdminOnly })
    .get('/:id', users.show, { params: UserIdParam, beforeHandle: selfOrPlatformAdmin })
    .patch('/:id', users.update, {
      params: UserIdParam,
      body: UpdateUserSchema,
      beforeHandle: selfOrPlatformAdmin
    })
    .delete('/:id', users.remove, { params: UserIdParam, beforeHandle: platformAdminOnly });
