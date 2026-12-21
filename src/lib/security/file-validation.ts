export type AllowedDocType = 'pdf' | 'docx' | 'txt';

export interface ValidatedUpload {
  kind: AllowedDocType;
  safeFileName: string;
}

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export function sanitizeFileName(name: string): string {
  // Prevent path traversal and odd control characters
  return (
    name
      .replace(/[/\\]/g, '_')
      .replace(/\.\.+/g, '.')
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .slice(0, 120) || 'upload'
  );
}

/**
 * Validates file size, extension, AND actual magic bytes (not just spoofed filenames/MIME).
 */
export function validateDocumentUpload(
  file: File,
  buffer: Buffer
): ValidatedUpload {
  if (buffer.length === 0) {
    throw new Error('Uploaded file is empty.');
  }
  if (buffer.length > MAX_FILE_BYTES) {
    throw new Error('File exceeds the 10 MB limit.');
  }

  const safeFileName = sanitizeFileName(file.name);
  const lower = safeFileName.toLowerCase();

  // Check PDF magic bytes: "%PDF-"
  if (lower.endsWith('.pdf')) {
    const header = buffer.subarray(0, 5).toString('ascii');
    if (header !== '%PDF-') {
      throw new Error('Invalid PDF file signature.');
    }
    return { kind: 'pdf', safeFileName };
  }

  // Check DOCX magic bytes: ZIP local header "PK\x03\x04"
  if (lower.endsWith('.docx')) {
    const isZip =
      buffer.length >= 4 &&
      buffer[0] === 0x50 &&
      buffer[1] === 0x4b &&
      (buffer[2] === 0x03 || buffer[2] === 0x05 || buffer[2] === 0x07);
    if (!isZip) {
      throw new Error('Invalid DOCX archive signature.');
    }
    return { kind: 'docx', safeFileName };
  }

  // Check plain text (reject binary null bytes)
  if (lower.endsWith('.txt')) {
    const sample = buffer.subarray(0, Math.min(buffer.length, 4096));
    if (sample.includes(0x00)) {
      throw new Error('Binary content is not allowed in .txt uploads.');
    }
    return { kind: 'txt', safeFileName };
  }

  throw new Error('Unsupported file type. Upload a valid PDF, DOCX, or TXT file.');
}
