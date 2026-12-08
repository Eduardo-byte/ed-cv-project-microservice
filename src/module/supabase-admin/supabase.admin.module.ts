import { Module } from "@nestjs/common";
import { SupabaseAdminService } from "src/services/supabase-admin/supabase.admin.service";

@Module({
  providers: [SupabaseAdminService],
  exports: [SupabaseAdminService],
})
export class SupabaseAdminModule {}