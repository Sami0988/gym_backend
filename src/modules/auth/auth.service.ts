import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { generateSecret, generateURI, verify } from 'otplib';
import { toDataURL } from 'qrcode';
import { v4 as uuidv4 } from 'uuid';
import { UsersRepository } from './users.repository';
import type { User } from '../../database/schema/users.schema';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface JwtPayload {
  sub: string;
  email: string;
  role: 'admin' | 'receptionist' | 'staff' | 'member';
  family?: string;
}

export interface RefreshJwtPayload {
  sub: string;
  family: string;
}

export interface MfaSetupResult {
  secret: string;
  otpauthUrl: string;
  qrCodeDataUrl: string;
}

export interface MfaEnableResult {
  enabled: true;
  recoveryCodes: string[];
}

const RECOVERY_CODE_COUNT = 10;
const RECOVERY_CODE_BODY = 4;
const RECOVERY_CODE_GROUP = 4;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly bcryptRounds: number;

  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {
    this.bcryptRounds = config.get<number>('app.bcrypt.rounds') ?? 12;
  }

  async register(dto: RegisterDto): Promise<TokenPair> {
    const existing = await this.usersRepository.findByEmail(dto.email);
    if (existing) {
      throw new UnauthorizedException('Email already in use');
    }
    const hashed = await this.hashPassword(dto.password);
    const user = await this.usersRepository.create({
      email: dto.email,
      password: hashed,
      role: dto.role,
    });
    const family = uuidv4();
    const tokens = await this.generateTokens(user.id, user.role, family);
    await this.persistRefreshToken(user.id, tokens.refreshToken, family);
    await this.usersRepository.markLogin(user.id);
    return tokens;
  }

  async login(dto: LoginDto): Promise<
    | { mfaRequired: true; userId: string }
    | {
        mfaSetupRequired: true;
        userId: string;
        user: Omit<User, 'password' | 'mfaSecret' | 'refreshToken'>;
      }
    | {
        mfaRequired: false;
        user: Omit<User, 'password' | 'mfaSecret' | 'refreshToken'>;
        tokens: TokenPair;
      }
  > {
    const user = await this.usersRepository.findByEmail(dto.email);
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const ok = await this.validatePassword(dto.password, user.password);
    if (!ok) {
      throw new UnauthorizedException('Invalid credentials');
    }
    if (user.mfaEnabled) {
      return { mfaRequired: true, userId: user.id };
    }
    if (user.role === 'admin') {
      return {
        mfaSetupRequired: true,
        userId: user.id,
        user: this.sanitizeUser(user),
      };
    }
    const family = user.refreshTokenFamily ?? uuidv4();
    const tokens = await this.generateTokens(user.id, user.role, family);
    await this.persistRefreshToken(user.id, tokens.refreshToken, family);
    await this.usersRepository.markLogin(user.id);
    return {
      mfaRequired: false,
      user: this.sanitizeUser(user),
      tokens,
    };
  }

  async verifyMfa(userId: string, token: string): Promise<TokenPair> {
    const user = await this.usersRepository.findById(userId);
    if (!user || !user.mfaEnabled || !user.mfaSecret) {
      throw new UnauthorizedException('MFA not enabled');
    }
    const result = await verify({ token, secret: user.mfaSecret });
    if (!result.valid) {
      throw new UnauthorizedException('Invalid MFA token');
    }
    const family = user.refreshTokenFamily ?? uuidv4();
    const tokens = await this.generateTokens(user.id, user.role, family);
    await this.persistRefreshToken(user.id, tokens.refreshToken, family);
    await this.usersRepository.markLogin(user.id);
    return tokens;
  }

  async verifyRecoveryCode(userId: string, code: string): Promise<TokenPair> {
    const user = await this.usersRepository.findById(userId);
    if (!user || !user.mfaEnabled) {
      throw new UnauthorizedException('MFA not enabled');
    }
    const normalized = code.replace(/-/g, '').toUpperCase();
    const remaining: string[] = [];
    let matched: string | null = null;
    for (const hash of user.mfaRecoveryCodes ?? []) {
      const ok = await this.validatePassword(normalized, hash);
      if (ok && !matched) matched = hash;
      else remaining.push(hash);
    }
    if (!matched) {
      throw new UnauthorizedException('Invalid recovery code');
    }
    await this.usersRepository.consumeRecoveryCode(user.id, remaining);
    const family = user.refreshTokenFamily ?? uuidv4();
    const tokens = await this.generateTokens(user.id, user.role, family);
    await this.persistRefreshToken(user.id, tokens.refreshToken, family);
    await this.usersRepository.markLogin(user.id);
    this.logger.warn(
      `Recovery code consumed for user ${userId}; ${remaining.length} codes remaining`,
    );
    return tokens;
  }

  async setupMfa(userId: string): Promise<MfaSetupResult> {
    const user = await this.usersRepository.findById(userId);
    if (!user) throw new UnauthorizedException('User not found');
    const appName = this.config.get<string>('app.mfa.appName') ?? 'GymSystem';
    const secret = generateSecret();
    const otpauthUrl = generateURI({
      issuer: appName,
      label: user.email,
      secret,
    });
    const qrCodeDataUrl = await toDataURL(otpauthUrl);
    await this.usersRepository.updateMfaSecret(userId, secret);
    return { secret, otpauthUrl, qrCodeDataUrl };
  }

  async enableMfa(userId: string, token: string): Promise<MfaEnableResult> {
    const user = await this.usersRepository.findById(userId);
    if (!user || !user.mfaSecret) {
      throw new UnauthorizedException('Run MFA setup first');
    }
    const result = await verify({ token, secret: user.mfaSecret });
    if (!result.valid) {
      throw new UnauthorizedException('Invalid MFA token');
    }
    const { plainCodes, hashes } = this.generateRecoveryCodes();
    await this.usersRepository.enableMfa(userId, hashes);
    return { enabled: true, recoveryCodes: plainCodes };
  }

  async regenerateRecoveryCodes(userId: string): Promise<string[]> {
    const user = await this.usersRepository.findById(userId);
    if (!user || !user.mfaEnabled) {
      throw new UnauthorizedException('MFA not enabled');
    }
    const { plainCodes, hashes } = this.generateRecoveryCodes();
    await this.usersRepository.enableMfa(userId, hashes);
    return plainCodes;
  }

  private generateRecoveryCodes(): {
    plainCodes: string[];
    hashes: string[];
  } {
    const plainCodes: string[] = [];
    const hashes: string[] = [];
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    for (let i = 0; i < RECOVERY_CODE_COUNT; i++) {
      const body = crypto
        .randomBytes(RECOVERY_CODE_BODY)
        .toString('hex')
        .toUpperCase()
        .slice(0, RECOVERY_CODE_BODY * 2);
      const groups: string[] = [];
      for (let g = 0; g < RECOVERY_CODE_GROUP; g++) {
        const start = g * RECOVERY_CODE_BODY;
        groups.push(body.slice(start, start + RECOVERY_CODE_BODY));
      }
      const plain = groups.join('-');
      plainCodes.push(plain);
      const hash = bcrypt.hashSync(plain.replace(/-/g, ''), this.bcryptRounds);
      hashes.push(hash);
    }
    void alphabet;
    return { plainCodes, hashes };
  }

  async disableMfa(userId: string, token: string): Promise<void> {
    const user = await this.usersRepository.findById(userId);
    if (!user || !user.mfaEnabled || !user.mfaSecret) {
      throw new UnauthorizedException('MFA not enabled');
    }
    const result = await verify({ token, secret: user.mfaSecret });
    if (!result.valid) {
      throw new UnauthorizedException('Invalid MFA token');
    }
    await this.usersRepository.disableMfa(userId);
  }

  async refreshTokens(
    userId: string,
    currentRefreshToken: string,
    presentedFamily: string,
  ): Promise<TokenPair> {
    const user = await this.usersRepository.findById(userId);
    if (!user || !user.refreshToken) {
      throw new UnauthorizedException('Invalid refresh token');
    }
    if (
      !user.refreshTokenFamily ||
      user.refreshTokenFamily !== presentedFamily
    ) {
      await this.usersRepository.invalidateAllTokens(userId);
      this.logger.warn(
        `Refresh token reuse detected for user ${userId} — all sessions revoked`,
      );
      throw new UnauthorizedException(
        'Refresh token reuse detected. All sessions have been revoked.',
      );
    }
    const matches = await this.validatePassword(
      currentRefreshToken,
      user.refreshToken,
    );
    if (!matches) {
      await this.usersRepository.invalidateAllTokens(userId);
      this.logger.warn(
        `Refresh token mismatch for user ${userId} — all sessions revoked`,
      );
      throw new UnauthorizedException(
        'Refresh token reuse detected. All sessions have been revoked.',
      );
    }
    const tokens = await this.generateTokens(
      user.id,
      user.role,
      user.refreshTokenFamily,
    );
    await this.persistRefreshToken(
      user.id,
      tokens.refreshToken,
      user.refreshTokenFamily,
    );
    await this.usersRepository.markLogin(user.id);
    return tokens;
  }

  async logout(userId: string): Promise<void> {
    await this.usersRepository.invalidateAllTokens(userId);
  }

  async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, this.bcryptRounds);
  }

  async validatePassword(plain: string, hash: string): Promise<boolean> {
    if (!hash) return false;
    return bcrypt.compare(plain, hash);
  }

  async generateTokens(
    userId: string,
    role: 'admin' | 'receptionist' | 'staff' | 'member',
    family: string,
  ): Promise<TokenPair> {
    const accessSecret = this.config.get<string>('app.jwt.accessSecret');
    const refreshSecret = this.config.get<string>('app.jwt.refreshSecret');
    const accessExpiresIn =
      this.config.get<string>('app.jwt.accessExpiresIn') ?? '15m';
    const refreshExpiresIn =
      this.config.get<string>('app.jwt.refreshExpiresIn') ?? '7d';
    if (!accessSecret || !refreshSecret) {
      throw new Error('JWT secrets missing');
    }
    const user = await this.usersRepository.findById(userId);
    if (!user) throw new UnauthorizedException('User not found');

    const payload: JwtPayload = {
      sub: userId,
      email: user.email,
      role,
    };
    const refreshPayload: RefreshJwtPayload = {
      sub: userId,
      family,
    };
    const accessToken = await this.jwtService.signAsync(payload, {
      secret: accessSecret,
      expiresIn: accessExpiresIn as `${number}${'s' | 'm' | 'h' | 'd'}`,
    });
    const refreshToken = await this.jwtService.signAsync(refreshPayload, {
      secret: refreshSecret,
      expiresIn: refreshExpiresIn as `${number}${'s' | 'm' | 'h' | 'd'}`,
    });
    return { accessToken, refreshToken };
  }

  async hashRefreshToken(token: string): Promise<string> {
    return bcrypt.hash(token, this.bcryptRounds);
  }

  async validateLocal(email: string, password: string): Promise<User | null> {
    const user = await this.usersRepository.findByEmail(email);
    if (!user || !user.isActive) return null;
    const ok = await this.validatePassword(password, user.password);
    return ok ? user : null;
  }

  private async persistRefreshToken(
    userId: string,
    refreshToken: string,
    family: string,
  ): Promise<void> {
    const hashed = await this.hashRefreshToken(refreshToken);
    await this.usersRepository.updateRefreshToken(userId, hashed, family);
  }

  private sanitizeUser(user: User) {
    const {
      password: _password,
      mfaSecret: _mfa,
      refreshToken: _rt,
      ...safe
    } = user;
    return safe;
  }
}
