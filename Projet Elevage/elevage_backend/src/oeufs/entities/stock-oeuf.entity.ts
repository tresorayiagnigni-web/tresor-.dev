
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Farm } from '../../farms/entities/farm.entity.js';

const decimalToNumber = {
  to: (value: number | null) => value,
  from: (value: string | null) =>
    value === null ? null : Number(value),
};

@Entity('stocks_oeufs')
export class StockOeufs {
  @PrimaryGeneratedColumn()
  id: number;

  @OneToOne(() => Farm, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'farmId' })
  farm: Farm;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: decimalToNumber,
  })
  stock_initial: number;

  @Column({ type: 'date' })
  date_debut_suivi: string;

  @Column({ type: 'boolean', default: true })
  actif: boolean;

  @CreateDateColumn()
  cree_le: Date;

  @UpdateDateColumn()
  modifier_le: Date;
}
