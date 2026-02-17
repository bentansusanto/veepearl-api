import { forwardRef, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WinstonModule } from 'nest-winston';
import { Role } from 'src/modules/rbac/roles/entities/role.entity';
import { Session } from 'src/modules/rbac/sessions/entities/session.entity';
import { SessionModule } from 'src/modules/rbac/sessions/sessions.module';
import { User } from 'src/modules/rbac/users/entities/user.entity';
import winston from 'winston';
import { EmailsService } from './emails/emails.service';
import { ErrorsService } from './errors/errors.service';
import { AuthGuard } from './middlewares/auth.middleware';
import { RolesGuard } from './middlewares/role.middleware';
import { Profile } from 'src/modules/rbac/profiles/entities/profile.entity';
import { Product } from 'src/modules/products/entities/product.entity';
import { Category } from 'src/modules/products/categories/entities/category.entity';
import { OrderDetail } from 'src/modules/orders/entities/order-detail.entity';
import { Order } from 'src/modules/orders/entities/order.entity';
import { Pemesan } from 'src/modules/pemesans/entities/pemesan.entity';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath:
        process.env.NODE_ENV === 'development' ? '.env.development' : '.env',
    }),
    WinstonModule.forRoot({
      transports: [
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.timestamp(),
            winston.format.ms(),
            winston.format.simple(),
          ),
        }),
      ],
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'mysql',
        host: configService.get<string>('DB_HOST'),
        port: Number(configService.get<string>('DB_PORT')),
        username: configService.get<string>('DB_USER'),
        password: configService.get<string>('DB_PASS'),
        database: configService.get<string>('DB_NAME'),
        autoLoadEntities: true,
        synchronize: configService.get<string>('NODE_ENV') === 'development',
        charset: 'utf8mb4',
        ssl: false,
        extra: {
          connectionLimit: 10,
          ssl: false,
        },
        connectTimeout: 60000,
        logging: false,
      }),
    }),
    TypeOrmModule.forFeature([User, Session, Role, Profile, Product, Category, Order, OrderDetail, Pemesan]),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 10,
      },
    ]),
    forwardRef(() => SessionModule),
  ],
  providers: [EmailsService, ErrorsService, AuthGuard, RolesGuard],
  exports: [
    TypeOrmModule,
    ThrottlerModule,
    EmailsService,
    AuthGuard,
    RolesGuard,
  ],
})
export class CommonModule {}
