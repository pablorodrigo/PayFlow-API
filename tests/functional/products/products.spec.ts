import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import Product from '#models/product'
import { createAuthToken } from '../helpers/auth.js'

test.group('Products CRUD and roles', (group) => {
  group.setup(() => testUtils.db().truncate())
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('FINANCE deve executar CRUD completo de produtos', async ({ client, assert }) => {
    const token = await createAuthToken('FINANCE')

    const createResponse = await client
      .post('/products')
      .header('Authorization', `Bearer ${token}`)
      .json({
        name: 'Produto CRUD',
        amount: 2500,
      })

    createResponse.assertStatus(201)

    const createdProduct = await Product.findByOrFail('name', 'Produto CRUD')
    assert.equal(createdProduct.amount, 2500)

    const listResponse = await client.get('/products').header('Authorization', `Bearer ${token}`)
    listResponse.assertStatus(200)

    const showResponse = await client
      .get(`/products/${createdProduct.id}`)
      .header('Authorization', `Bearer ${token}`)
    showResponse.assertStatus(200)

    const updateResponse = await client
      .put(`/products/${createdProduct.id}`)
      .header('Authorization', `Bearer ${token}`)
      .json({
        name: 'Produto CRUD Atualizado',
        amount: 3900,
      })

    updateResponse.assertStatus(200)

    await createdProduct.refresh()
    assert.equal(createdProduct.name, 'Produto CRUD Atualizado')
    assert.equal(createdProduct.amount, 3900)

    const deleteResponse = await client
      .delete(`/products/${createdProduct.id}`)
      .header('Authorization', `Bearer ${token}`)

    deleteResponse.assertStatus(204)

    const deletedProduct = await Product.find(createdProduct.id)
    assert.isNull(deletedProduct)
  })

  test('USER não pode acessar CRUD de produtos', async ({ client }) => {
    const token = await createAuthToken('USER')

    const response = await client
      .post('/products')
      .header('Authorization', `Bearer ${token}`)
      .json({
        name: 'Produto Sem Permissão',
        amount: 1000,
      })

    response.assertStatus(403)
    response.assertBodyContains({
      message: 'Você não tem permissão para executar esta ação',
    })
  })
})
