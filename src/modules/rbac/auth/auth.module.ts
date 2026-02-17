import { Module } from '@nestjs/common';
import { EmailsService } from 'src/common/emails/emails.service';
import { SessionService } from '../sessions/sessions.service';
import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { SessionModule } from '../sessions/sessions.module';

@Module({
  controllers: [AuthController],
  providers: [AuthService, EmailsService],
  exports: [AuthService],
  imports: [UsersModule, SessionModule],
})
export class AuthModule {}
