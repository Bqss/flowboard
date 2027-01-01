/** How uploaded files reach a browser, through the SvelteKit hook every `/…-uploads/` request passes. */
import { afterAll, beforeAll, describe, expect, mock, test } from 'bun:test';
import { mkdir, rm } from 'node:fs/promises';

mock.module('@services/scheduler', () => ({ startScheduler: () => {}, stopScheduler: () => {} }));

const folder = 'static/avatars';
const name = `test-${crypto.randomUUID()}`;
const kinds = ['html', 'htm', 'xhtml', 'xml', 'js', 'mjs', 'css', 'svg', 'mht', 'unknown', 'docx', 'xlsx', 'pptx', 'csv', 'zip',
  'jpg', 'jpeg', 'png', 'gif', 'webp', 'heic', 'pdf', 'mp4', 'mov', 'webm', 'weba', 'mp3', 'm4a', 'ogg', 'txt'];

let open: (path: string) => Promise<Response>;

beforeAll(async () => {
  await mkdir(folder, { recursive: true });
  await Promise.all(kinds.map((kind) => Bun.write(`${folder}/${name}.${kind}`, 'content')));
  const { handle } = await import('../../app/hooks.server');
  open = async (path) => {
    const url = new URL(`http://localhost:3000${path}`);
    return handle({
      event: { url, request: new Request(url) } as never,
      resolve: () => new Response('the app', { status: 418 })
    });
  };
});
afterAll(() => Promise.all(kinds.map((kind) => rm(`${folder}/${name}.${kind}`))));

const typeOf = (response: Response) => response.headers.get('content-type')?.split(';')[0];
const file = (kind: string) => `/avatars/${name}.${kind}`;

describe('uploaded files', () => {
  test('a file a browser could run is a sandboxed download', async () => {
    for (const path of [
      ...['html', 'htm', 'xhtml', 'xml', 'js', 'mjs', 'css', 'mht', 'unknown'].map(file),
      `/%61vatars/${name}.html`,
      `//avatars/${name}.html`
    ]) {
      const response = await open(path);
      expect([path, response.status, typeOf(response)]).toEqual([path, 200, 'application/octet-stream']);
      expect(response.headers.get('content-disposition')).toBe('attachment');
      expect(response.headers.get('x-content-type-options')).toBe('nosniff');
      expect(response.headers.get('content-security-policy')).toContain('sandbox');
    }
  });

  test('an SVG still draws in an <img> but does not open as a page', async () => {
    const response = await open(file('svg'));
    expect([typeOf(response), response.headers.get('content-disposition')]).toEqual(['image/svg+xml', 'attachment']);
  });

  test('photos, PDF, video, voice and text still open in the browser', async () => {
    const types = {
      jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', heic: 'image/heic',
      pdf: 'application/pdf', mp4: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm', weba: 'audio/webm',
      mp3: 'audio/mpeg', m4a: 'audio/x-m4a', ogg: 'audio/ogg', txt: 'text/plain'
    };
    for (const [kind, type] of Object.entries(types)) {
      const response = await open(file(kind));
      expect([kind, response.status, typeOf(response)]).toEqual([kind, 200, type]);
      expect(response.headers.get('content-disposition')).toBeNull();
      expect(await response.text()).toBe('content');
    }
  });

  test('Office files and archives download with their own type', async () => {
    for (const [kind, type] of [
      ['docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
      ['xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
      ['pptx', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'],
      ['zip', 'application/zip']
    ]) {
      expect([kind, typeOf(await open(file(kind)))]).toEqual([kind, type]);
    }
  });

  test('a missing file is a 404 and other paths stay with the app', async () => {
    expect((await open('/avatars/none.png')).status).toBe(404);
    expect((await open('/avatars/..%2f..%2fpackage.json')).status).toBe(418);
    expect((await open('/dashboard')).status).toBe(418);
  });
});
