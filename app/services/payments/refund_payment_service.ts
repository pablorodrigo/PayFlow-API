import type Gateway from '#models/gateway'
import { resolveGatewayAdapter } from './gateway_resolver_service.js'

export type RefundPaymentResult = {
  success: boolean
  error?: string
}

export default class RefundPaymentService {
  async refund(gateway: Gateway, externalId: string): Promise<RefundPaymentResult> {
    const adapter = resolveGatewayAdapter(gateway)

    if (!adapter) {
      return {
        success: false,
        error: 'Gateway da transação não é suportado para reembolso',
      }
    }

    const result = await adapter.refund(externalId)

    if (!result.success) {
      return {
        success: false,
        error: result.error ?? 'Falha ao solicitar reembolso no gateway',
      }
    }

    return { success: true }
  }
}
