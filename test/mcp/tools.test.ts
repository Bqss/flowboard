import { describe, expect, test } from 'bun:test';
import { z } from 'zod';
import { buildApi } from '../../routes/api';
import { toolAnnotations } from '../../app/services/mcp/server';
import { buildCall } from '../../app/services/mcp/run-tool';
import { mcpTools } from '../../app/services/mcp/tools';
import { withoutInlineImages } from '../../app/services/mcp/tools/define';
import { buildFile } from '../../app/services/mcp/tools/files';

type Schema = { properties?: Record<string, unknown>; required?: string[] };
type Route = { method: string; path: string; hooks: { body?: Schema; query?: Schema } };

const shape = (path: string) => path.replace(/:\w+/g, ':').replace(/\/$/, '');
const routes = new Map(
  (buildApi().routes as unknown as Route[]).map((route) => [`${route.method} ${shape(route.path)}`, route])
);

describe('MCP tool registry', () => {
  test('names are unique, short and readable by every client', () => {
    const names = mcpTools.map((tool) => tool.name);
    expect(new Set(names).size).toBe(names.length);
    for (const name of names) expect(name).toMatch(/^[a-z][a-z_]{2,45}$/);
  });

  for (const tool of mcpTools) {
    test(`${tool.name} matches the app API`, () => {
      const json = JSON.stringify(z.toJSONSchema(z.strictObject(tool.input)));
      // Some clients cannot follow references.
      expect(json).not.toContain('$ref');
      for (const person of tool.people ?? []) expect(Object.keys(tool.input)).toContain(person);

      if (!('call' in tool)) return;
      const [method, template] = tool.call.split(' ') as [string, string];
      const route = routes.get(`${method} /api${shape(template)}`);
      expect(route).toBeDefined();

      const args = Object.fromEntries(Object.keys(tool.input).map((name) => [name, 'x']));
      for (const [, name] of template.matchAll(/:(\w+)/g)) expect(Object.keys(args)).toContain(name);
      const { body } = buildCall(tool, args);
      if (method === 'GET' || method === 'DELETE') {
        expect(buildCall(tool, args).body ?? {}).toEqual({});
        const used = new Set([
          ...[...template.matchAll(/:(\w+)/g)].map(([, name]) => name),
          ...(tool.query ?? []),
          ...(tool.local ?? [])
        ]);
        expect(Object.keys(args).filter((name) => !used.has(name))).toEqual([]);
      }
      const accepted = Object.keys(route!.hooks.body?.properties ?? {});
      for (const name of Object.keys(body ?? {})) expect(accepted).toContain(name);
      for (const name of route!.hooks.body?.required ?? []) expect(Object.keys(body ?? {})).toContain(name);
    });
  }

  test('clients ask before deleting and before anything that can message a customer', () => {
    for (const tool of mcpTools) {
      const hints = toolAnnotations(tool);
      if (/^(delete|remove|disconnect|cancel)_/.test(tool.name)) expect(tool.effect).toBe('delete');
      if (tool.effect === 'delete' || tool.effect === 'whatsapp') expect(hints.destructiveHint).toBe(true);
      if (tool.effect === 'whatsapp') {
        expect(hints.openWorldHint).toBe(true);
        expect(tool.description).toMatch(/WhatsApp|customer/);
      }
      expect(hints.readOnlyHint).toBe(tool.effect === 'read');
    }
    const whatsapp = mcpTools.filter((tool) => tool.effect === 'whatsapp').map((tool) => tool.name);
    expect(whatsapp).toEqual(
      expect.arrayContaining([
        'create_card',
        'import_cards',
        'move_card',
        'relay_card',
        'check_card_item',
        'send_whatsapp_test_message',
        'sync_sheets_connection',
        'configure_sheets_connection'
      ])
    );
  });
});

describe('MCP files and results', () => {
  test('files keep their bytes and refuse types a browser would run', async () => {
    const file = buildFile({ fileName: 'a.png', content: Buffer.from([1, 2, 255]).toString('base64'), encoding: 'base64' });
    expect([...new Uint8Array(await file.arrayBuffer())]).toEqual([1, 2, 255]);
    expect(() => buildFile({ fileName: 'a.html', content: '<script>' })).toThrow();
    expect(() => buildFile({ fileName: 'a.svg', content: '<svg>' })).toThrow();
    expect(() => buildFile({ fileName: 'a.png', content: 'no base64!', encoding: 'base64' })).toThrow();
  });

  test('inline pictures do not reach the chat', () => {
    expect(withoutInlineImages('{"d":"<img src=\\"data:image/png;base64,AAAA\\">"}')).not.toContain('AAAA');
  });
});
