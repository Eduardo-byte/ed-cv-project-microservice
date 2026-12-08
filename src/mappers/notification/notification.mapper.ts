import { Injectable } from "@nestjs/common";
import { NotificationDto } from "src/models/notification.dto";

@Injectable()
export class NotificationMapper {
    constructor() { }

    entityToListDto(data: any[]): NotificationDto[] {
        return data.map((notification: any) => this.toDomain(notification));
    }

    toDomain(notification: any): NotificationDto {
        return {
            id: notification.id,
            userId: notification.user_id,
            type: notification.type,
            title: notification.title,
            message: notification.message,
            isRead: notification.read,
            createdAt: notification.created_at
        };
    }
}