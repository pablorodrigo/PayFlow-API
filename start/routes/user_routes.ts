import router from '@adonisjs/core/services/router'
import { middleware } from '#start/kernel'

const UsersController = () => import('#controllers/users/users_controller')

export function registerUserRoutes() {
  router
    .get('/users', [UsersController, 'index'])
    .use(middleware.role({ roles: ['ADMIN', 'MANAGER'] }))
  router
    .post('/users', [UsersController, 'store'])
    .use(middleware.role({ roles: ['ADMIN', 'MANAGER'] }))
  router
    .get('/users/:id', [UsersController, 'show'])
    .use(middleware.role({ roles: ['ADMIN', 'MANAGER'] }))
  router
    .put('/users/:id', [UsersController, 'update'])
    .use(middleware.role({ roles: ['ADMIN', 'MANAGER'] }))
  router
    .delete('/users/:id', [UsersController, 'destroy'])
    .use(middleware.role({ roles: ['ADMIN', 'MANAGER'] }))
}
