import {
  IsString,
  IsEmail,
  IsOptional,
  IsIn,
  IsDate,
  MaxLength,
} from 'class-validator';

export class __Domain__Dto {
  @IsOptional()
  @IsString()
  id!: string;

  // Replace with real fields. Keep validation explicit and strict —
  // prefer @IsIn([...]) enums over free strings when the set is known.
  @IsOptional()
  @IsString()
  @MaxLength(100)
  name!: string;

  @IsOptional()
  @IsIn(['active', 'inactive'], {
    message: 'Status must be one of: active, inactive.',
  })
  status!: 'active' | 'inactive';

  @IsOptional()
  @IsDate()
  createdAt?: Date;

  @IsOptional()
  @IsDate()
  updatedAt?: Date;
}
