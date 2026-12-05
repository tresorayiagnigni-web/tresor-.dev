import { MigrationInterface, QueryRunner } from 'typeorm';

export class SupprimerAnciensChampsBandRecords1795780000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE band_records
      DROP COLUMN poids_moyen_g,
      DROP COLUMN poids_standard_g,
      DROP COLUMN taille_echantillon,
      DROP COLUMN temperature_min_c,
      DROP COLUMN temperature_max_c,
      DROP COLUMN ration_g_par_sujet_jour,
      DROP COLUMN ventilation
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE band_records
      ADD COLUMN poids_moyen_g DECIMAL(8,2) DEFAULT NULL,
      ADD COLUMN poids_standard_g DECIMAL(8,2) DEFAULT NULL,
      ADD COLUMN taille_echantillon INT DEFAULT NULL,
      ADD COLUMN temperature_min_c DECIMAL(5,2) DEFAULT NULL,
      ADD COLUMN temperature_max_c DECIMAL(5,2) DEFAULT NULL,
      ADD COLUMN ration_g_par_sujet_jour DECIMAL(8,2) DEFAULT NULL,
      ADD COLUMN ventilation TEXT DEFAULT NULL
    `);
  }
}
