import type Gateway from '#models/gateway'
import type { PaymentGateway } from './contracts/payment_gateway.js'
import GatewayOnePaymentGateway from './gateways/gateway_one_payment_gateway.js'
import GatewayTwoPaymentGateway from './gateways/gateway_two_payment_gateway.js'

function normalize(name: string) {
  return name.trim().toLowerCase()
}

export function resolveGatewayAdapter(gateway: Gateway): PaymentGateway | null {
  const normalizedName = normalize(gateway.name)

  if (normalizedName.includes('gateway 1') || normalizedName.includes('gateway1')) {
    return new GatewayOnePaymentGateway()
  }

  if (normalizedName.includes('gateway 2') || normalizedName.includes('gateway2')) {
    return new GatewayTwoPaymentGateway()
  }

  return null
}
