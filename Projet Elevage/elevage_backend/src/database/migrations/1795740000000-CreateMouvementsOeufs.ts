import { MigrationInterface, QueryRunner, Table } from 'typeorm';

export class CreateMouvementsOeufs1795740000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'mouvements_oeufs',
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'stockOeufsId',
            type: 'int',
            isNullable: false,
          },
          {
            name: 'quantite_alveoles',
            type: 'decimal',
            precision: 10,
            scale: 2,
            isNullable: false,
          },
          {
            name: 'date_mouvement',
            type: 'date',
            isNullable: false,
          },
          {
            name: 'motif',
            type: 'varchar',
            length: '255',
            isNullable: true,
          },
          {
            name: 'createdById',
            type: 'int',
            isNullable: false,
          },
          {
            name: 'cree_le',
            type: 'datetime',
            precision: 6,
            default: 'CURRENT_TIMESTAMP(6)',
          },
        ],
        indices: [
          {
            name: 'IDX_mouvements_oeufs_stock_date',
            columnNames: ['stockOeufsId', 'date_mouvement'],
          },
        ],
        foreignKeys: [
          {
            name: 'FK_mouvements_oeufs_stock',
            columnNames: ['stockOeufsId'],
            referencedTableName: 'stocks_oeufs',
            referencedColumnNames: ['id'],
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE',
          },
          {
            name: 'FK_mouvements_oeufs_user',
            columnNames: ['createdById'],
            referencedTableName: 'users',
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
    await queryRunner.dropTable('mouvements_oeufs', true);
  }
}
