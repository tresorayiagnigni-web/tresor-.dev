import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { OeufsService } from './oeufs.service.js';
import { OeufsController } from './oeufs.controller.js';

import { StockOeufs } from './entities/stock-oeuf.entity.js';
import { MouvementOeufs } from './entities/mouvement-oeufs.entity.js';
import { FicheHebdomadaireOeufs } from './entities/fiche-hebdomadaire-oeufs.entity.js';

import { Farm } from '../farms/entities/farm.entity.js';
import { Band } from '../bands/entities/band.entity.js';
import { BandRecord } from '../band-records/entities/band-record.entity.js';
import { User } from '../users/entities/user.entity.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      StockOeufs,
      MouvementOeufs,
      FicheHebdomadaireOeufs,
      Farm,
      Band,
      BandRecord,
      User,
    ]),
  ],
  controllers: [OeufsController],
  providers: [OeufsService],
  exports: [OeufsService],
})
export class OeufsModule {}
