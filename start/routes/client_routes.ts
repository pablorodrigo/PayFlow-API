import router from '@adonisjs/core/services/router'

const ClientsController = () => import('#controllers/clients/clients_controller')

export function registerClientRoutes() {
  router.get('/clients', [ClientsController, 'index'])
  router.get('/clients/:id', [ClientsController, 'show'])
}
