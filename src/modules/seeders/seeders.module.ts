import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Category } from '../products/categories/entities/category.entity';
import { Role } from '../rbac/roles/entities/role.entity';
import { User } from '../rbac/users/entities/user.entity';
import { UsersModule } from '../rbac/users/users.module';
import { SeedersService } from './seeders.service';

@Module({
  providers: [SeedersService],
  imports: [UsersModule, TypeOrmModule.forFeature([Role, User, Category])],
  exports: [SeedersService],
})
export class SeedersModule {}
