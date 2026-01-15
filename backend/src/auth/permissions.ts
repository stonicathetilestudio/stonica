export const Permission = {
  TILES_WRITE: 'TILES_WRITE',
  STOCK_WRITE: 'STOCK_WRITE',
  ESTIMATES_RUN: 'ESTIMATES_RUN',
  PDF_GENERATE: 'PDF_GENERATE',
  USERS_MANAGE: 'USERS_MANAGE',
  PERMISSIONS_MANAGE: 'PERMISSIONS_MANAGE',
} as const;

export type Permission = (typeof Permission)[keyof typeof Permission];
