import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import type User from '#models/user'
import type { UserRole } from '../enums/user_role.js'

export default class RoleMiddleware {
  async handle(
    ctx: HttpContext,
    next: NextFn,
    options: {
      roles: UserRole[]
    }
  ) {
    const user = ctx.auth.user as User | undefined

    if (!user) {
      return ctx.response.unauthorized({
        message: 'Usuário não autenticado',
      })
    }

    if (!options.roles.includes(user.role)) {
      return ctx.response.forbidden({
        message: 'Você não tem permissão para executar esta ação',
      })
    }

    return next()
  }
}
