import { ArgumentMetadata, Injectable, PipeTransform } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { sanitize } from 'class-sanitizer';

@Injectable()
export class SanitizePipe implements PipeTransform<unknown, unknown> {
  transform(value: unknown, metadata: ArgumentMetadata): unknown {
    if (metadata.type !== 'body' || !value || typeof value !== 'object') {
      return value;
    }
    const metatype = metadata.metatype;
    if (!metatype || metatype === Object || metatype === Array) {
      return value;
    }
    const instance = plainToInstance(metatype, value, {
      enableImplicitConversion: true,
    });
    sanitize(instance as unknown);
    return instance;
  }
}
