import type { HttpContext } from '@adonisjs/core/http'
import Transaction from '#models/transaction'
import RefundPaymentService from '#services/payments/refund_payment_service'

function parseId(id: string): number | null {
  const parsed = Number(id)
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return null
  }
  return parsed
}

export default class TransactionsController {
  /**
   * @index
   * @summary Listar compras
   * @description Retorna todas as compras com cliente, gateway e produtos
   * @tag Transactions
   * @responseBody 200 - {"data":[{"id":1,"status":"APPROVED","amount":2000}]}
   */
  async index({ serialize }: HttpContext) {
    const transactions = await Transaction.query()
      .orderBy('id', 'desc')
      .preload('client')
      .preload('gateway')
      .preload('products')

    return serialize(transactions)
  }

  /**
   * @show
   * @summary Detalhe de compra
   * @description Retorna uma compra específica com seus relacionamentos
   * @tag Transactions
   * @paramPath id - ID da compra - @type(number) @required
   * @responseBody 200 - {"data":{"id":1,"status":"APPROVED","amount":2000}}
   */
  async show({ params, response, serialize }: HttpContext) {
    const transactionId = parseId(params.id)
    if (!transactionId) {
      return response.badRequest({ message: 'ID de compra inválido' })
    }

    const transaction = await Transaction.query()
      .where('id', transactionId)
      .preload('client')
      .preload('gateway')
      .preload('products')
      .firstOrFail()

    return serialize(transaction)
  }

  /**
   * @refund
   * @summary Reembolsar compra
   * @description Solicita reembolso no gateway de origem da transação
   * @tag Transactions
   * @paramPath id - ID da compra - @type(number) @required
   * @responseBody 200 - {"data":{"id":1,"status":"REFUNDED","amount":2000}}
   * @responseBody 409 - {"message":"Compra já foi reembolsada"}
   */
  async refund({ params, response, serialize }: HttpContext) {
    const transactionId = parseId(params.id)
    if (!transactionId) {
      return response.badRequest({ message: 'ID de compra inválido' })
    }

    const transaction = await Transaction.findOrFail(transactionId)

    if (transaction.status === 'REFUNDED') {
      return response.conflict({
        message: 'Compra já foi reembolsada',
      })
    }

    if (transaction.status !== 'APPROVED') {
      return response.conflict({
        message: 'Somente compras aprovadas podem ser reembolsadas',
      })
    }

    if (!transaction.gatewayId || !transaction.externalId) {
      return response.unprocessableEntity({
        message: 'Transação sem referência de gateway para reembolso',
      })
    }

    await transaction.load('gateway')

    const refundPaymentService = new RefundPaymentService()
    const refundResult = await refundPaymentService.refund(
      transaction.gateway,
      transaction.externalId
    )

    if (!refundResult.success) {
      return response.badGateway({
        message: refundResult.error ?? 'Falha ao realizar reembolso no gateway',
      })
    }

    transaction.status = 'REFUNDED'
    await transaction.save()

    await transaction.load('client')
    await transaction.load('gateway')
    await transaction.load('products')

    return serialize(transaction)
  }
}
