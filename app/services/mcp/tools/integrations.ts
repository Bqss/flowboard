import { z } from 'zod';
import { id, text, workspaceId, type ApiCall, type ToolArgs, type ToolDefinition } from './define';

const OWNER = 'Workspace owner only.';
const WHATSAPP = '/workspaces/:workspaceId/integrations/wajom';
const SHEETS = '/workspaces/:workspaceId/integrations/google-sheets';

const whatsappId = () => id('Connection id from list_whatsapp_connections.');
const sheetsId = () => id('Connection id from list_sheets_connections.');
const spreadsheetId = () => text(200, 'Spreadsheet id from list_spreadsheets.');
const sheetName = () => text(100, 'Tab name from list_sheet_tabs.');
const columns = () =>
  z
    .object({
      name: z.int().min(0),
      wa: z.int().min(0),
      product: z.int().min(0).nullable().optional(),
      tag: z.int().min(0).nullable().optional()
    })
    .describe('Column numbers from get_sheet_headers, the first column is 0.');

/** The API stores the workflow id as it is given, so make sure it belongs here. */
const checkWorkflow = async (args: ToolArgs, api: ApiCall) => {
  if (args.workflowId) await api('GET', `/workspaces/${args.workspaceId}/workflows/${args.workflowId}`);
};

export const integrationTools: ToolDefinition[] = [
  {
    name: 'list_whatsapp_connections',
    title: 'List WhatsApp connections',
    description: `WhatsApp (Wajom) connections of a workspace. New ones are connected in ActJom under Settings, Integrations, because they need a secret key. ${OWNER}`,
    effect: 'read',
    input: { workspaceId: workspaceId() },
    call: `GET ${WHATSAPP}`
  },
  {
    name: 'check_whatsapp_connection',
    title: 'Check WhatsApp connection',
    description: `Check whether a WhatsApp connection works. Sends nothing. ${OWNER}`,
    effect: 'read',
    input: { workspaceId: workspaceId(), connectionId: whatsappId() },
    call: `POST ${WHATSAPP}/:connectionId/test`
  },
  {
    name: 'update_whatsapp_connection',
    title: 'Update WhatsApp connection',
    description: `Rename a WhatsApp connection or switch it on or off. While it is on, queued customer messages are sent through it, so confirm before switching it on. ${OWNER}`,
    effect: 'whatsapp',
    input: {
      workspaceId: workspaceId(),
      connectionId: whatsappId(),
      name: text(120).optional(),
      enabled: z.boolean().optional()
    },
    call: `PATCH ${WHATSAPP}/:connectionId`
  },
  {
    name: 'disconnect_whatsapp',
    title: 'Disconnect WhatsApp',
    description: `End a WhatsApp connection for good. Customer messages stop until a new one is connected in ActJom. ${OWNER}`,
    effect: 'delete',
    input: { workspaceId: workspaceId(), connectionId: whatsappId() },
    call: `POST ${WHATSAPP}/:connectionId/revoke`
  },
  {
    name: 'list_whatsapp_messages',
    title: 'List WhatsApp messages',
    description: `Queued, sent and failed WhatsApp messages to customers, with their status and error. ${OWNER}`,
    effect: 'read',
    input: {
      workspaceId: workspaceId(),
      connectionId: whatsappId().optional()
    },
    call: `GET ${WHATSAPP}/jobs`,
    query: ['connectionId']
  },
  {
    name: 'send_whatsapp_test_message',
    title: 'Send WhatsApp test message',
    description: `Sends a real WhatsApp message right away to the number given. Show the person the number and the text and get their yes first. ${OWNER}`,
    effect: 'whatsapp',
    input: {
      workspaceId: workspaceId(),
      connectionId: whatsappId(),
      to: z.string().min(8).max(24).describe('WhatsApp number with country code, e.g. 6281234567890.'),
      message: text(2000)
    },
    call: `POST ${WHATSAPP}/:connectionId/test-send`
  },
  {
    name: 'list_sheets_connections',
    title: 'List Google Sheets connections',
    description: `Google Sheets connections that turn sheet rows into customer cards. A Google account is connected in ActJom under Settings, Integrations. ${OWNER}`,
    effect: 'read',
    input: { workspaceId: workspaceId() },
    call: `GET ${SHEETS}`
  },
  {
    name: 'list_spreadsheets',
    title: 'List spreadsheets',
    description: `Spreadsheets in the Google account of a connection. ${OWNER}`,
    effect: 'read',
    input: { workspaceId: workspaceId(), connectionId: sheetsId() },
    call: `GET ${SHEETS}/spreadsheets`,
    query: ['connectionId']
  },
  {
    name: 'list_sheet_tabs',
    title: 'List sheet tabs',
    description: `Tabs of a spreadsheet. ${OWNER}`,
    effect: 'read',
    input: { workspaceId: workspaceId(), connectionId: sheetsId(), spreadsheetId: spreadsheetId() },
    call: `GET ${SHEETS}/sheets`,
    query: ['connectionId', 'spreadsheetId']
  },
  {
    name: 'get_sheet_headers',
    title: 'Read sheet headers',
    description: `Column headers of a spreadsheet tab, to choose the columns for a connection. ${OWNER}`,
    effect: 'read',
    input: {
      workspaceId: workspaceId(),
      connectionId: sheetsId(),
      spreadsheetId: spreadsheetId(),
      sheetName: sheetName()
    },
    call: `GET ${SHEETS}/headers`,
    query: ['connectionId', 'spreadsheetId', 'sheetName']
  },
  {
    name: 'configure_sheets_connection',
    title: 'Set up Google Sheets connection',
    description: `Choose the workflow, spreadsheet, tab and columns of a connection. From then on ActJom turns new rows into customer cards by itself, and that can send WhatsApp messages to those customers. Confirm with the person first. ${OWNER}`,
    effect: 'whatsapp',
    input: {
      workspaceId: workspaceId(),
      connectionId: sheetsId(),
      workflowId: id('Workflow id from list_workflows.'),
      spreadsheetId: spreadsheetId(),
      spreadsheetName: text(200),
      sheetName: sheetName(),
      columnMapping: columns(),
      headerRowCount: z.int().min(1).max(10).optional()
    },
    check: checkWorkflow,
    call: `PUT ${SHEETS}/:connectionId/configure`
  },
  {
    name: 'update_sheets_connection',
    title: 'Update Google Sheets connection',
    description: `Rename a Google Sheets connection or switch its automatic sync on or off. While it is on, new rows become customer cards, which can send WhatsApp messages. ${OWNER}`,
    effect: 'whatsapp',
    input: {
      workspaceId: workspaceId(),
      connectionId: sheetsId(),
      name: text(120).optional(),
      enabled: z.boolean().optional()
    },
    call: `PATCH ${SHEETS}/:connectionId`
  },
  {
    name: 'sync_sheets_connection',
    title: 'Sync Google Sheets now',
    description: `Turn the new rows of the sheet into customer cards now. That can send WhatsApp messages to those customers. Confirm with the person first. ${OWNER}`,
    effect: 'whatsapp',
    input: { workspaceId: workspaceId(), connectionId: sheetsId() },
    call: `POST ${SHEETS}/:connectionId/sync`
  },
  {
    name: 'delete_sheets_connection',
    title: 'Delete Google Sheets connection',
    description: `Delete a Google Sheets connection. The cards it made stay. ${OWNER}`,
    effect: 'delete',
    input: { workspaceId: workspaceId(), connectionId: sheetsId() },
    call: `DELETE ${SHEETS}/:connectionId`
  }
];
