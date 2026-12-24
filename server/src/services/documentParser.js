import fs from 'node:fs/promises';
import path from 'node:path';
import mammoth from 'mammoth';
import { extractText, getDocumentProxy } from 'unpdf';
import { cleanText } from '../utils/textUtils.js';

const PDF_MAGIC = Buffer.from([0x25, 0x50, 0x44, 0x46, 0x2d]); // %PDF-
const ZIP_MAGIC = Buffer.from([0x50, 0x4b, 0x03, 0x04]); // PK\x03\x04 (DOCX is a zip container)

export async function extractTextFromUpload(filePath, originalName = '', mimeType = '') {
  const ext = path.extname(originalName).toLowerCase();
  const buffer = await fs.readFile(filePath);

  if (!buffer || buffer.length === 0) {
    const err = new Error('The uploaded file is empty.');
    err.status = 400;
    throw err;
  }

  const isPdf = ext === '.pdf' || mimeType === 'application/pdf';
  const isDocx =
    ext === '.docx' ||
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

  if (isPdf) {
    if (buffer.length < 5 || !buffer.subarray(0, 5).equals(PDF_MAGIC)) {
      const err = new Error('The uploaded file does not appear to be a valid PDF document.');
      err.status = 400;
      throw err;
    }

    let parsedText = '';
    let pageCount = 1;
    try {
      const pdf = await getDocumentProxy(new Uint8Array(buffer));
      pageCount = pdf.numPages || 1;
      const result = await extractText(pdf, { mergePages: true });
      parsedText = typeof result?.text === 'string' ? result.text : (result?.text || []).join('\n');
    } catch {
      const err = new Error(
        'Could not parse this PDF file. It may be corrupted, encrypted, or password-protected.'
      );
      err.status = 422;
      throw err;
    }

    const text = cleanText(parsedText);
    if (!text) {
      const err = new Error(
        'No readable text could be extracted from this PDF. It may be a scanned image or password-protected PDF. Please upload a text-based PDF or DOCX file.'
      );
      err.status = 422;
      throw err;
    }
    return {
      text,
      fileType: 'pdf',
      pageCount,
    };
  }

  if (isDocx) {
    if (buffer.length < 4 || !buffer.subarray(0, 4).equals(ZIP_MAGIC)) {
      const err = new Error('The uploaded file does not appear to be a valid DOCX document.');
      err.status = 400;
      throw err;
    }
    const result = await mammoth.extractRawText({ buffer });
    const text = cleanText(result?.value || '');
    if (!text) {
      const err = new Error('No readable text could be extracted from this DOCX file.');
      err.status = 422;
      throw err;
    }
    return {
      text,
      fileType: 'docx',
      pageCount: null,
    };
  }

  const err = new Error('Unsupported file format. Only PDF (.pdf) and Word (.docx) files are accepted.');
  err.status = 400;
  throw err;
}

export async function safeRemoveFile(filePath) {
  if (!filePath) return;
  try {
    await fs.unlink(filePath);
  } catch {
    // Ignore if already deleted
  }
}
