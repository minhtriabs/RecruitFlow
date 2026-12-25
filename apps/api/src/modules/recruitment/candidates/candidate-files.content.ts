/** At most 10 MB per file (T6-7, Q-11). */
export const MAX_FILE_BYTES = 10 * 1024 * 1024;

export const PDF_TYPE = 'application/pdf';
export const DOCX_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

const PDF_SIGNATURE = Buffer.from('%PDF-', 'latin1');
const ZIP_SIGNATURE = Buffer.from([0x50, 0x4b, 0x03, 0x04]);
// Every Word document stores its main part under this name; ZIP keeps entry names as plain bytes.
const DOCX_ENTRY = Buffer.from('word/document.xml', 'latin1');

/**
 * T6-7: the real type, read from the bytes, and the extension of the file name must agree. The client's
 * Content-Type is never used. Returns the stored MIME type, or null when the file is not an accepted PDF or DOCX.
 */
export function detectFileType(bytes: Buffer, fileName: string): string | null {
  const extension = /\.([^.]+)$/.exec(fileName)?.[1]?.toLowerCase();
  if (extension === 'pdf' && bytes.subarray(0, PDF_SIGNATURE.length).equals(PDF_SIGNATURE)) return PDF_TYPE;
  if (extension === 'docx' && bytes.subarray(0, ZIP_SIGNATURE.length).equals(ZIP_SIGNATURE) && bytes.includes(DOCX_ENTRY)) {
    return DOCX_TYPE;
  }
  return null;
}

const MAX_NAME_LENGTH = 255;

/**
 * The name shown and used for downloads: no folder part, no control characters, at most 255 characters with the
 * extension kept. It is never used as a storage path (the storage key is generated).
 */
export function cleanFileName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? '';
  // eslint-disable-next-line no-control-regex
  const cleaned = base.normalize('NFC').replace(/[\u0000-\u001f\u007f]/g, '').trim();
  if (cleaned.length <= MAX_NAME_LENGTH) return cleaned;
  const dot = cleaned.lastIndexOf('.');
  const extension = dot > 0 && cleaned.length - dot <= 10 ? cleaned.slice(dot) : '';
  return cleaned.slice(0, MAX_NAME_LENGTH - extension.length) + extension;
}
