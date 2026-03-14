export type GatewayChargePayload = {
  amount: number
  name: string
  email: string
  cardNumber: string
  cvv: string
}

export type GatewayChargeResult = {
  success: boolean
  externalId?: string
  error?: string
  raw?: unknown
}

export type GatewayRefundResult = {
  success: boolean
  error?: string
  raw?: unknown
}

export interface PaymentGateway {
  charge(payload: GatewayChargePayload): Promise<GatewayChargeResult>
  refund(externalId: string): Promise<GatewayRefundResult>
}
