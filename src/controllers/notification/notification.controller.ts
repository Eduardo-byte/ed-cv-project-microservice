import { Controller, Get, Req } from '@nestjs/common';
import { AuthenticatedRequest } from 'src/auth/auth.guard';
import { NotificationDto } from 'src/models/notification.dto';
import { NotificationService } from 'src/services/notification/notification.service';

@Controller("/notification")
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}
  /*
    Add this if you want a specific rate limit
    @Throttle({ short: { ttl: 1000, limit: 1 }, long: { ttl: 60000, limit: 20 } })
  */

  @Get("/")
  async getNotificationByUserId(@Req() request: AuthenticatedRequest): Promise<NotificationDto[]> {
    const userId = request.user.sub;
    return this.notificationService.getNotificationByUserId(userId);
  }
}
