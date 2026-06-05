import { Injectable, NestMiddleware } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NextFunction, Request, Response } from 'express';

@Injectable()
export class VersionHeaderMiddleware implements NestMiddleware {
  private readonly version: string;
  constructor(config: ConfigService) {
    this.version = config.get<string>('app.apiVersion') ?? '1.0.0';
  }
  use(_req: Request, res: Response, next: NextFunction) {
    res.setHeader('X-API-Version', this.version);
    next();
  }
}
