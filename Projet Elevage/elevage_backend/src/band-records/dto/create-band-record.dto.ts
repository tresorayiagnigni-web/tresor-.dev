import { Type } from 'class-transformer';
import {
  IsDateString,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateBandRecordDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  bandId: number;

  @IsDateString()
  date_releve: string;

  // Mortalité et autres sorties
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  mortalite_jour?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  autres_sorties?: number;

  // Production quotidienne d'alvéoles
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  alveoles_collectees?: number;

  // Alimentation
  @IsOptional()
  @IsString()
  @MaxLength(100)
  code_aliment?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  quantite_aliment_kg?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  nombre_sacs?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  nombre_repas?: number;

  // Eau
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  eau_litres?: number;

  // Santé et observations
  @IsOptional()
  @IsString()
  vaccination?: string;

  @IsOptional()
  @IsString()
  traitement?: string;

  @IsOptional()
  @IsString()
  observations_sante?: string;

  @IsOptional()
  @IsString()
  observations?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  photoUrl?: string;
}
