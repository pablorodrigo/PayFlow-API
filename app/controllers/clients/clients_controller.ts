import type { HttpContext } from '@adonisjs/core/http'
import Client from '#models/client'

function parseId(id: string): number | null {
  const parsed = Number(id)
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return null
  }
  return parsed
}

export default class ClientsController {
  /**
   * @index
   * @summary Listar clientes
   * @description Retorna clientes com suas transações
   * @tag Clients
   * @responseBody 200 - {"data":[{"id":1,"name":"João Silva","email":"joao@email.com"}]}
   */
  async index({ serialize }: HttpContext) {
    const clients = await Client.query().orderBy('id').preload('transactions')
    return serialize(clients)
  }

  /**
   * @show
   * @summary Detalhe de cliente
   * @description Retorna cliente e todas as compras relacionadas
   * @tag Clients
   * @paramPath id - ID do cliente - @type(number) @required
   * @responseBody 200 - {"data":{"id":1,"name":"João Silva","email":"joao@email.com"}}
   */
  async show({ params, response, serialize }: HttpContext) {
    const clientId = parseId(params.id)
    if (!clientId) {
      return response.badRequest({ message: 'ID de cliente inválido' })
    }

    const client = await Client.query()
      .where('id', clientId)
      .preload('transactions', (transactionsQuery) => {
        transactionsQuery.preload('gateway').preload('products')
      })
      .firstOrFail()

    return serialize(client)
  }
}
