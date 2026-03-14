import Gateway from '#models/gateway'
import type Transaction from '#models/transaction'
import { resolveGatewayAdapter } from './gateway_resolver_service.js'

type ProcessPaymentInput = {
  transaction: Transaction
  cardNumber: string
  cvv: string
  clientName: string
  clientEmail: string
}

type GatewayAttempt = {
  gatewayId: number
  gatewayName: string
  success: boolean
  error?: string
}

export type ProcessPaymentResult =
  | {
      success: true
      gatewayId: number
      externalId: string
      attempts: GatewayAttempt[]
    }
  | {
      success: false
      attempts: GatewayAttempt[]
    }

export default class ProcessPaymentService {
  async process(input: ProcessPaymentInput): Promise<ProcessPaymentResult> {
    const gateways = await Gateway.query().where('is_active', true).orderBy('priority')
    const attempts: GatewayAttempt[] = []

    for (const gateway of gateways) {
      const adapter = resolveGatewayAdapter(gateway)

      if (!adapter) {
        attempts.push({
          gatewayId: gateway.id,
          gatewayName: gateway.name,
          success: false,
          error: 'Gateway não implementado',
        })
        continue
      }

      const result = await adapter.charge({
        amount: input.transaction.amount,
        name: input.clientName,
        email: input.clientEmail,
        cardNumber: input.cardNumber,
        cvv: input.cvv,
      })

      if (result.success && result.externalId) {
        attempts.push({
          gatewayId: gateway.id,
          gatewayName: gateway.name,
          success: true,
        })

        return {
          success: true,
          gatewayId: gateway.id,
          externalId: result.externalId,
          attempts,
        }
      }

      attempts.push({
        gatewayId: gateway.id,
        gatewayName: gateway.name,
        success: false,
        error: result.error ?? 'Falha desconhecida no gateway',
      })
    }

    return {
      success: false,
      attempts,
    }
  }
}
