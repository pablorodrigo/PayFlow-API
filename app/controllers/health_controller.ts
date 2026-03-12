import type { HttpContext } from '@adonisjs/core/http'

export default class HealthController {
  /**
   * @show
   * @summary Server Status
   * @description Verificar status do servidor
   * @tag Health
   * @responseBody 200 - {"status":"ok"}
   */
  async show({}: HttpContext) {
    return { status: 'ok' }
  }
}
