import router from '@adonisjs/core/services/router'
import env from '#start/env'
import AutoSwagger from 'adonis-autoswagger'
import swagger from '#config/swagger'

const HealthController = () => import('#controllers/health_controller')

router.get('/', [HealthController, 'show'])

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
