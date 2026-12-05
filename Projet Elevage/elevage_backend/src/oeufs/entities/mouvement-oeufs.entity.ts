
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { StockOeufs } from './stock-oeuf.entity.js';
import { User } from '../../users/entities/user.entity.js';

const decimalToNumber = {
  to: (value: number | null) => value,
  from: (value: string | null) =>
    value === null ? null : Number(value),
};

@Entity('mouvements_oeufs')
export class MouvementOeufs {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => StockOeufs, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'stockOeufsId' })
  stock: StockOeufs;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: decimalToNumber,
  })
  quantite_alveoles: number;

  @Column({ type: 'date' })
  date_mouvement: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  motif: string | null;

  @ManyToOne(() => User, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'createdById' })
  createdBy: User;

  @CreateDateColumn()
  cree_le: Date;
}
