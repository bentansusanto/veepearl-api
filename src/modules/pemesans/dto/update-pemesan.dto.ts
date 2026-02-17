import { PartialType } from '@nestjs/mapped-types';
import { CreatePemesanDto } from './create-pemesan.dto';

export class UpdatePemesanDto extends PartialType(CreatePemesanDto) {}
