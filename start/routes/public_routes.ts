import router from '@adonisjs/core/services/router'

const HealthController = () => import('#controllers/health/health_controller')
const AuthController = () => import('#controllers/auth/auth_controller')
const PurchasesController = () => import('#controllers/purchases/purchases_controller')

export function registerPublicRoutes() {
  router.get('/', [HealthController, 'show'])
  router.post('/auth/login', [AuthController, 'login'])
  router.post('/purchases', [PurchasesController, 'store'])
}
