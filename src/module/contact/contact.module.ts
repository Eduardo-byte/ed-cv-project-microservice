import { Module } from '@nestjs/common';
import { ContactController } from 'src/controllers/contact/contact.controller';
import { SupabaseModule } from 'src/module/supabase/supabase.module';
import { ContactRepository } from 'src/repositories/contact/contact.repository';
import { ContactService } from 'src/services/contact/contact.service';

@Module({
  imports: [SupabaseModule],
  controllers: [ContactController],
  providers: [ContactRepository, ContactService],
  exports: [ContactService],
})
export class ContactModule {}
