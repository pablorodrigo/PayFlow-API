import router from '@adonisjs/core/services/router'
import env from '#start/env'
import AutoSwagger from 'adonis-autoswagger'
import swagger from '#config/swagger'
import { middleware } from '#start/kernel'
import { registerPublicRoutes } from './routes/public_routes.js'
import { registerGatewayRoutes } from './routes/gateway_routes.js'
import { registerUserRoutes } from './routes/user_routes.js'
import { registerProductRoutes } from './routes/product_routes.js'
import { registerClientRoutes } from './routes/client_routes.js'
import { registerTransactionRoutes } from './routes/transaction_routes.js'

registerPublicRoutes()

router
  .group(() => {
    registerGatewayRoutes()
    registerUserRoutes()
    registerProductRoutes()
    registerClientRoutes()
    registerTransactionRoutes()
  })
  .use(middleware.auth())

const shouldExposeSwagger =
  env.get('NODE_ENV') === 'development' || env.get('SWAGGER_ENABLED') === true

if (shouldExposeSwagger) {
  router.get('/swagger', async () => {
    return AutoSwagger.default.docs(router.toJSON(), swagger)
  })

  router.get('/docs', async () => {
    return AutoSwagger.default.ui('/swagger', swagger)
  })
}
