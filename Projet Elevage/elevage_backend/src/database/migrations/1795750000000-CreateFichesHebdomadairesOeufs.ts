import { MigrationInterface, QueryRunner, Table } from 'typeorm';

export class CreateFichesHebdomadairesOeufs1795750000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'fiches_hebdomadaires_oeufs',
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
            name: 'date_debut',
            type: 'date',
            isNullable: false,
          },
          {
            name: 'date_fin',
            type: 'date',
            isNullable: false,
          },
          {
            name: 'stock_initial',
            type: 'decimal',
            precision: 10,
            scale: 2,
            isNullable: false,
          },
          {
            name: 'production',
            type: 'decimal',
            precision: 10,
            scale: 2,
            default: 0,
            isNullable: false,
          },
          {
            name: 'sorties',
            type: 'decimal',
            precision: 10,
            scale: 2,
            default: 0,
            isNullable: false,
          },
          {
            name: 'stock_final',
            type: 'decimal',
            precision: 10,
            scale: 2,
            default: 0,
            isNullable: false,
          },
          {
            name: 'statut',
            type: 'enum',
            enum: ['EN_COURS', 'TERMINEE'],
            default: "'EN_COURS'",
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
        indices: [
          {
            name: 'IDX_fiches_oeufs_stock_debut',
            columnNames: ['stockOeufsId', 'date_debut'],
            isUnique: true,
          },
        ],
        foreignKeys: [
          {
            name: 'FK_fiches_oeufs_stock',
            columnNames: ['stockOeufsId'],
            referencedTableName: 'stocks_oeufs',
            referencedColumnNames: ['id'],
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE',
          },
        ],
      }),
      true,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('fiches_hebdomadaires_oeufs', true);
  }
}
