import type { Role } from './roles';
import type { TokenType } from './auth.constants';

export type JwtPayload = {
  sub: string;
  companyId: string;
  role: Role;
  sessionId: string;
  type: TokenType;
};

export type AuthenticatedUser = {
  userId: string;
  companyId: string;
  role: Role;
  sessionId: string;
};
