import multer from 'multer';
import { config } from '../config.js';
import { AiServiceError } from '../services/aiService.js';

export function notFoundHandler(_req, res) {
  res.status(404).json({ error: 'API endpoint not found.', code: 'NOT_FOUND' });
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        error: `File is too large. Maximum allowed size is ${config.maxUploadMb} MB.`,
        code: 'FILE_TOO_LARGE',
      });
    }
    return res.status(400).json({
      error: err.message || 'File upload failed.',
      code: 'UPLOAD_ERROR',
    });
  }

  if (err instanceof AiServiceError) {
    return res.status(err.status).json({
      error: err.message,
      code: err.code,
      ...(err.details ? { details: err.details } : {}),
    });
  }

  const status = Number.isInteger(err?.status) && err.status >= 400 && err.status < 600 ? err.status : 500;
  if (status >= 500) {
    // Log only non-sensitive metadata (no request body, no resume content, no secrets)
    console.error(`[Server Error] status=${status} name=${err?.name || 'Error'} message=${err?.message || 'Unknown'}`);
  }

  return res.status(status).json({
    error: status >= 500 ? 'An unexpected server error occurred.' : err.message || 'Request failed.',
    code: err?.code || (status >= 500 ? 'INTERNAL_ERROR' : 'BAD_REQUEST'),
  });
}
