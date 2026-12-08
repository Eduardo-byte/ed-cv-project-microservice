import { Module } from "@nestjs/common";
import { UserController } from "src/controllers/user/user.controller";
import { UserService } from "src/services/user/user.service";
import { UserRepository } from "src/repositories/user/user.repository";
import { UserMapper } from "src/mappers/user/user.mapper";
import { SupabaseModule } from "../supabase/supabase.module";
import { SupabaseAdminService } from "src/services/supabase-admin/supabase.admin.service";
import { NotificationModule } from "../notification/notification.module";

@Module({
  imports: [SupabaseModule, NotificationModule],
  controllers: [UserController],
  providers: [UserService, UserRepository, UserMapper, SupabaseAdminService],
  exports: [UserRepository, UserService],
})
export class UserModule {}