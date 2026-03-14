import router from '@adonisjs/core/services/router'
import { middleware } from '#start/kernel'

const GatewaysController = () => import('#controllers/gateways/gateways_controller')

export function registerGatewayRoutes() {
  router.get('/gateways', [GatewaysController, 'index']).use(middleware.role({ roles: ['ADMIN'] }))
  router
    .patch('/gateways/:id/active', [GatewaysController, 'updateActive'])
    .use(middleware.role({ roles: ['ADMIN'] }))
  router
    .patch('/gateways/:id/priority', [GatewaysController, 'updatePriority'])
    .use(middleware.role({ roles: ['ADMIN'] }))
}
