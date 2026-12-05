import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddRefreshTokenHashToUsers1795720000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('users');

    if (!table?.findColumnByName('refresh_token_hash')) {
      await queryRunner.addColumn(
        'users',
        new TableColumn({
          name: 'refresh_token_hash',
          type: 'varchar',
          length: '255',
          isNullable: true,
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('users');

    if (table?.findColumnByName('refresh_token_hash')) {
      await queryRunner.dropColumn('users', 'refresh_token_hash');
    }
  }
}
