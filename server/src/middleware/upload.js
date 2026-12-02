import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import { ApiError } from '../utils/ApiError.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const ALLOWED_MIME_TYPES = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
]);

export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_FILES_PER_UPLOAD = 5;

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = ALLOWED_MIME_TYPES.get(file.mimetype) || path.extname(file.originalname).toLowerCase();
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

function fileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname).toLowerCase();
  const validMime = ALLOWED_MIME_TYPES.has(file.mimetype);
  const validExt = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext);

  if (!validMime || !validExt) {
    return cb(
      new ApiError(
        400,
        'Only JPEG, PNG, and WebP image files are allowed',
        'INVALID_FILE_TYPE'
      )
    );
  }
  return cb(null, true);
}

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: MAX_FILES_PER_UPLOAD,
  },
});

export function handleAttachmentUpload(req, res, next) {
  const middleware = upload.array('files', MAX_FILES_PER_UPLOAD);
  middleware(req, res, (err) => {
    if (!err) {
      return next();
    }
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(new ApiError(400, 'Each image must be 5 MB or smaller', 'FILE_TOO_LARGE'));
      }
      if (err.code === 'LIMIT_FILE_COUNT') {
        return next(
          new ApiError(400, `Maximum ${MAX_FILES_PER_UPLOAD} images allowed per upload`, 'TOO_MANY_FILES')
        );
      }
      return next(new ApiError(400, err.message, 'UPLOAD_ERROR'));
    }
    return next(err);
  });
}
