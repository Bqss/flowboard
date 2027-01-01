import { Elysia } from 'elysia';
import * as mcp from '@handlers/mcp';
import { createRequireAuth } from '@middlewares';
import { McpAuthorizeParams, McpConnectionParam, McpDecisionSchema } from '@validators';

/** What the consent page and the "Connect AI" settings page need. The MCP endpoint itself is `/mcp`. */
export const createMcpRoutes = () =>
  new Elysia({ prefix: '/mcp' })
    .use(createRequireAuth())
    .get('/authorize', mcp.checkAuthorize, { query: McpAuthorizeParams })
    .post('/authorize', mcp.decideAuthorize, { body: McpDecisionSchema })
    .get('/connections', mcp.listConnections)
    .delete('/connections/:connectionId', mcp.removeConnection, { params: McpConnectionParam });
