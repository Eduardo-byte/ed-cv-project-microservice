import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from 'src/auth/auth.module';
import { requestLogger } from 'src/middleware/request-logger.middleware';
import { ContactModule } from 'src/module/contact/contact.module';
import { DownloadModule } from 'src/module/download/download.module';
import { HealthModule } from 'src/module/health/health.module';
import { ProjectModule } from 'src/module/project/project.module';
import { SupabaseModule } from 'src/module/supabase/supabase.module';
import { NotificationModule } from './module/notification/notification.module';
import { UserModule } from './module/user/user.module';

@Module({
  imports: [
    ThrottlerModule.forRoot([
      {
        name: 'default',
        ttl: 60000,
        limit: 100,
      },
    ]),
    ConfigModule.forRoot({ isGlobal: true }),
    SupabaseModule,
    AuthModule,
    UserModule,
    NotificationModule,
    ContactModule,
    DownloadModule,
    HealthModule,
    ProjectModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    // Registered via MiddlewareConsumer so NestJS parses JSON/rawBody before requestLogger reads req.body.
    consumer.apply(requestLogger).forRoutes('{*path}');
  }
}
