import { Body, Controller, Delete, Get, NotFoundException, Param, ParseUUIDPipe, Post, Req } from '@nestjs/common';
import { AuthenticatedRequest } from 'src/auth/auth.guard';
import { Roles } from 'src/auth/auth.roles.decorator';
import { UserDto } from 'src/models/user.dto';
import { UserService } from 'src/services/user/user.service';

@Controller("/users")
export class UserController {
  constructor(private readonly userService: UserService) {}

  /*
    Add this if you want a specific rate limit
    @Throttle({ short: { ttl: 1000, limit: 1 }, long: { ttl: 60000, limit: 20 } })
  */

  /** Authoritative profile of the caller — role comes from the users table, never from client-editable JWT metadata. */
  @Get('me')
  async getMe(@Req() req: AuthenticatedRequest): Promise<UserDto> {
    const user = await this.userService.getById(req.user.sub);
    if (!user) {
      throw new NotFoundException('User not found.');
    }
    return user;
  }

  @Get("/all")
  @Roles('admin')
  async getAllUsers(): Promise<UserDto[]> {
    return this.userService.getAll();
  }

  @Post('invite')
  @Roles('admin')
  async invite(@Body() dto: UserDto) {
    return this.userService.inviteUser(dto.email, dto.role!);
  }

  @Delete(':id')
  @Roles('admin')
  async deleteUser(@Param('id', ParseUUIDPipe) id: string) {
    return this.userService.deleteUser(id);
  }
}
