export type { AuthUser, JwtPayload } from '../../../common/types/auth-user';

export interface IssuedToken {
  accessToken: string;
  expiresIn: string;
}
