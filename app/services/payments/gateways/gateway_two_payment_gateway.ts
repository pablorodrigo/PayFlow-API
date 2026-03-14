import env from '#start/env'
import type {
  GatewayChargePayload,
  GatewayChargeResult,
  GatewayRefundResult,
  PaymentGateway,
} from '../contracts/payment_gateway.js'

function readExternalId(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') {
    return null
  }

  const dictionary = payload as Record<string, unknown>
  const candidates = ['id', 'external_id', 'externalId', 'transacaoId', 'transactionId']

  for (const key of candidates) {
    const value = dictionary[key]
    if (typeof value === 'string' || typeof value === 'number') {
      return String(value)
    }
  }

  const nestedCandidates = ['transacao', 'data', 'result']
  for (const key of nestedCandidates) {
    const nested = dictionary[key]
    const nestedId = readExternalId(nested)
    if (nestedId) {
      return nestedId
    }
  }

  return null
}

export default class GatewayTwoPaymentGateway implements PaymentGateway {
  private baseUrl = env.get('GATEWAY2_BASE_URL') ?? 'http://localhost:3002'
  private authToken = env.get('GATEWAY2_AUTH_TOKEN') ?? 'tk_f2198cc671b5289fa856'
  private authSecret = env.get('GATEWAY2_AUTH_SECRET') ?? '3d15e8ed6131446ea7e3456728b1211f'

  private requestHeaders() {
    return {
      'Content-Type': 'application/json',
      'Gateway-Auth-Token': this.authToken,
      'Gateway-Auth-Secret': this.authSecret,
    }
  }

  async charge(payload: GatewayChargePayload): Promise<GatewayChargeResult> {
    try {
      const response = await fetch(`${this.baseUrl}/transacoes`, {
        method: 'POST',
        headers: this.requestHeaders(),
        body: JSON.stringify({
          valor: payload.amount,
          nome: payload.name,
          email: payload.email,
          numeroCartao: payload.cardNumber,
          cvv: payload.cvv,
        }),
      })

      const json = await response.json().catch(() => null)

      if (!response.ok) {
        return {
          success: false,
          error: 'Gateway 2 recusou a transação',
          raw: json,
        }
      }

      const externalId = readExternalId(json)
      if (!externalId) {
        return {
          success: false,
          error: 'Gateway 2 retornou sucesso sem identificador da transação',
          raw: json,
        }
      }

      return {
        success: true,
        externalId,
        raw: json,
      }
    } catch (error) {
      return {
        success: false,
        error: `Erro de comunicação com gateway 2: ${error instanceof Error ? error.message : 'desconhecido'}`,
      }
    }
  }

  async refund(externalId: string): Promise<GatewayRefundResult> {
    try {
      const response = await fetch(`${this.baseUrl}/transacoes/reembolso`, {
        method: 'POST',
        headers: this.requestHeaders(),
        body: JSON.stringify({
          id: externalId,
        }),
      })

      const json = await response.json().catch(() => null)
      if (!response.ok) {
        return {
          success: false,
          error: 'Gateway 2 recusou o reembolso',
          raw: json,
        }
      }

      return {
        success: true,
        raw: json,
      }
    } catch (error) {
      return {
        success: false,
        error: `Erro de comunicação com gateway 2: ${error instanceof Error ? error.message : 'desconhecido'}`,
      }
    }
  }
}
