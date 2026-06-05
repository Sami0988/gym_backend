import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  v2 as cloudinary,
  UploadApiErrorResponse,
  UploadApiResponse,
} from 'cloudinary';
import * as streamifier from 'streamifier';

export interface UploadOptions {
  folder?: string;
  publicId?: string;
  transformation?: Record<string, unknown>[];
}

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly folder: string;
  private configured = false;

  constructor(private readonly config: ConfigService) {
    const cloudName = this.config.get<string>('app.cloudinary.cloudName');
    const apiKey = this.config.get<string>('app.cloudinary.apiKey');
    const apiSecret = this.config.get<string>('app.cloudinary.apiSecret');
    this.folder =
      this.config.get<string>('app.cloudinary.folder') ?? 'gym-system';
    if (cloudName && apiKey && apiSecret) {
      cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
      });
      this.configured = true;
    } else {
      this.logger.warn(
        'Cloudinary not fully configured — uploads will fail until set',
      );
    }
  }

  isConfigured(): boolean {
    return this.configured;
  }

  uploadFile(
    file: Express.Multer.File,
    options: UploadOptions = {},
  ): Promise<UploadApiResponse> {
    if (!this.configured) {
      return Promise.reject(new Error('Cloudinary is not configured'));
    }
    return new Promise((resolve, reject) => {
      const upload = cloudinary.uploader.upload_stream(
        {
          folder: options.folder ?? this.folder,
          public_id: options.publicId,
          resource_type: 'auto',
          transformation: options.transformation,
        },
        (
          err: UploadApiErrorResponse | undefined,
          res: UploadApiResponse | undefined,
        ) => {
          if (err) return reject(err);
          if (!res) return reject(new Error('Empty Cloudinary response'));
          resolve(res);
        },
      );
      streamifier.createReadStream(file.buffer).pipe(upload);
    });
  }

  uploadImage(
    file: Express.Multer.File,
    options: UploadOptions = {},
  ): Promise<UploadApiResponse> {
    return this.uploadFile(file, {
      ...options,
      transformation: options.transformation ?? [
        { quality: 'auto', fetch_format: 'auto' },
      ],
    });
  }

  async delete(publicId: string): Promise<void> {
    if (!this.configured) return;
    try {
      await cloudinary.uploader.destroy(publicId);
    } catch (err) {
      this.logger.error(`Failed to delete ${publicId}`, err as Error);
    }
  }
}
