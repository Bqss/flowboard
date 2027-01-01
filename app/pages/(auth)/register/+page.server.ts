import { redirect } from '@sveltejs/kit';
import { safeRedirect } from '$lib/safe-redirect.js';
import type { PageServerLoad } from './$types';

/** Already signed in? Skip the form. */
export const load: PageServerLoad = async ({ parent, url }) => {
  const { user } = await parent();
  const redirectTo = safeRedirect(url.searchParams.get('redirect'));
  const email = url.searchParams.get('email') || '';
  if (user) throw redirect(302, redirectTo);
  return { redirectTo, email };
};
