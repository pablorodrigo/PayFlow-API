export const TRANSACTION_STATUSES = [
  'PENDING',
  'APPROVED',
  'DECLINED',
  'FAILED',
  'REFUNDED',
] as const

export type TransactionStatus = (typeof TRANSACTION_STATUSES)[number]
