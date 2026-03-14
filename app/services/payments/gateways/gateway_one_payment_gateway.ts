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
  const candidates = ['id', 'external_id', 'externalId', 'transaction_id', 'transactionId']

  for (const key of candidates) {
    const value = dictionary[key]
    if (typeof value === 'string' || typeof value === 'number') {
      return String(value)
    }
  }

  const nestedCandidates = ['transaction', 'data', 'result']
  for (const key of nestedCandidates) {
    const nested = dictionary[key]
    const nestedId = readExternalId(nested)
    if (nestedId) {
      return nestedId
    }
  }

  return null
}

export default class GatewayOnePaymentGateway implements PaymentGateway {
  private baseUrl = env.get('GATEWAY1_BASE_URL') ?? 'http://localhost:3001'
  private loginEmail = env.get('GATEWAY1_LOGIN_EMAIL') ?? 'dev@betalent.tech'
  private loginToken = env.get('GATEWAY1_LOGIN_TOKEN') ?? 'FEC9BB078BF338F464F96B48089EB498'

  private async getBearerToken() {
    const response = await fetch(`${this.baseUrl}/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: this.loginEmail,
        token: this.loginToken,
      }),
    })

    if (!response.ok) {
      return null
    }

    const json = await response.json()
    if (json && typeof json === 'object' && 'token' in json) {
      const token = (json as Record<string, unknown>).token
      if (typeof token === 'string') {
        return token
      }
    }

    return null
  }

  async charge(payload: GatewayChargePayload): Promise<GatewayChargeResult> {
    try {
      const bearerToken = await this.getBearerToken()

      if (!bearerToken) {
        return {
          success: false,
          error: 'Falha ao autenticar no gateway 1',
        }
      }

      const response = await fetch(`${this.baseUrl}/transactions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${bearerToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: payload.amount,
          name: payload.name,
          email: payload.email,
          cardNumber: payload.cardNumber,
          cvv: payload.cvv,
        }),
      })

      const json = await response.json().catch(() => null)

      if (!response.ok) {
        return {
          success: false,
          error: 'Gateway 1 recusou a transação',
          raw: json,
        }
      }

      const externalId = readExternalId(json)
      if (!externalId) {
        return {
          success: false,
          error: 'Gateway 1 retornou sucesso sem identificador da transação',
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
        error: `Erro de comunicação com gateway 1: ${error instanceof Error ? error.message : 'desconhecido'}`,
      }
    }
  }

  async refund(externalId: string): Promise<GatewayRefundResult> {
    try {
      const bearerToken = await this.getBearerToken()

      if (!bearerToken) {
        return {
          success: false,
          error: 'Falha ao autenticar no gateway 1 para reembolso',
        }
      }

      const response = await fetch(`${this.baseUrl}/transactions/${externalId}/charge_back`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${bearerToken}`,
        },
      })

      const json = await response.json().catch(() => null)
      if (!response.ok) {
        return {
          success: false,
          error: 'Gateway 1 recusou o reembolso',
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
        error: `Erro de comunicação com gateway 1: ${error instanceof Error ? error.message : 'desconhecido'}`,
      }
    }
  }
}
