export const Role = {
  OWNER: 'OWNER',
  MANAGER: 'MANAGER',
  SALES: 'SALES',
  VIEWER: 'VIEWER',
  STAFF: 'STAFF',
} as const;

export type Role = (typeof Role)[keyof typeof Role];
