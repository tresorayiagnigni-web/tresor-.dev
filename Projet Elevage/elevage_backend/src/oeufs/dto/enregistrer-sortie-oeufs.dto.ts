import {
  IsNumber,
    IsInt,
  IsDateString,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class EnregistrerSortieOeufsDto {
  @IsInt()
  @Min(1)
  farmId: number;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  quantite_alveoles: number;

  @IsDateString()
  date_mouvement: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  motif?: string;
}
