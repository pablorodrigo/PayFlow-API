import type { HttpContext } from '@adonisjs/core/http'
import Product from '#models/product'
import {
  createProductValidator,
  updateProductValidator,
} from '#validators/products/product_validator'

function parseId(id: string): number | null {
  const parsed = Number(id)
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return null
  }
  return parsed
}

export default class ProductsController {
  /**
   * @index
   * @summary Listar produtos
   * @description Retorna todos os produtos
   * @tag Products
   * @responseBody 200 - {"data":[{"id":1,"name":"Notebook","amount":500000}]}
   */
  async index({ serialize }: HttpContext) {
    const products = await Product.query().orderBy('id')
    return serialize(products)
  }

  /**
   * @show
   * @summary Detalhe de produto
   * @description Busca um produto pelo ID
   * @tag Products
   * @paramPath id - ID do produto - @type(number) @required
   * @responseBody 200 - {"data":{"id":1,"name":"Notebook","amount":500000}}
   */
  async show({ params, response, serialize }: HttpContext) {
    const productId = parseId(params.id)
    if (!productId) {
      return response.badRequest({ message: 'ID de produto inválido' })
    }

    const product = await Product.findOrFail(productId)
    return serialize(product)
  }

  /**
   * @store
   * @summary Criar produto
   * @description Cria um novo produto
   * @tag Products
   * @requestBody {"name":{"type":"string","example":"Teclado Mecânico"},"amount":{"type":"number","example":25990}}
   * @responseBody 201 - {"data":{"id":10,"name":"Teclado Mecânico","amount":25990}}
   */
  async store({ request, response, serialize }: HttpContext) {
    const payload = await request.validateUsing(createProductValidator)
    const product = await Product.create(payload)

    return response.created(serialize(product))
  }

  /**
   * @update
   * @summary Atualizar produto
   * @description Atualiza um produto existente
   * @tag Products
   * @paramPath id - ID do produto - @type(number) @required
   * @requestBody {"name":{"type":"string","example":"Teclado Mecânico RGB"},"amount":{"type":"number","example":29990}}
   * @responseBody 200 - {"data":{"id":10,"name":"Teclado Mecânico RGB","amount":29990}}
   */
  async update({ params, request, response, serialize }: HttpContext) {
    const productId = parseId(params.id)
    if (!productId) {
      return response.badRequest({ message: 'ID de produto inválido' })
    }

    const payload = await request.validateUsing(updateProductValidator)
    const product = await Product.findOrFail(productId)
    product.merge(payload)
    await product.save()

    return serialize(product)
  }

  /**
   * @destroy
   * @summary Remover produto
   * @description Exclui um produto pelo ID
   * @tag Products
   * @paramPath id - ID do produto - @type(number) @required
   * @responseBody 204 - {}
   */
  async destroy({ params, response }: HttpContext) {
    const productId = parseId(params.id)
    if (!productId) {
      return response.badRequest({ message: 'ID de produto inválido' })
    }

    const product = await Product.findOrFail(productId)
    await product.delete()

    return response.noContent()
  }
}
