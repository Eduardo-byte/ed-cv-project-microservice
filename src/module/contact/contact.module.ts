import { Module } from '@nestjs/common';
import { ContactController } from 'src/controllers/contact/contact.controller';
import { ContactService } from 'src/services/contact/contact.service';

@Module({
  controllers: [ContactController],
  providers: [ContactService],
  exports: [ContactService],
})
export class ContactModule {}
