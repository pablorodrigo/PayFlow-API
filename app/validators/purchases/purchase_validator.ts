import vine from '@vinejs/vine'

export const createPurchaseValidator = vine.compile(
  vine.object({
    clientName: vine.string().trim().minLength(2).maxLength(120),
    clientEmail: vine.string().trim().email(),
    cardNumber: vine
      .string()
      .trim()
      .regex(/^\d{16}$/),
    cvv: vine
      .string()
      .trim()
      .regex(/^\d{3}$/),
    items: vine
      .array(
        vine.object({
          productId: vine.number().positive(),
          quantity: vine.number().positive(),
        })
      )
      .minLength(1),
  })
)
