import { BaseSchema } from '@adonisjs/lucid/schema'

const TRANSACTION_STATUSES = ['PENDING', 'APPROVED', 'DECLINED', 'FAILED', 'REFUNDED']

export default class extends BaseSchema {
  protected tableName = 'transactions'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table
        .integer('client_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('clients')
        .onDelete('RESTRICT')
      table
        .integer('gateway_id')
        .unsigned()
        .nullable()
        .references('id')
        .inTable('gateways')
        .onDelete('SET NULL')
      table.string('external_id').nullable()
      table.enum('status', TRANSACTION_STATUSES).notNullable().defaultTo('PENDING')
      table.integer('amount').unsigned().notNullable()
      table.string('card_last_numbers', 4).notNullable()
      table.timestamp('created_at').notNullable().defaultTo(this.now())
      table.timestamp('updated_at').notNullable().defaultTo(this.now())

      table.index(['client_id'])
      table.index(['gateway_id'])
      table.index(['status'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
