import { Injectable } from '@nestjs/common';
import { UserDto } from 'src/models/user.dto';

@Injectable()
export class UserMapper {
  entityToListDto(data: any[]): UserDto[] {
    return data.map((user: any) => this.toDomain(user));
  }

  toDomain(data: any): UserDto {
    return {
      id: data.id,
      firstName: data.first_name,
      lastName: data.last_name,
      phoneNumber: data.phone_number,
      email: data.email,
      role: data.role,
      status: data.status,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  }
}