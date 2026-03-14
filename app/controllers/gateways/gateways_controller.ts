import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import Gateway from '#models/gateway'
import {
  updateGatewayActiveValidator,
  updateGatewayPriorityValidator,
} from '#validators/gateways/gateway_validator'

function parseId(id: string): number | null {
  const parsed = Number(id)
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return null
  }
  return parsed
}

export default class GatewaysController {
  /**
   * @index
   * @summary Listar gateways
   * @description Lista gateways ordenados por prioridade
   * @tag Gateways
   * @responseBody 200 - {"data":[{"id":1,"name":"Gateway 1","isActive":true,"priority":1}]}
   */
  async index({ serialize }: HttpContext) {
    const gateways = await Gateway.query().orderBy('priority')
    return serialize(gateways)
  }

  /**
   * @updateActive
   * @summary Ativar ou desativar gateway
   * @description Atualiza flag de ativação do gateway
   * @tag Gateways
   * @paramPath id - ID do gateway - @type(number) @required
   * @requestBody {"isActive":{"type":"boolean","example":true}}
   * @responseBody 200 - {"data":{"id":1,"name":"Gateway 1","isActive":true,"priority":1}}
   */
  async updateActive({ params, request, response, serialize }: HttpContext) {
    const gatewayId = parseId(params.id)
    if (!gatewayId) {
      return response.badRequest({ message: 'ID de gateway inválido' })
    }

    const payload = await request.validateUsing(updateGatewayActiveValidator)
    const gateway = await Gateway.findOrFail(gatewayId)
    gateway.isActive = payload.isActive
    await gateway.save()

    return serialize(gateway)
  }

  /**
   * @updatePriority
   * @summary Alterar prioridade de gateway
   * @description Troca prioridade do gateway informado, ajustando o gateway que estiver na posição alvo
   * @tag Gateways
   * @paramPath id - ID do gateway - @type(number) @required
   * @requestBody {"priority":{"type":"number","example":1}}
   * @responseBody 200 - {"data":{"id":2,"name":"Gateway 2","isActive":true,"priority":1}}
   */
  async updatePriority({ params, request, response, serialize }: HttpContext) {
    const gatewayId = parseId(params.id)
    if (!gatewayId) {
      return response.badRequest({ message: 'ID de gateway inválido' })
    }

    const payload = await request.validateUsing(updateGatewayPriorityValidator)
    const gateway = await Gateway.findOrFail(gatewayId)

    if (gateway.priority === payload.priority) {
      return serialize(gateway)
    }

    await db.transaction(async (trx) => {
      const currentPriority = gateway.priority
      const targetGateway = await Gateway.query({ client: trx })
        .where('priority', payload.priority)
        .whereNot('id', gateway.id)
        .first()

      gateway.useTransaction(trx)
      gateway.priority = 0
      await gateway.save()

      if (targetGateway) {
        targetGateway.useTransaction(trx)
        targetGateway.priority = currentPriority
        await targetGateway.save()
      }

      gateway.priority = payload.priority
      await gateway.save()
    })

    await gateway.refresh()
    return serialize(gateway)
  }
}
