import router from '@adonisjs/core/services/router'
import { middleware } from '#start/kernel'

const ProductsController = () => import('#controllers/products/products_controller')

export function registerProductRoutes() {
  router
    .get('/products', [ProductsController, 'index'])
    .use(middleware.role({ roles: ['ADMIN', 'MANAGER', 'FINANCE'] }))
  router
    .post('/products', [ProductsController, 'store'])
    .use(middleware.role({ roles: ['ADMIN', 'MANAGER', 'FINANCE'] }))
  router
    .get('/products/:id', [ProductsController, 'show'])
    .use(middleware.role({ roles: ['ADMIN', 'MANAGER', 'FINANCE'] }))
  router
    .put('/products/:id', [ProductsController, 'update'])
    .use(middleware.role({ roles: ['ADMIN', 'MANAGER', 'FINANCE'] }))
  router
    .delete('/products/:id', [ProductsController, 'destroy'])
    .use(middleware.role({ roles: ['ADMIN', 'MANAGER', 'FINANCE'] }))
}
