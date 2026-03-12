import path from 'node:path'
import url from 'node:url'

export default {
  path: path.dirname(url.fileURLToPath(import.meta.url)) + '/../',
  info: {
    title: 'PayFlow API',
    version: '1.0.0',
    description: 'API documentation for PayFlow services',
  },
  tagIndex: 1,
  snakeCase: false,
  debug: false,
  productionEnv: 'production',
  ignore: ['/swagger', '/docs'],
  preferredPutPatch: 'PUT',
  persistAuthorization: true,
  common: {
    parameters: {},
    headers: {},
  },
  securitySchemes: {
    BearerAuth: {
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
    },
  },
  authMiddlewares: ['auth', 'auth:api'],
  defaultSecurityScheme: 'BearerAuth',
}
