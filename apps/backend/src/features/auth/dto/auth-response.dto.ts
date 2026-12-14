import { UserResponseDto } from '../../users';

export class AuthResponseDto {
  accessToken: string;
  tokenType: 'Bearer';
  /** Token lifetime as configured, e.g. "1h". */
  expiresIn: string;
  user: UserResponseDto;
}
