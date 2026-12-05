import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddSuiviPonteToBands1795760000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumns('bands', [
      new TableColumn({
        name: 'date_debut_ponte',
        type: 'date',
        isNullable: true,
      }),
      new TableColumn({
        name: 'suivi_ponte_actif',
        type: 'boolean',
        default: false,
        isNullable: false,
      }),
    ]);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('bands', 'suivi_ponte_actif');
    await queryRunner.dropColumn('bands', 'date_debut_ponte');
  }
}
