import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import Gateway from '#models/gateway'
import Client from '#models/client'
import Transaction from '#models/transaction'
import GatewayOnePaymentGateway from '#services/payments/gateways/gateway_one_payment_gateway'
import { createAuthToken, randomEmail } from '../helpers/auth.js'

test.group('Transactions refund and roles', (group) => {
  group.setup(() => testUtils.db().truncate())
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('deve bloquear reembolso para role USER', async ({ client }) => {
    const token = await createAuthToken('USER')
    const gateway = await Gateway.create({ name: 'Gateway 1', isActive: true, priority: 1 })
    const clientRecord = await Client.create({
      name: 'Cliente Restrito',
      email: randomEmail('restricted'),
    })

    const transaction = await Transaction.create({
      clientId: clientRecord.id,
      gatewayId: gateway.id,
      externalId: 'ext-refund-1',
      status: 'APPROVED',
      amount: 5000,
      cardLastNumbers: '6063',
    })

    const response = await client
      .post(`/transactions/${transaction.id}/refund`)
      .header('Authorization', `Bearer ${token}`)

    response.assertStatus(403)
    response.assertBodyContains({
      message: 'Você não tem permissão para executar esta ação',
    })
  })

  test('deve permitir reembolso para role FINANCE', async ({ client, assert }) => {
    const token = await createAuthToken('FINANCE')
    const gateway = await Gateway.create({ name: 'Gateway 1', isActive: true, priority: 1 })

    const clientRecord = await Client.create({
      name: 'Cliente Reembolso',
      email: randomEmail('refund'),
    })

    const transaction = await Transaction.create({
      clientId: clientRecord.id,
      gatewayId: gateway.id,
      externalId: 'ext-refund-2',
      status: 'APPROVED',
      amount: 9000,
      cardLastNumbers: '6063',
    })

    const originalGatewayOneRefund = GatewayOnePaymentGateway.prototype.refund
    GatewayOnePaymentGateway.prototype.refund = async () => ({
      success: true,
      raw: { status: 'ok' },
    })

    try {
      const response = await client
        .post(`/transactions/${transaction.id}/refund`)
        .header('Authorization', `Bearer ${token}`)

      response.assertStatus(200)
      assert.equal(response.body().data.status, 'REFUNDED')
    } finally {
      GatewayOnePaymentGateway.prototype.refund = originalGatewayOneRefund
    }
  })
})
