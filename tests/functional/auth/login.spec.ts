import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import User from '#models/user'
import { randomEmail } from '../helpers/auth.js'

test.group('Auth login', (group) => {
  group.setup(() => testUtils.db().truncate())
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('deve autenticar e retornar token bearer', async ({ client, assert }) => {
    const email = randomEmail('admin')
    await User.create({
      email,
      password: '123456',
      role: 'ADMIN',
    })

    const response = await client.post('/auth/login').json({
      email,
      password: '123456',
    })

    response.assertStatus(200)
    response.assertBodyContains({
      data: {
        user: {
          email,
          role: 'ADMIN',
        },
      },
    })

    assert.isString(response.body().data.token.token)
    assert.equal(response.body().data.token.type, 'bearer')
  })

  test('deve retornar 401 para credenciais inválidas', async ({ client }) => {
    const response = await client.post('/auth/login').json({
      email: randomEmail('missing'),
      password: '123456',
    })

    response.assertStatus(401)
    response.assertBodyContains({
      message: 'Credenciais inválidas',
    })
  })
})
