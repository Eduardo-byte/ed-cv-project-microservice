import { HttpStatus, Inject, Injectable, Logger } from '@nestjs/common';
import { SupabaseClient } from '@supabase/supabase-js';
import { __Domain__Exception } from 'src/exceptions/__domain__/__domain__.exception';
import { __Domain__Entity, __Domain__Mapper } from 'src/mappers/__domain__/__domain__.mapper';
import { __Domain__Dto } from 'src/models/__domain__.dto';

@Injectable()
export class __Domain__Repository {
  private readonly logger = new Logger(__Domain__Repository.name);
  private readonly TABLE___DOMAIN_UPPER__ = '__domains__';

  constructor(
    @Inject('SUPABASE_CLIENT') private readonly supabase: SupabaseClient,
    private readonly mapper: __Domain__Mapper,
  ) {}

  async getAll(): Promise<__Domain__Dto[]> {
    const { data, error } = await this.supabase
      .from(this.TABLE___DOMAIN_UPPER__)
      .select('*');

    if (error) {
      throw this.toException('get all __domains__', error);
    }

    return this.mapper.entityToListDto((data ?? []) as __Domain__Entity[]);
  }

  async getById(id: string): Promise<__Domain__Dto | null> {
    const { data, error } = await this.supabase
      .from(this.TABLE___DOMAIN_UPPER__)
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      throw this.toException(`get __domain__ by id: ${id}`, error);
    }

    return data ? this.mapper.toDomain(data as __Domain__Entity) : null;
  }

  private toException(operation: string, error: { message: string; stack?: string }): __Domain__Exception {
    const errorMessage = `Failed to ${operation} from table: ${this.TABLE___DOMAIN_UPPER__}.\n Error: ${error.message}`;
    this.logger.error(errorMessage);
    return new __Domain__Exception(errorMessage, HttpStatus.INTERNAL_SERVER_ERROR, error.stack);
  }
}
