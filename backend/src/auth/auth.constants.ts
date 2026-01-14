export const AUTH_STRATEGY_JWT = 'jwt';

export const TOKEN_TYPE_ACCESS = 'access' as const;
export const TOKEN_TYPE_REFRESH = 'refresh' as const;

export type TokenType = typeof TOKEN_TYPE_ACCESS | typeof TOKEN_TYPE_REFRESH;
