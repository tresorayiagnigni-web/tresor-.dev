import { IsInt, IsNumber, IsDateString, Min, Max } from 'class-validator';

export class InitialiserStockOeufsDto {
  @IsInt()
  @Min(1)
  farmId: number;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  stock_initial: number;

  @IsDateString()
  date_debut_suivi: string;
}
