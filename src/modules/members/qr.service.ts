import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

@Injectable()
export class QrService {
  private readonly secret: string;

  constructor(config: ConfigService) {
    this.secret = config.get<string>('app.qr.secret') ?? '';
    if (!this.secret) {
      throw new Error('QR_SECRET is not configured');
    }
  }

  sign(memberId: string): string {
    const payload = `${memberId}.${Date.now()}`;
    const signature = this.hmac(payload);
    return `${payload}.${signature}`;
  }

  verify(qrCode: string): { memberId: string } | null {
    const parts = qrCode.split('.');
    if (parts.length !== 3) return null;
    const [memberId, timestamp, signature] = parts;
    const expected = this.hmac(`${memberId}.${timestamp}`);
    if (!this.constantTimeEqual(signature, expected)) return null;
    const issuedAt = Number(timestamp);
    if (!Number.isFinite(issuedAt)) return null;
    if (Date.now() - issuedAt > 365 * 24 * 60 * 60 * 1000) return null;
    return { memberId };
  }

  private hmac(data: string): string {
    return crypto
      .createHmac('sha256', this.secret)
      .update(data)
      .digest('base64url');
  }

  private constantTimeEqual(a: string, b: string): boolean {
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
  }
}
