import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { CommonModule } from './common/common.module';
import { ProductsModule } from './modules/products/products.module';
import { AuthModule } from './modules/rbac/auth/auth.module';
import { RolesModule } from './modules/rbac/roles/roles.module';
import { UsersModule } from './modules/rbac/users/users.module';
import { SeedersModule } from './modules/seeders/seeders.module';
import { CategoriesModule } from './modules/products/categories/categories.module';
import { OrdersModule } from './modules/orders/orders.module';

@Module({
  imports: [
    CommonModule,
    UsersModule,
    RolesModule,
    AuthModule,
    ProductsModule,
    SeedersModule,
    CategoriesModule,
    OrdersModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
