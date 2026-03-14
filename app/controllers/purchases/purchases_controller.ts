import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import Client from '#models/client'
import Product from '#models/product'
import Transaction from '#models/transaction'
import { createPurchaseValidator } from '#validators/purchases/purchase_validator'
import ProcessPaymentService from '#services/payments/process_payment_service'

export default class PurchasesController {
  /**
   * @store
   * @summary Realizar compra
   * @description Cria transação local e tenta cobrança nos gateways ativos por ordem de prioridade
   * @tag Purchases
   * @requestBody {"clientName":{"type":"string","example":"João Silva"},"clientEmail":{"type":"string","format":"email","example":"joao@email.com"},"cardNumber":{"type":"string","example":"5569000000006063"},"cvv":{"type":"string","example":"010"},"items":{"type":"array","items":{"type":"object","properties":{"productId":{"type":"number","example":1},"quantity":{"type":"number","example":2}}}}}
   * @responseBody 201 - {"data":{"id":1,"status":"APPROVED","amount":2000}}
   * @responseBody 422 - {"message":"Não foi possível processar a cobrança em nenhum gateway ativo"}
   */
  async store({ request, response, serialize }: HttpContext) {
    const payload = await request.validateUsing(createPurchaseValidator)

    const mergedItems = payload.items.reduce<Map<number, number>>((acc, item) => {
      const current = acc.get(item.productId) ?? 0
      acc.set(item.productId, current + item.quantity)
      return acc
    }, new Map())

    const productIds = [...mergedItems.keys()]
    const products = await Product.query().whereIn('id', productIds)

    if (products.length !== productIds.length) {
      const existingIds = new Set(products.map((product) => product.id))
      const missingProductIds = productIds.filter((id) => !existingIds.has(id))

      return response.unprocessableEntity({
        message: 'Produtos inválidos informados na compra',
        missingProductIds,
      })
    }

    const amount = products.reduce((total, product) => {
      const quantity = mergedItems.get(product.id) ?? 0
      return total + product.amount * quantity
    }, 0)

    const client = await Client.updateOrCreate(
      { email: payload.clientEmail },
      {
        name: payload.clientName,
        email: payload.clientEmail,
      }
    )

    const transaction = await db.transaction(async (trx) => {
      const purchase = new Transaction()
      purchase.useTransaction(trx)
      purchase.clientId = client.id
      purchase.gatewayId = null
      purchase.externalId = null
      purchase.status = 'PENDING'
      purchase.amount = amount
      purchase.cardLastNumbers = payload.cardNumber.slice(-4)
      await purchase.save()

      const productAttachPayload = Object.fromEntries(
        [...mergedItems.entries()].map(([productId, quantity]) => [productId, { quantity }])
      )

      await purchase.related('products').attach(productAttachPayload)

      return purchase
    })

    const processPaymentService = new ProcessPaymentService()
    const paymentResult = await processPaymentService.process({
      transaction,
      cardNumber: payload.cardNumber,
      cvv: payload.cvv,
      clientName: client.name,
      clientEmail: client.email,
    })

    if (paymentResult.success) {
      transaction.gatewayId = paymentResult.gatewayId
      transaction.externalId = paymentResult.externalId
      transaction.status = 'APPROVED'
    } else {
      transaction.status = 'FAILED'
    }

    await transaction.save()

    await transaction.load('client')
    await transaction.load('gateway')
    await transaction.load('products')

    if (!paymentResult.success) {
      return response.unprocessableEntity({
        message: 'Não foi possível processar a cobrança em nenhum gateway ativo',
        attempts: paymentResult.attempts,
        data: serialize.withoutWrapping(transaction),
      })
    }

    return response.created(serialize(transaction))
  }
}
