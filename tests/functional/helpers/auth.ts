import User from '#models/user'

export type UserRole = 'ADMIN' | 'MANAGER' | 'FINANCE' | 'USER'

export function randomEmail(prefix: string) {
  return `${prefix}.${Date.now()}.${Math.floor(Math.random() * 10000)}@payflow.local`
}

export async function createAuthToken(role: UserRole) {
  const user = await User.create({
    email: randomEmail(role.toLowerCase()),
    password: '123456',
    role,
  })

  const token = await User.accessTokens.create(user, ['*'], {
    name: 'test-token',
  })

  return token.toJSON().token
}
