import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { SupabaseModule } from 'src/module/supabase/supabase.module';
import { UserMapper } from 'src/mappers/user/user.mapper';
import { AuthGuard } from './auth.guard';
import { RolesGuard } from './auth.roles.guard';
import { UserModule } from 'src/module/user/user.module';

@Module({
  imports: [SupabaseModule, UserModule],
  providers: [
    UserMapper,
    AuthGuard,
    { provide: APP_GUARD, useExisting: AuthGuard },
    RolesGuard,
    { provide: APP_GUARD, useExisting: RolesGuard },
  ],
})
export class AuthModule {}