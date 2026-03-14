import { BaseSeeder } from '@adonisjs/lucid/seeders'
import User from '#models/user'

export default class extends BaseSeeder {
  static environment = ['development', 'test']

  async run() {
    await User.updateOrCreate(
      { email: 'admin@payflow.local' },
      {
        email: 'admin@payflow.local',
        password: '123456',
        role: 'ADMIN',
      }
    )
  }
}
