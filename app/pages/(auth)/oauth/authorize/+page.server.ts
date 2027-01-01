import { redirect } from '@sveltejs/kit';
import { api } from '$lib/api/client';
import type { PageServerLoad } from './$types';

/** Where ChatGPT, Claude and other MCP apps send people to sign in and say yes or no. */
export const load: PageServerLoad = async ({ parent, url, fetch, setHeaders }) => {
  setHeaders({
    'x-frame-options': 'DENY',
    'content-security-policy': "frame-ancestors 'none'",
    'cache-control': 'no-store'
  });

  const { user } = await parent();
  const returnPath = `${url.pathname}${url.search}`;
  if (!user) throw redirect(302, `/login?redirect=${encodeURIComponent(returnPath)}`);

  const params = Object.fromEntries(url.searchParams);
  const check = await api.checkMcpAuthorize(params, fetch);
  if (check.kind === 'redirect') throw redirect(302, check.redirectTo);
  return { check, params, returnPath };
};
