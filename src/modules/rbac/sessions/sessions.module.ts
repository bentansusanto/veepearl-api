import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Session } from 'inspector/promises';
import { SessionService } from './sessions.service';

@Module({
  providers: [SessionService],
  imports: [TypeOrmModule.forFeature([Session])],
  exports: [SessionService],
})
export class SessionModule {}
