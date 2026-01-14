export const Role = {
  OWNER: 'OWNER',
  STAFF: 'STAFF',
} as const;

export type Role = (typeof Role)[keyof typeof Role];
