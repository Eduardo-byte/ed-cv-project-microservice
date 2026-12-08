import { Injectable } from '@nestjs/common';
import { SupabaseClient } from '@supabase/supabase-js';
import { createSupabaseClient } from 'src/db/supabase.connection';

@Injectable()
export class SupabaseAdminService {
  public readonly client: SupabaseClient;

  constructor() {
    this.client = createSupabaseClient();
  }
}