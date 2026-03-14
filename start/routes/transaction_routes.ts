import router from '@adonisjs/core/services/router'
import { middleware } from '#start/kernel'

const TransactionsController = () => import('#controllers/transactions/transactions_controller')

export function registerTransactionRoutes() {
  router.get('/transactions', [TransactionsController, 'index'])
  router.get('/transactions/:id', [TransactionsController, 'show'])
  router
    .post('/transactions/:id/refund', [TransactionsController, 'refund'])
    .use(middleware.role({ roles: ['ADMIN', 'FINANCE'] }))
}
