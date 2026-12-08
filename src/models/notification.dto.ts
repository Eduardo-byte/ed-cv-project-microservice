export class NotificationDto {
    id?: bigint;
    userId?: bigint;
    type?: string;
    title: string = '';
    message?: string;
    isRead?: boolean;
    createdAt?: string;
}