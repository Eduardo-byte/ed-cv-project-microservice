import { Module } from "@nestjs/common";
import { SupabaseModule } from "../supabase/supabase.module";
import { AuthGuard } from "src/auth/auth.guard";
import { NotificationController } from "src/controllers/notification/notification.controller";
import { NotificationMapper } from "src/mappers/notification/notification.mapper";
import { NotificationRepository } from "src/repositories/notification/notification.repository";
import { NotificationService } from "src/services/notification/notification.service";

@Module({
  imports: [SupabaseModule],
  controllers: [NotificationController],
  providers: [NotificationService, NotificationRepository, NotificationMapper, AuthGuard],
  exports: [NotificationService],
})
export class NotificationModule {}