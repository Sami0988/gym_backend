import { BadRequestException } from '@nestjs/common';
import { Request } from 'express';
import * as multer from 'multer';

const ALLOWED_MIMES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE = 2 * 1024 * 1024;

export const imageFileFilter = (
  _req: Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback,
) => {
  if (!ALLOWED_MIMES.includes(file.mimetype)) {
    return cb(
      new BadRequestException(
        `Unsupported file type. Allowed: ${ALLOWED_MIMES.join(', ')}`,
      ),
    );
  }
  cb(null, true);
};

export const imageUploadOptions: multer.Options = {
  storage: multer.memoryStorage(),
  fileFilter: imageFileFilter,
  limits: { fileSize: MAX_FILE_SIZE },
};

export const MAX_UPLOAD_BYTES = MAX_FILE_SIZE;
