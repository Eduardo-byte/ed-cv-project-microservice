import { HttpStatus, Inject, Injectable, Logger } from '@nestjs/common';
import { NotificationException } from 'src/exceptions/notification/notification.exception';
import { NotificationMapper } from 'src/mappers/notification/notification.mapper';
import { NotificationDto } from 'src/models/notification.dto';

@Injectable()
export class NotificationRepository {
  private readonly logger = new Logger(NotificationRepository.name);
  private readonly TABLE = 'notifications';

  constructor(@Inject('SUPABASE_CLIENT') private readonly supabase: any,
              @Inject() private readonly mapper: NotificationMapper) {}

  async getByUserId(userId: string): Promise<NotificationDto[]> {
    const { data, error } = await this.supabase
      .from(this.TABLE)
      .select('*')
      .eq('user_id', userId);  

      if (error) {
        const errorMessage = `Failed to get all notifications from table: ${this.TABLE} by userId: ${userId}.\n Error: ${error.message}`;
        this.logger.error(errorMessage);
        throw new NotificationException(errorMessage, HttpStatus.INTERNAL_SERVER_ERROR, error.stack)
      }

    const notificationDto = this.mapper.entityToListDto(data);

    this.logger.log(`Get notifications for userId: ${userId}: ${notificationDto.length} found`);
    return notificationDto;
  }

  async create(userId: string, title: string, message: string, type: 'info' | 'warning' | 'success' = 'info'): Promise<NotificationDto> {
    const { data, error } = await this.supabase
      .from(this.TABLE)
      .insert({ user_id: userId, title, message, type })
      .select()
      .single();

      if (error) {
        const errorMessage = `Failed to create notification on table: ${this.TABLE} for userId: ${userId}.\n Error: ${error.message}`;
        this.logger.error(errorMessage);
        throw new NotificationException(errorMessage, HttpStatus.INTERNAL_SERVER_ERROR, error.stack)
      }

    const notificationDto = this.mapper.toDomain(data);

    this.logger.log(`Created notification ${notificationDto.id} for userId: ${userId}`);
    return notificationDto;
  }
}