import { IsOptional, IsString } from 'class-validator';

export class DishQueryDto {
  @IsOptional()
  @IsString()
  category?: string;
}
