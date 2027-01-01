import { join, normalize } from 'node:path';

const UPLOAD_FOLDERS = ['/chat-uploads/', '/task-uploads/', '/task-description-images/', '/avatars/'];

/** What a browser shows without ever running it: media, PDF and plain text. */
const isShownInline = (type: string) =>
  (/^(image|audio|video)\//.test(type) && !type.endsWith('xml')) || type === 'application/pdf' || type === 'text/plain';

/** Keeps its type so `<img>` still draws an SVG and phones still pick the right app for a document. */
const keepsType = (type: string) =>
  type === 'image/svg+xml' ||
  type === 'application/msword' ||
  type === 'application/zip' ||
  (type.startsWith('application/vnd.') && !type.endsWith('xml'));

/**
 * Answers requests for uploaded files, or returns null when the path is not one.
 *
 * People can upload any kind of file and it is served from the app's own origin,
 * so everything a browser could run is sent as a download.
 */
export async function serveUpload(url: string): Promise<Response | null> {
  let path: string;
  try {
    // SvelteKit's static handler decodes paths too, so match on the decoded one.
    path = normalize(decodeURIComponent(new URL(url).pathname));
  } catch {
    return null;
  }
  if (!UPLOAD_FOLDERS.some((folder) => path.startsWith(folder))) return null;

  const file = Bun.file(join(process.cwd(), 'static', path));
  if (path.includes('\0') || !(await file.exists())) return new Response('Not Found', { status: 404 });

  const type = file.type.split(';')[0].toLowerCase();
  const headers: Record<string, string> = { 'X-Content-Type-Options': 'nosniff' };
  if (!isShownInline(type)) {
    headers['Content-Type'] = keepsType(type) ? type : 'application/octet-stream';
    headers['Content-Disposition'] = 'attachment';
    headers['Content-Security-Policy'] = "default-src 'none'; style-src 'unsafe-inline'; sandbox";
  }
  return new Response(file, { headers });
}
