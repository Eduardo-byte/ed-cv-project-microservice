import { Injectable } from '@nestjs/common';
import { __Domain__Dto } from 'src/models/__domain__.dto';

/**
 * Shape of a row in the __domains__ table (snake_case, as stored in
 * Postgres). Keeping this interface next to the mapper means no `any`
 * leaks out of the repository layer.
 */
export interface __Domain__Entity {
  id: string;
  name: string;
  status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
}

@Injectable()
export class __Domain__Mapper {
  entityToListDto(rows: __Domain__Entity[]): __Domain__Dto[] {
    return rows.map((row) => this.toDomain(row));
  }

  toDomain(row: __Domain__Entity): __Domain__Dto {
    return {
      id: row.id,
      name: row.name,
      status: row.status,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
  }
}
