import vine from '@vinejs/vine'
import { USER_ROLES } from '../../enums/user_role.js'

export const createUserValidator = vine.compile(
  vine.object({
    email: vine.string().trim().email(),
    password: vine.string().minLength(6),
    role: vine.enum(USER_ROLES),
  })
)

export const updateUserValidator = vine.compile(
  vine.object({
    email: vine.string().trim().email().optional(),
    password: vine.string().minLength(6).optional(),
    role: vine.enum(USER_ROLES).optional(),
  })
)
