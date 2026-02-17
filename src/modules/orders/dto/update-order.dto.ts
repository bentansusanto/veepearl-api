import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import { IsOptional, ValidateNested } from 'class-validator';
import { CreatePemesanDto } from 'src/modules/pemesans/dto/create-pemesan.dto';
import { CreateOrderDto } from './create-order.dto';

export class UpdateOrderDto extends PartialType(CreateOrderDto) {
  @IsOptional()
  @ValidateNested()
  @Type(() => CreatePemesanDto)
  pemesan?: CreatePemesanDto;
}
