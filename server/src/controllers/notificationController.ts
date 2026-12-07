import { NextFunction, Request, Response } from 'express';
import { Notification } from '../models';
import { tenantScope } from '../middleware/tenant';
import { sendSuccess } from '../utils/apiResponse';
import { NotFoundError } from '../utils/errors';

export async function listNotifications(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const filter = tenantScope(req, { userId: req.auth!.userId });
    const [notifications, unreadCount] = await Promise.all([
      Notification.find(filter).sort({ createdAt: -1 }).limit(50).lean(),
      Notification.countDocuments({ ...filter, isRead: false })
    ]);

    return sendSuccess(res, { notifications, unreadCount });
  } catch (err) {
    return next(err);
  }
}

export async function markNotificationRead(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const notification = await Notification.findOneAndUpdate(
      tenantScope(req, { _id: req.params.id, userId: req.auth!.userId }),
      { $set: { isRead: true } },
      { new: true }
    );
    if (!notification) throw new NotFoundError('Notification not found');
    return sendSuccess(res, { notification }, 'Notification marked as read');
  } catch (err) {
    return next(err);
  }
}

export async function markAllNotificationsRead(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    await Notification.updateMany(
      tenantScope(req, { userId: req.auth!.userId, isRead: false }),
      { $set: { isRead: true } }
    );
    return sendSuccess(res, { updated: true }, 'All notifications marked as read');
  } catch (err) {
    return next(err);
  }
}
