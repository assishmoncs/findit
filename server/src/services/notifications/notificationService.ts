import { Types } from 'mongoose';
import { Notification, NotificationType } from '../../models';

export interface CreateNotificationInput {
  tenantId: Types.ObjectId | string;
  userId: Types.ObjectId | string;
  type: NotificationType;
  title: string;
  message: string;
  referenceId?: Types.ObjectId | string | null;
  referenceType?: 'REPORT' | 'MATCH' | 'CLAIM' | 'USER' | null;
}

export async function createNotification(input: CreateNotificationInput): Promise<void> {
  await Notification.create({
    tenantId: new Types.ObjectId(String(input.tenantId)),
    userId: new Types.ObjectId(String(input.userId)),
    type: input.type,
    title: input.title,
    message: input.message,
    referenceId: input.referenceId ? new Types.ObjectId(String(input.referenceId)) : null,
    referenceType: input.referenceType || null,
    isRead: false
  });
}
