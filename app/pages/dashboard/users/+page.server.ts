import { redirect } from '@sveltejs/kit';
import { api } from '$lib/api/client';
import type { PageServerLoad } from './$types';

/** Managing accounts is for platform admins. */
export const load: PageServerLoad = async ({ fetch, parent }) => {
  const { user } = await parent();
  if (!user?.platformAdmin) throw redirect(302, '/dashboard');
  return api.listUsers(fetch);
};
