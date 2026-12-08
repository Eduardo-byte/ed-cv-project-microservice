import { HttpStatus, Inject, Injectable, Logger } from '@nestjs/common';
import { UserException } from 'src/exceptions/user/user.exception';
import { UserMapper } from 'src/mappers/user/user.mapper';
import { UserDto } from 'src/models/user.dto';

@Injectable()
export class UserRepository {
  private readonly logger = new Logger(UserRepository.name);
  private readonly TABLE_USER = 'users';

  constructor(@Inject('SUPABASE_CLIENT') private readonly supabase: any,
              @Inject() private readonly mapper: UserMapper) {}

  async getAll(): Promise<UserDto[]> {
    const { data, error } = await this.supabase
      .from(this.TABLE_USER)
      .select('*')

      if (error) {
        const errorMessage = `Failed to get all users from table: ${this.TABLE_USER}.\n Error: ${error.message}`;
        this.logger.error(errorMessage);
        throw new UserException(errorMessage, HttpStatus.INTERNAL_SERVER_ERROR, error.stack)
      }

    const beneficiaryDto = this.mapper.entityToListDto(data);

    this.logger.log(`Get all users: ${beneficiaryDto.length} found`);
    return beneficiaryDto;
  }

  async getByIds(ids: string[]): Promise<UserDto[]> {
    if (ids.length === 0) return [];

    const { data, error } = await this.supabase
      .from(this.TABLE_USER)
      .select('*')
      .in('id', ids);

    if (error) {
      const errorMessage = `Failed to get users by ids from table: ${this.TABLE_USER}.\n Error: ${error.message}`;
      this.logger.error(errorMessage);
      throw new UserException(errorMessage, HttpStatus.INTERNAL_SERVER_ERROR, error.stack)
    }

    return this.mapper.entityToListDto(data || []);
  }

  async getById(id: string): Promise<UserDto | null> {
    const { data, error } = await this.supabase
      .from(this.TABLE_USER)
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      const errorMessage = `Failed to get user by id: ${id} from table: ${this.TABLE_USER}.\n Error: ${error.message}`;
      this.logger.error(errorMessage);
      throw new UserException(errorMessage, HttpStatus.INTERNAL_SERVER_ERROR, error.stack)
    }

    if (!data) {
      return null;
    }

    const userDto = this.mapper.toDomain(data);

    this.logger.log(`Get user by id: ${id}`);
    return userDto;
  }

  /** Assigns a role. Only the backend can do this — the signup metadata cannot. */
  async setRole(id: string, role: string): Promise<void> {
    const { error } = await this.supabase
      .from(this.TABLE_USER)
      .update({ role })
      .eq('id', id);

    if (error) {
      const errorMessage = `Failed to set role ${role} for user ${id} in table: ${this.TABLE_USER}.\n Error: ${error.message}`;
      this.logger.error(errorMessage);
      throw new UserException(errorMessage, HttpStatus.INTERNAL_SERVER_ERROR, error.stack)
    }
  }
}
