import { Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ErrorCode } from '@flyers/shared';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import { AppException } from '../../../common/errors/app.exception';
import { PasswordHasher } from '../../../common/security/password-hasher';
import { authConfig, type AuthConfig } from '../../../configs/auth.config';
import { MailerService } from '../../../external-services/mailer/mailer.service';
import { type User, UserResponseDto, UsersService } from '../../users';
import type { AuthResponseDto } from '../dto/auth-response.dto';
import type { LoginDto } from '../dto/login.dto';
import type { RegisterDto } from '../dto/register.dto';
import type { JwtPayload } from '../types/auth.types';

/** A hash of a random password, compared against when the email is unknown (keeps timing uniform). */
const DUMMY_HASH =
  'scrypt$c2FsdHNhbHRzYWx0c2FsdA==$' +
  'ZHVtbXlkdW1teWR1bW15ZHVtbXlkdW1teWR1bW15ZHVtbXlkdW1teWR1bW15ZHVtbXlkdW1teWR1bW15ZA==';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    private readonly mailer: MailerService,
    @Inject(authConfig.KEY) private readonly config: AuthConfig,
    @InjectPinoLogger(AuthService.name) private readonly logger: PinoLogger,
  ) {}

  async login({ email, password }: LoginDto): Promise<AuthResponseDto> {
    const user = await this.users.findByEmailWithCredentials(email);
    const valid = await PasswordHasher.verify(password, user?.passwordHash ?? DUMMY_HASH);

    if (!user || !valid) {
      this.logger.warn({ email }, 'Failed sign-in attempt');
      throw new AppException(ErrorCode.AUTH_INVALID_CREDENTIALS);
    }
    if (user.status === 'suspended') throw new AppException(ErrorCode.AUTH_ACCOUNT_SUSPENDED);

    return this.issue(user);
  }

  async register(dto: RegisterDto): Promise<AuthResponseDto> {
    const user = await this.users.create({ ...dto, role: 'member', status: 'active' });
    this.mailer.sendInBackground({
      to: user.email,
      subject: 'Welcome to Flyers Passport',
      html: `<p>Hi ${escapeHtml(user.name)}, your account is ready.</p>`,
      text: `Hi ${user.name}, your account is ready.`,
    });
    return this.issue(user);
  }

  async me(userId: string): Promise<UserResponseDto> {
    return UserResponseDto.from(await this.users.getById(userId));
  }

  private async issue(user: User): Promise<AuthResponseDto> {
    const payload: JwtPayload = { sub: user.id, email: user.email, role: user.role };
    const accessToken = await this.jwt.signAsync(payload);
    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: this.config.jwtExpiresIn,
      user: UserResponseDto.from(user),
    };
  }
}

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
