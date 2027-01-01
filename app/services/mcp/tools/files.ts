import { z } from 'zod';
import { ToolError } from './define';

const MAX_BYTES = 5 * 1024 * 1024;

/** Types ActJom can store safely: nothing a browser would run as a page or script. */
const FILE_TYPES: Record<string, string> = {
  txt: 'text/plain',
  md: 'text/markdown',
  csv: 'text/csv',
  json: 'application/json',
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp'
};

export const fileInput = () => ({
  fileName: z
    .string()
    .regex(/^[^/\\]{1,150}\.[A-Za-z0-9]{2,5}$/, 'A file name with an extension and no folders.')
    .describe(`File name with extension: ${Object.keys(FILE_TYPES).join(', ')}.`),
  content: z.string().min(1).max(7_000_000).describe('The file content: text, or base64 for binary files.'),
  encoding: z.enum(['text', 'base64']).optional().describe('Default text.')
});

export const buildFile = (args: { fileName: string; content: string; encoding?: 'text' | 'base64' }) => {
  const extension = args.fileName.split('.').pop()!.toLowerCase();
  const type = FILE_TYPES[extension];
  if (!type) throw new ToolError(`.${extension} files are not accepted here. Use one of: ${Object.keys(FILE_TYPES).join(', ')}.`);

  if (args.encoding === 'base64' && !/^[A-Za-z0-9+/\s]+={0,2}\s*$/.test(args.content)) {
    throw new ToolError('content is not valid base64.');
  }
  const bytes = Buffer.from(args.content, args.encoding === 'base64' ? 'base64' : 'utf8');
  if (bytes.length > MAX_BYTES) throw new ToolError('The file is larger than 5 MB. Upload it in ActJom instead.');
  return new File([new Uint8Array(bytes)], args.fileName, { type });
};
