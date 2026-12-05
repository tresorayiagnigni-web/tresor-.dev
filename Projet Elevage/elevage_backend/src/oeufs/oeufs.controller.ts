import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
  Req,
} from '@nestjs/common';

import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';

import { OeufsService } from './oeufs.service.js';

import { InitialiserStockOeufsDto } from './dto/initialiser-stock-oeufs.dto.js';
import { EnregistrerSortieOeufsDto } from './dto/enregistrer-sortie-oeufs.dto.js';

import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/role.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { UserRole } from '../users/entities/user.entity.js';

interface AuthenticatedRequest extends Request {
  user: {
    id: number;
    email: string;
    role: UserRole;
  };
}

@ApiTags('Gestion des œufs')
@ApiBearerAuth()
@Controller('oeufs')
@UseGuards(JwtAuthGuard, RolesGuard)
export class OeufsController {
  constructor(private readonly oeufsService: OeufsService) {}

  // Initialiser le stock de l'exploitation (ADMIN uniquement)
  @Post('stock/initialiser')
  @Roles(UserRole.ADMIN)
  initialiserStock(
    @Body() dto: InitialiserStockOeufsDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.oeufsService.initialiserStock(dto, req.user);
  }

  // Consulter le stock actuel d'une exploitation
  @Get('stock/:farmId')
  consulterStock(
    @Param('farmId', ParseIntPipe) farmId: number,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.oeufsService.consulterStock(farmId, req.user);
  }

  // Enregistrer une sortie d'œufs
  @Post('sorties')
  enregistrerSortie(
    @Body() dto: EnregistrerSortieOeufsDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.oeufsService.enregistrerSortie(dto, req.user);
  }

  // Consulter les fiches hebdomadaires d'une exploitation
  @Get('fiches/:farmId')
  consulterFichesHebdomadaires(
    @Param('farmId', ParseIntPipe) farmId: number,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.oeufsService.consulterFichesHebdomadaires(farmId, req.user);
  }
}
