import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import User from '#models/user'
import { createAuthToken, randomEmail } from '../helpers/auth.js'

test.group('Users CRUD and roles', (group) => {
  group.setup(() => testUtils.db().truncate())
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('MANAGER deve executar CRUD completo de usuários', async ({ client, assert }) => {
    const token = await createAuthToken('MANAGER')
    const createEmail = randomEmail('crud-user')

    const createResponse = await client
      .post('/users')
      .header('Authorization', `Bearer ${token}`)
      .json({
        email: createEmail,
        password: '123456',
        role: 'USER',
      })

    createResponse.assertStatus(201)

    const createdUser = await User.findByOrFail('email', createEmail)
    assert.equal(createdUser.role, 'USER')

    const listResponse = await client.get('/users').header('Authorization', `Bearer ${token}`)
    listResponse.assertStatus(200)

    const showResponse = await client
      .get(`/users/${createdUser.id}`)
      .header('Authorization', `Bearer ${token}`)
    showResponse.assertStatus(200)

    const updatedEmail = randomEmail('updated-user')
    const updateResponse = await client
      .put(`/users/${createdUser.id}`)
      .header('Authorization', `Bearer ${token}`)
      .json({
        email: updatedEmail,
        role: 'FINANCE',
      })

    updateResponse.assertStatus(200)

    await createdUser.refresh()
    assert.equal(createdUser.email, updatedEmail)
    assert.equal(createdUser.role, 'FINANCE')

    const deleteResponse = await client
      .delete(`/users/${createdUser.id}`)
      .header('Authorization', `Bearer ${token}`)

    deleteResponse.assertStatus(204)

    const deletedUser = await User.find(createdUser.id)
    assert.isNull(deletedUser)
  })

  test('USER não pode acessar CRUD de usuários', async ({ client }) => {
    const token = await createAuthToken('USER')

    const response = await client.get('/users').header('Authorization', `Bearer ${token}`)

    response.assertStatus(403)
    response.assertBodyContains({
      message: 'Você não tem permissão para executar esta ação',
    })
  })
})
