import { randomUUID } from 'node:crypto'
import { createServer } from 'node:http'

const removeAuth = String(process.env.REMOVE_AUTH ?? 'false').toLowerCase() === 'true'

const gateway1Creds = {
  email: process.env.GATEWAY1_LOGIN_EMAIL ?? 'dev@betalent.tech',
  token: process.env.GATEWAY1_LOGIN_TOKEN ?? 'FEC9BB078BF338F464F96B48089EB498',
  bearerToken: process.env.GATEWAY1_BEARER_TOKEN ?? 'gateway-1-access-token',
}

const gateway2Creds = {
  token: process.env.GATEWAY2_AUTH_TOKEN ?? 'tk_f2198cc671b5289fa856',
  secret: process.env.GATEWAY2_AUTH_SECRET ?? '3d15e8ed6131446ea7e3456728b1211f',
}

const gateway1Transactions = new Map()
const gateway2Transactions = new Map()

function sendJson(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify(payload))
}

function notFound(res) {
  sendJson(res, 404, { message: 'Not found' })
}

function unauthorized(res) {
  sendJson(res, 401, { message: 'Unauthorized' })
}

function invalidBody(res) {
  sendJson(res, 400, { message: 'Invalid JSON body' })
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = ''
    req.on('data', (chunk) => {
      body += chunk
    })

    req.on('end', () => {
      if (!body.trim()) {
        resolve({})
        return
      }

      try {
        resolve(JSON.parse(body))
      } catch (error) {
        reject(error)
      }
    })

    req.on('error', reject)
  })
}

function isGateway1Authorized(req) {
  if (removeAuth) {
    return true
  }
  return req.headers.authorization === `Bearer ${gateway1Creds.bearerToken}`
}

function isGateway2Authorized(req) {
  if (removeAuth) {
    return true
  }
  return (
    req.headers['gateway-auth-token'] === gateway2Creds.token &&
    req.headers['gateway-auth-secret'] === gateway2Creds.secret
  )
}

async function gateway1Handler(req, res) {
  const url = new URL(req.url ?? '/', 'http://localhost:3001')
  const path = url.pathname

  if (req.method === 'GET' && path === '/health') {
    return sendJson(res, 200, { status: 'ok', gateway: 'gateway-1' })
  }

  if (req.method === 'POST' && path === '/login') {
    try {
      const body = await readJson(req)
      const email = typeof body.email === 'string' ? body.email : ''
      const token = typeof body.token === 'string' ? body.token : ''

      const isValid = removeAuth || (email === gateway1Creds.email && token === gateway1Creds.token)
      if (!isValid) {
        return unauthorized(res)
      }

      return sendJson(res, 200, { token: gateway1Creds.bearerToken })
    } catch {
      return invalidBody(res)
    }
  }

  if (req.method === 'GET' && path === '/transactions') {
    if (!isGateway1Authorized(req)) {
      return unauthorized(res)
    }

    return sendJson(res, 200, [...gateway1Transactions.values()])
  }

  if (req.method === 'POST' && path === '/transactions') {
    if (!isGateway1Authorized(req)) {
      return unauthorized(res)
    }

    try {
      const body = await readJson(req)
      const cvv = typeof body.cvv === 'string' ? body.cvv : String(body.cvv ?? '')

      if (cvv === '100' || cvv === '200') {
        return sendJson(res, 422, { message: 'Cartão inválido (simulado)', code: 'invalid_card' })
      }

      const id = randomUUID()
      const transaction = {
        id,
        amount: Number(body.amount ?? 0),
        name: body.name ?? null,
        email: body.email ?? null,
        cardLastNumbers: String(body.cardNumber ?? '').slice(-4),
        status: 'approved',
      }

      gateway1Transactions.set(id, transaction)
      return sendJson(res, 201, transaction)
    } catch {
      return invalidBody(res)
    }
  }

  const refundMatch = path.match(/^\/transactions\/([^/]+)\/charge_back$/)
  if (req.method === 'POST' && refundMatch) {
    if (!isGateway1Authorized(req)) {
      return unauthorized(res)
    }

    const id = refundMatch[1]
    const existing = gateway1Transactions.get(id)
    if (!existing) {
      return sendJson(res, 404, { message: 'Transação não encontrada' })
    }

    const refunded = { ...existing, status: 'refunded' }
    gateway1Transactions.set(id, refunded)

    return sendJson(res, 200, { id, status: 'refunded' })
  }

  return notFound(res)
}

async function gateway2Handler(req, res) {
  const url = new URL(req.url ?? '/', 'http://localhost:3002')
  const path = url.pathname

  if (req.method === 'GET' && path === '/health') {
    return sendJson(res, 200, { status: 'ok', gateway: 'gateway-2' })
  }

  if (req.method === 'GET' && path === '/transacoes') {
    if (!isGateway2Authorized(req)) {
      return unauthorized(res)
    }

    return sendJson(res, 200, [...gateway2Transactions.values()])
  }

  if (req.method === 'POST' && path === '/transacoes') {
    if (!isGateway2Authorized(req)) {
      return unauthorized(res)
    }

    try {
      const body = await readJson(req)
      const cvv = typeof body.cvv === 'string' ? body.cvv : String(body.cvv ?? '')

      if (cvv === '200' || cvv === '300') {
        return sendJson(res, 422, { message: 'Cartão inválido (simulado)', codigo: 'cartao_invalido' })
      }

      const transacaoId = randomUUID()
      const transaction = {
        transacaoId,
        valor: Number(body.valor ?? 0),
        nome: body.nome ?? null,
        email: body.email ?? null,
        ultimosDigitos: String(body.numeroCartao ?? '').slice(-4),
        status: 'aprovada',
      }

      gateway2Transactions.set(transacaoId, transaction)
      return sendJson(res, 201, transaction)
    } catch {
      return invalidBody(res)
    }
  }

  if (req.method === 'POST' && path === '/transacoes/reembolso') {
    if (!isGateway2Authorized(req)) {
      return unauthorized(res)
    }

    try {
      const body = await readJson(req)
      const id = typeof body.id === 'string' ? body.id : ''
      if (!id) {
        return sendJson(res, 422, { message: 'ID da transação é obrigatório' })
      }

      const existing = gateway2Transactions.get(id)
      if (!existing) {
        return sendJson(res, 404, { message: 'Transação não encontrada' })
      }

      const refunded = { ...existing, status: 'reembolsada' }
      gateway2Transactions.set(id, refunded)

      return sendJson(res, 200, { id, status: 'reembolsada' })
    } catch {
      return invalidBody(res)
    }
  }

  return notFound(res)
}

createServer((req, res) => {
  gateway1Handler(req, res).catch(() => sendJson(res, 500, { message: 'Internal server error' }))
}).listen(3001, '0.0.0.0', () => {
  console.log('[gateway-1] mock listening on 3001')
})

createServer((req, res) => {
  gateway2Handler(req, res).catch(() => sendJson(res, 500, { message: 'Internal server error' }))
}).listen(3002, '0.0.0.0', () => {
  console.log('[gateway-2] mock listening on 3002')
})
