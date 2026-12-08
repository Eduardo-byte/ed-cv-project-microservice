import { Injectable, Logger } from '@nestjs/common';
import { __Domain__Dto } from 'src/models/__domain__.dto';
import { __Domain__Repository } from 'src/repositories/__domain__/__domain__.repository';

@Injectable()
export class __Domain__Service {
  private readonly logger = new Logger(__Domain__Service.name);

  constructor(private readonly __domain__Repository: __Domain__Repository) {}

  async getAll(): Promise<__Domain__Dto[]> {
    return this.__domain__Repository.getAll();
  }

  async getById(id: string): Promise<__Domain__Dto | null> {
    return this.__domain__Repository.getById(id);
  }
}
