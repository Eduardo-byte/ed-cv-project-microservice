import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { UserDto } from 'src/models/user.dto';
import { UserRepository } from 'src/repositories/user/user.repository';
import { SupabaseAdminService } from '../supabase-admin/supabase.admin.service';
import { NotificationService } from '../notification/notification.service';

@Injectable()
export class UserService {
  private readonly logger = new Logger(UserService.name);

  constructor(private readonly userRepository: UserRepository,
              private readonly supabaseAdminService: SupabaseAdminService,
              private readonly notificationService: NotificationService
  ) { }

  async getAll(): Promise<UserDto[]>{
    return this.userRepository.getAll()
  }

  async getById(id: string): Promise<UserDto | null> {
    return this.userRepository.getById(id);
  }
  
  async inviteUser(email: string, role: string) {
    this.logger.log('Sending email invitation');
    const primaryOrigin = (process.env.FRONTEND_URL ?? '').split(',')[0].trim();
    const { data, error } = await this.supabaseAdminService.client.auth.admin.inviteUserByEmail(
      email,
      {
        redirectTo: `${primaryOrigin}/auth/callback`,
        data: { role },
      },
    );

    if (error) {
      this.logger.error(`Fail to send invitation to ${this.maskEmail(email)}. Error ${error}`);
      throw new BadRequestException(error.message);
    }

    if (data.user) {
      // The signup trigger always creates the row as a plain user, so an
      // invited role is applied here, with the backend's own credentials.
      try {
        await this.userRepository.setRole(data.user.id, role);
      } catch (roleError) {
        this.logger.error(`Invite sent but failed to set role ${role} for user ${data.user.id}. Error ${roleError}`);
      }

      try {
        await this.notificationService.createNotification(
          data.user.id,
          'Welcome!',
          'You have been invited to join the workspace.',
          'info',
        );
      } catch (notificationError) {
        this.logger.error(`Invite sent but failed to create welcome notification for user ${data.user.id}. Error ${notificationError}`);
      }
    }

    return {
      success: true,
      message: 'Invite sent successfully!',
      data,
    };
  }

  async deleteUser(id: string) {
    const { error } = await this.supabaseAdminService.client.auth.admin.deleteUser(id);

    if (error) {
      this.logger.error(`Fail to delete user ${id}. Error ${error}`);
      throw new BadRequestException(error.message);
    }

    this.logger.log(`User deleted: ${id}`);

    return {
      success: true,
      message: 'Member deleted successfully!',
    };
  }

  /** Enough of the address to debug an invite, without logging the address. */
  private maskEmail(email: string): string {
    const [local, domain] = email.split('@');
    if (!domain) return '***';
    return `${local.slice(0, 1)}***@${domain}`;
  }
}
