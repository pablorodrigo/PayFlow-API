import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import Gateway from '#models/gateway'
import { createAuthToken } from '../helpers/auth.js'

test.group('Gateway rules', (group) => {
  group.setup(() => testUtils.db().truncate())
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('deve ativar/desativar gateway com ADMIN', async ({ client, assert }) => {
    const token = await createAuthToken('ADMIN')
    const gateway = await Gateway.create({ name: 'Gateway 1', isActive: true, priority: 1 })

    const response = await client
      .patch(`/gateways/${gateway.id}/active`)
      .header('Authorization', `Bearer ${token}`)
      .json({ isActive: false })

    response.assertStatus(200)
    await gateway.refresh()
    assert.equal(gateway.isActive, false)
  })

  test('deve trocar prioridade entre gateways', async ({ client, assert }) => {
    const token = await createAuthToken('ADMIN')
    const gateway1 = await Gateway.create({ name: 'Gateway 1', isActive: true, priority: 1 })
    const gateway2 = await Gateway.create({ name: 'Gateway 2', isActive: true, priority: 2 })

    const response = await client
      .patch(`/gateways/${gateway1.id}/priority`)
      .header('Authorization', `Bearer ${token}`)
      .json({ priority: 2 })

    response.assertStatus(200)
    await gateway1.refresh()
    await gateway2.refresh()

    assert.equal(gateway1.priority, 2)
    assert.equal(gateway2.priority, 1)
  })
})
