
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Unique,
} from 'typeorm';
import { StockOeufs } from './stock-oeuf.entity.js';

const decimalToNumber = {
  to: (value: number | null) => value,
  from: (value: string | null) =>
    value === null ? null : Number(value),
};

export enum StatutFicheOeufs {
  EN_COURS = 'EN_COURS',
  TERMINEE = 'TERMINEE',
}

@Entity('fiches_hebdomadaires_oeufs')
@Unique(['stock', 'date_debut'])
export class FicheHebdomadaireOeufs {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => StockOeufs, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'stockOeufsId' })
  stock: StockOeufs;

  @Column({ type: 'date' })
  date_debut: string;

  @Column({ type: 'date' })
  date_fin: string;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: decimalToNumber,
  })
  stock_initial: number;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
    transformer: decimalToNumber,
  })
  production: number;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
    transformer: decimalToNumber,
  })
  sorties: number;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
    transformer: decimalToNumber,
  })
  stock_final: number;

  @Column({
    type: 'enum',
    enum: StatutFicheOeufs,
    default: StatutFicheOeufs.EN_COURS,
  })
  statut: StatutFicheOeufs;

  @CreateDateColumn()
  cree_le: Date;

  @UpdateDateColumn()
  modifier_le: Date;
}
