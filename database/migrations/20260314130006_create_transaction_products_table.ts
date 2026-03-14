import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'transaction_products'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.integer('transaction_id').unsigned().notNullable()
      table.integer('product_id').unsigned().notNullable()
      table.integer('quantity').unsigned().notNullable()
      table.timestamp('created_at').notNullable().defaultTo(this.now())

      table.foreign('transaction_id').references('id').inTable('transactions').onDelete('CASCADE')
      table.foreign('product_id').references('id').inTable('products').onDelete('RESTRICT')

      table.primary(['transaction_id', 'product_id'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
