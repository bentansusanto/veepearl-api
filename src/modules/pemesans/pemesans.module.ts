import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Pemesan } from './entities/pemesan.entity';
import { PemesansService } from './pemesans.service';

@Module({
  providers: [PemesansService],
  imports: [TypeOrmModule.forFeature([Pemesan])],
  exports: [PemesansService],
})
export class PemesansModule {}
