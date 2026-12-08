import { Module } from '@nestjs/common';
import { __Domain__Controller } from 'src/controllers/__domain__/__domain__.controller';
import { __Domain__Service } from 'src/services/__domain__/__domain__.service';
import { __Domain__Repository } from 'src/repositories/__domain__/__domain__.repository';
import { __Domain__Mapper } from 'src/mappers/__domain__/__domain__.mapper';
import { SupabaseModule } from '../supabase/supabase.module';

@Module({
  imports: [SupabaseModule],
  controllers: [__Domain__Controller],
  providers: [__Domain__Service, __Domain__Repository, __Domain__Mapper],
  exports: [__Domain__Repository, __Domain__Service],
})
export class __Domain__Module {}
