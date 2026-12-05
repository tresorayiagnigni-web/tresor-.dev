import { MigrationInterface, QueryRunner } from 'typeorm';

export class RemplacerGrowingParCroissance1795770000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Ajouter CROISSANCE sans supprimer immédiatement GROWING.
    await queryRunner.query(`
      ALTER TABLE bands
      MODIFY status
      ENUM('GROWING', 'CROISSANCE', 'TRANSFERRED', 'ARCHIVED')
      NOT NULL DEFAULT 'CROISSANCE'
    `);

    // Convertir les anciens statuts.
    await queryRunner.query(`
      UPDATE bands
      SET status = 'CROISSANCE'
      WHERE status = 'GROWING'
    `);

    // Supprimer définitivement GROWING de l'énumération.
    await queryRunner.query(`
      ALTER TABLE bands
      MODIFY status
      ENUM('CROISSANCE', 'TRANSFERRED', 'ARCHIVED')
      NOT NULL DEFAULT 'CROISSANCE'
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE bands
      MODIFY status
      ENUM('GROWING', 'CROISSANCE', 'TRANSFERRED', 'ARCHIVED')
      NOT NULL DEFAULT 'GROWING'
    `);

    await queryRunner.query(`
      UPDATE bands
      SET status = 'GROWING'
      WHERE status = 'CROISSANCE'
    `);

    await queryRunner.query(`
      ALTER TABLE bands
      MODIFY status
      ENUM('GROWING', 'TRANSFERRED', 'ARCHIVED')
      NOT NULL DEFAULT 'GROWING'
    `);
  }
}
