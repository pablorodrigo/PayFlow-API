export const USER_ROLES = ['ADMIN', 'MANAGER', 'FINANCE', 'USER'] as const

export type UserRole = (typeof USER_ROLES)[number]
