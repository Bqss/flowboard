import { boardTools } from './boards';
import { chatTools } from './chat';
import type { ToolDefinition } from './define';
import { integrationTools } from './integrations';
import { workflowTools } from './workflows';
import { workspaceTools } from './workspaces';

export const mcpTools: ToolDefinition[] = [
  ...workspaceTools,
  ...boardTools,
  ...workflowTools,
  ...chatTools,
  ...integrationTools
];
