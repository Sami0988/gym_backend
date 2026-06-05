import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthUser } from '../decorators/current-user.decorator';

@Injectable()
export class MfaGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user as AuthUser;
    if (!user) throw new UnauthorizedException('Not authenticated');
    if (!user.mfaEnabled) return true;
    const mfaToken =
      (request.headers['x-mfa-token'] as string | undefined) ??
      (request.headers['X-MFA-Token'] as string | undefined);
    if (!mfaToken) {
      throw new UnauthorizedException('MFA token required');
    }
    request.mfaToken = mfaToken;
    return true;
  }
}
