import type { HttpContext } from '@adonisjs/core/http'
import User from '#models/user'
import { errors as authErrors } from '@adonisjs/auth'
import { loginValidator } from '#validators/auth/auth_validator'

export default class AuthController {
  /**
   * @login
   * @summary Realizar login
   * @description Autentica um usuário e retorna token Bearer para rotas privadas
   * @tag Auth
   * @requestBody {"email":{"type":"string","format":"email","example":"admin@payflow.local"},"password":{"type":"string","example":"123456"}}
   * @responseBody 200 - {"data":{"user":{"id":1,"email":"admin@payflow.local","role":"ADMIN"},"token":{"type":"bearer","token":"oat_xxx"}}}
   * @responseBody 401 - {"message":"Credenciais inválidas"}
   */
  async login({ request, response, serialize }: HttpContext) {
    const payload = await request.validateUsing(loginValidator)

    try {
      const user = await User.verifyCredentials(payload.email, payload.password)
      const token = await User.accessTokens.create(user, ['*'], {
        name: 'api-token',
      })

      return response.ok(
        serialize({
          user,
          token: token.toJSON(),
        })
      )
    } catch (error) {
      if (error instanceof authErrors.E_INVALID_CREDENTIALS) {
        return response.unauthorized({
          message: 'Credenciais inválidas',
        })
      }

      throw error
    }
  }
}
