import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ApiBearerAuth, ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { AuthService, TokenPair } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { VerifyMfaDto } from './dto/verify-mfa.dto';
import { MfaTokenDto } from './dto/mfa-token.dto';
import { RecoveryCodeDto } from './dto/recovery-code.dto';
import { Public } from './decorators/public.decorator';
import { CurrentUser } from './decorators/current-user.decorator';
import type { AuthUser } from './decorators/current-user.decorator';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { JwtRefreshGuard } from './guards/jwt-refresh.guard';
import { UsersRepository } from './users.repository';
import { UnauthorizedException } from '@nestjs/common';

@ApiTags('auth')
@Throttle({ auth: { ttl: 60_000, limit: 5 } })
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly usersRepo: UsersRepository,
  ) {}

  @Public()
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async register(
    @Body() dto: RegisterDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TokenPair> {
    const tokens = await this.authService.register(dto);
    this.setRefreshCookie(res, tokens.refreshToken);
    return tokens;
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.login(dto);
    if ('mfaRequired' in result && result.mfaRequired) {
      return { mfaRequired: true, userId: result.userId };
    }
    if ('mfaSetupRequired' in result && result.mfaSetupRequired) {
      return {
        mfaSetupRequired: true,
        userId: result.userId,
        user: result.user,
        message:
          'Admin accounts must enable MFA before logging in. Call /auth/mfa/setup then /auth/mfa/enable.',
      };
    }
    this.setRefreshCookie(
      res,
      (result as { tokens: { refreshToken: string } }).tokens.refreshToken,
    );
    return {
      mfaRequired: false,
      user: (result as { user: unknown }).user,
      accessToken: (result as { tokens: { accessToken: string } }).tokens
        .accessToken,
    };
  }

  @Public()
  @Post('mfa/verify')
  @HttpCode(HttpStatus.OK)
  async verifyMfa(
    @Body() dto: VerifyMfaDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TokenPair> {
    const tokens = await this.authService.verifyMfa(dto.userId, dto.token);
    this.setRefreshCookie(res, tokens.refreshToken);
    return tokens;
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('mfa/setup')
  @HttpCode(HttpStatus.OK)
  async setupMfa(@CurrentUser() user: AuthUser) {
    return this.authService.setupMfa(user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('mfa/enable')
  @HttpCode(HttpStatus.OK)
  async enableMfa(
    @CurrentUser() user: AuthUser,
    @Body() dto: MfaTokenDto,
  ): Promise<{ enabled: true }> {
    await this.authService.enableMfa(user.id, dto.token);
    return { enabled: true };
  }

  @Public()
  @Post('mfa/setup-public')
  @HttpCode(HttpStatus.OK)
  async setupMfaPublic(@Body() body: { userId: string }) {
    if (!body?.userId) {
      throw new UnauthorizedException('userId is required');
    }
    return this.authService.setupMfa(body.userId);
  }

  @Public()
  @Post('mfa/enable-public')
  @HttpCode(HttpStatus.OK)
  async enableMfaPublic(
    @Body() body: { userId: string } & MfaTokenDto,
  ): Promise<{
    enabled: true;
    recoveryCodes: string[];
    login: { email: string; role: string };
  }> {
    if (!body?.userId) {
      throw new UnauthorizedException('userId is required');
    }
    const result = await this.authService.enableMfa(body.userId, body.token);
    const user = await this.usersRepo.findById(body.userId);
    return {
      enabled: true,
      recoveryCodes: result.recoveryCodes,
      login: { email: user?.email ?? '', role: user?.role ?? '' },
    };
  }

  @Public()
  @Post('mfa/recover-public')
  @HttpCode(HttpStatus.OK)
  async recoverMfaPublic(
    @Body() dto: RecoveryCodeDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TokenPair> {
    const tokens = await this.authService.verifyRecoveryCode(
      dto.userId,
      dto.code,
    );
    this.setRefreshCookie(res, tokens.refreshToken);
    return tokens;
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('mfa/disable')
  @HttpCode(HttpStatus.OK)
  async disableMfa(
    @CurrentUser() user: AuthUser,
    @Body() dto: MfaTokenDto,
  ): Promise<{ enabled: false }> {
    await this.authService.disableMfa(user.id, dto.token);
    return { enabled: false };
  }

  @ApiCookieAuth('refresh_token')
  @Public()
  @UseGuards(JwtRefreshGuard)
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TokenPair> {
    const user = req.user as { id: string; family: string };
    const rawToken = req.cookies?.refresh_token as string | undefined;
    const tokens = await this.authService.refreshTokens(
      user.id,
      rawToken ?? '',
      user.family,
    );
    this.setRefreshCookie(res, tokens.refreshToken);
    return tokens;
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(
    @CurrentUser() user: AuthUser,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ loggedOut: true }> {
    await this.authService.logout(user.id);
    res.clearCookie('refresh_token');
    return { loggedOut: true };
  }

  private setRefreshCookie(res: Response, token: string): void {
    res.cookie('refresh_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/',
    });
  }
}
