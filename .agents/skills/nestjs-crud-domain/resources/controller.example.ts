import { Controller, Get, Param } from '@nestjs/common';
import { Roles } from 'src/auth/auth.roles.decorator';
import { __Domain__Dto } from 'src/models/__domain__.dto';
import { __Domain__Service } from 'src/services/__domain__/__domain__.service';

@Controller('/__domains__')
export class __Domain__Controller {
  constructor(private readonly __domain__Service: __Domain__Service) {}

  @Get('/all')
  async getAll(): Promise<__Domain__Dto[]> {
    return this.__domain__Service.getAll();
  }

  // Example of a role-restricted route — remove @Roles() if the endpoint
  // should be open to any authenticated user instead.
  @Get('/:id')
  @Roles('admin')
  async getById(@Param('id') id: string): Promise<__Domain__Dto | null> {
    return this.__domain__Service.getById(id);
  }
}
