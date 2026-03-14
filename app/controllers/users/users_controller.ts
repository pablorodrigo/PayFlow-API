import type { HttpContext } from '@adonisjs/core/http'
import User from '#models/user'
import { createUserValidator, updateUserValidator } from '#validators/users/user_validator'

function parseId(id: string): number | null {
  const parsed = Number(id)
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return null
  }
  return parsed
}

export default class UsersController {
  /**
   * @index
   * @summary Listar usuários
   * @description Retorna todos os usuários cadastrados
   * @tag Users
   * @responseBody 200 - {"data":[{"id":1,"email":"admin@payflow.local","role":"ADMIN"}]}
   */
  async index({ serialize }: HttpContext) {
    const users = await User.query().orderBy('id')
    return serialize(users)
  }

  /**
   * @show
   * @summary Detalhe de usuário
   * @description Busca um usuário pelo ID
   * @tag Users
   * @paramPath id - ID do usuário - @type(number) @required
   * @responseBody 200 - {"data":{"id":1,"email":"admin@payflow.local","role":"ADMIN"}}
   */
  async show({ params, response, serialize }: HttpContext) {
    const userId = parseId(params.id)
    if (!userId) {
      return response.badRequest({ message: 'ID de usuário inválido' })
    }

    const user = await User.findOrFail(userId)
    return serialize(user)
  }

  /**
   * @store
   * @summary Criar usuário
   * @description Cria um novo usuário
   * @tag Users
   * @requestBody {"email":{"type":"string","format":"email","example":"manager@payflow.local"},"password":{"type":"string","example":"123456"},"role":{"type":"string","enum":["ADMIN","MANAGER","FINANCE","USER"],"example":"MANAGER"}}
   * @responseBody 201 - {"data":{"id":2,"email":"manager@payflow.local","role":"MANAGER"}}
   */
  async store({ request, response, serialize }: HttpContext) {
    const payload = await request.validateUsing(createUserValidator)

    const user = await User.create(payload)
    return response.created(serialize(user))
  }

  /**
   * @update
   * @summary Atualizar usuário
   * @description Atualiza campos de um usuário existente
   * @tag Users
   * @paramPath id - ID do usuário - @type(number) @required
   * @requestBody {"email":{"type":"string","format":"email","example":"novo@email.com"},"password":{"type":"string","example":"123456"},"role":{"type":"string","enum":["ADMIN","MANAGER","FINANCE","USER"],"example":"FINANCE"}}
   * @responseBody 200 - {"data":{"id":2,"email":"novo@email.com","role":"FINANCE"}}
   */
  async update({ params, request, response, serialize }: HttpContext) {
    const userId = parseId(params.id)
    if (!userId) {
      return response.badRequest({ message: 'ID de usuário inválido' })
    }

    const payload = await request.validateUsing(updateUserValidator)
    const user = await User.findOrFail(userId)

    user.merge(payload)
    await user.save()

    return serialize(user)
  }

  /**
   * @destroy
   * @summary Remover usuário
   * @description Exclui um usuário pelo ID
   * @tag Users
   * @paramPath id - ID do usuário - @type(number) @required
   * @responseBody 204 - {}
   */
  async destroy({ params, response }: HttpContext) {
    const userId = parseId(params.id)
    if (!userId) {
      return response.badRequest({ message: 'ID de usuário inválido' })
    }

    const user = await User.findOrFail(userId)
    await user.delete()

    return response.noContent()
  }
}
