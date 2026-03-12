import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'

export default class ForceJsonResponseMiddleware {
  handle(ctx: HttpContext, next: NextFn) {
    const routePath = ctx.request.url()

    if (routePath.startsWith('/docs') || routePath.startsWith('/swagger')) {
      return next()
    }

    ctx.request.request.headers.accept = 'application/json'
    return next()
  }
}
