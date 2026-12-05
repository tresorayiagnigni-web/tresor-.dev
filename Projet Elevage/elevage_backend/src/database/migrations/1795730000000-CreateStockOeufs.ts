import { MigrationInterface, QueryRunner, Table } from 'typeorm';

export class CreateStockOeufs1795730000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'stocks_oeufs',
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'farmId',
            type: 'int',
            isNullable: false,
            isUnique: true,
          },
          {
            name: 'stock_initial',
            type: 'decimal',
            precision: 10,
            scale: 2,
            isNullable: false,
          },
          {
            name: 'date_debut_suivi',
            type: 'date',
            isNullable: false,
          },
          {
            name: 'actif',
            type: 'tinyint',
            default: 1,
            isNullable: false,
          },
          {
            name: 'cree_le',
            type: 'datetime',
            precision: 6,
            default: 'CURRENT_TIMESTAMP(6)',
          },
          {
            name: 'modifier_le',
            type: 'datetime',
            precision: 6,
            default: 'CURRENT_TIMESTAMP(6)',
            onUpdate: 'CURRENT_TIMESTAMP(6)',
          },
        ],
        foreignKeys: [
          {
            name: 'FK_stocks_oeufs_farm',
            columnNames: ['farmId'],
            referencedTableName: 'farms',
            referencedColumnNames: ['id'],
            onDelete: 'RESTRICT',
            onUpdate: 'CASCADE',
          },
        ],
      }),
      true,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('stocks_oeufs', true);
  }
}
