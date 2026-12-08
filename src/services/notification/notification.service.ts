import { Injectable } from '@nestjs/common';
import { NotificationDto } from 'src/models/notification.dto';
import { NotificationRepository } from 'src/repositories/notification/notification.repository';

@Injectable()
export class NotificationService {
  constructor(private readonly notificaitonRepository: NotificationRepository) { }

  async getNotificationByUserId(userId: string): Promise<NotificationDto[]>{
    return this.notificaitonRepository.getByUserId(userId)
  }

  async createNotification(userId: string, title: string, message: string, type: 'info' | 'warning' | 'success' = 'info'): Promise<NotificationDto>{
    return this.notificaitonRepository.create(userId, title, message, type)
  }

}
