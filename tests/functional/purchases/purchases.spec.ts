import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import Gateway from '#models/gateway'
import Product from '#models/product'
import Transaction from '#models/transaction'
import GatewayOnePaymentGateway from '#services/payments/gateways/gateway_one_payment_gateway'
import GatewayTwoPaymentGateway from '#services/payments/gateways/gateway_two_payment_gateway'
import { randomEmail } from '../helpers/auth.js'

test.group('Purchases fallback', (group) => {
  group.setup(() => testUtils.db().truncate())
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('deve aprovar compra no gateway 2 quando gateway 1 falhar', async ({ client, assert }) => {
    const gateway1 = await Gateway.create({ name: 'Gateway 1', isActive: true, priority: 1 })
    const gateway2 = await Gateway.create({ name: 'Gateway 2', isActive: true, priority: 2 })
    const product = await Product.create({ name: 'Produto Teste', amount: 1500 })

    const originalGatewayOneCharge = GatewayOnePaymentGateway.prototype.charge
    const originalGatewayTwoCharge = GatewayTwoPaymentGateway.prototype.charge

    GatewayOnePaymentGateway.prototype.charge = async () => ({
      success: false,
      error: 'Falha simulada no gateway 1',
    })

    GatewayTwoPaymentGateway.prototype.charge = async () => ({
      success: true,
      externalId: 'gw2-success-id',
      raw: { id: 'gw2-success-id' },
    })

    try {
      const response = await client.post('/purchases').json({
        clientName: 'Cliente Teste',
        clientEmail: randomEmail('cliente'),
        cardNumber: '5569000000006063',
        cvv: '010',
        items: [{ productId: product.id, quantity: 2 }],
      })

      response.assertStatus(201)

      const persistedTransaction = await Transaction.query().orderBy('id', 'desc').firstOrFail()
      assert.equal(persistedTransaction.status, 'APPROVED')
      assert.equal(persistedTransaction.gatewayId, gateway2.id)
      assert.equal(persistedTransaction.externalId, 'gw2-success-id')
      assert.notEqual(persistedTransaction.gatewayId, gateway1.id)
    } finally {
      GatewayOnePaymentGateway.prototype.charge = originalGatewayOneCharge
      GatewayTwoPaymentGateway.prototype.charge = originalGatewayTwoCharge
    }
  })

  test('deve retornar 422 quando todos os gateways falham', async ({ client, assert }) => {
    await Gateway.create({ name: 'Gateway 1', isActive: true, priority: 1 })
    await Gateway.create({ name: 'Gateway 2', isActive: true, priority: 2 })
    const product = await Product.create({ name: 'Produto Falha', amount: 2000 })

    const originalGatewayOneCharge = GatewayOnePaymentGateway.prototype.charge
    const originalGatewayTwoCharge = GatewayTwoPaymentGateway.prototype.charge

    GatewayOnePaymentGateway.prototype.charge = async () => ({
      success: false,
      error: 'Falha simulada no gateway 1',
    })

    GatewayTwoPaymentGateway.prototype.charge = async () => ({
      success: false,
      error: 'Falha simulada no gateway 2',
    })

    try {
      const response = await client.post('/purchases').json({
        clientName: 'Cliente Falha',
        clientEmail: randomEmail('cliente'),
        cardNumber: '5569000000006063',
        cvv: '010',
        items: [{ productId: product.id, quantity: 1 }],
      })

      response.assertStatus(422)
      response.assertBodyContains({
        message: 'Não foi possível processar a cobrança em nenhum gateway ativo',
      })

      assert.lengthOf(response.body().attempts, 2)
      assert.equal(response.body().attempts[0].success, false)
      assert.equal(response.body().attempts[1].success, false)
    } finally {
      GatewayOnePaymentGateway.prototype.charge = originalGatewayOneCharge
      GatewayTwoPaymentGateway.prototype.charge = originalGatewayTwoCharge
    }
  })
})
