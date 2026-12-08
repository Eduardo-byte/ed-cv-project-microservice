import {
  IsString,
  IsEmail,
  IsOptional,
  IsIn,
  IsDate,
  IsUUID,
  MinLength,
  MaxLength,
} from 'class-validator';

export class UserDto {
  @IsOptional()
  @IsString()
  id!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  firstName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  lastName?: string;

  @IsOptional()
  @IsString()
  phoneNumber?: string;

  @IsEmail({}, { message: 'Please enter a valid email address.' })
  email: string = '';

  @IsOptional()
  @IsIn(['admin', 'viewer', 'user'], {
    message: 'Role must be one of: admin, viewer, user.',
  })
  role!: 'admin' | 'viewer' | 'user';

  @IsOptional()
  @IsIn(['active', 'pending'], {
    message: 'Status must be one of: active, pending.',
  })
  status!: 'active' | 'pending';

  @IsOptional()
  @IsDate()
  createdAt?: Date;

  @IsOptional()
  @IsDate()
  updatedAt?: Date;
}