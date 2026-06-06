import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { eq, isNull, and } from 'drizzle-orm';
import { Inject } from '@nestjs/common';
import { NotificationsRepository } from './notifications.repository';
import { MembersRepository } from '../members/members.repository';
import { Notification } from '../../database/schema/notifications.schema';
import { Member } from '../../database/schema/members.schema';
import { DATABASE_TOKEN } from '../../database/providers/database.constants';
import type { AppDatabase } from '../../database/providers/database.provider';
import { members } from '../../database/schema/members.schema';
import { MailService } from '../../common/mail/mail.service';
import { PaginatedResponse, paginated } from '../../common/dto/pagination.dto';

export interface LogNotificationInput {
  title: string;
  message: string;
  type: 'expiry' | 'payment' | 'birthday' | 'announcement';
  targetId?: string | null;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly notificationsRepository: NotificationsRepository,
    private readonly membersRepository: MembersRepository,
    @Inject(DATABASE_TOKEN) private readonly db: AppDatabase,
    private readonly mailService: MailService,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async autoExpireMemberships(): Promise<number> {
    try {
      const count = await this.membersRepository.expireOverdueMembers();
      this.logger.log(`Auto-expired ${count} memberships`);
      return count;
    } catch (err) {
      this.logger.error('Auto-expiry cron failed', err as Error);
      return 0;
    }
  }

  @Cron(CronExpression.EVERY_DAY_AT_8AM)
  async sendExpiryReminders(): Promise<void> {
    try {
      const { rows: expiring } =
        await this.membersRepository.getExpiringSoon(3);
      for (const member of expiring) {
        const notification = await this.logNotification({
          title: 'Membership expiring soon',
          message: `Hello ${member.fullName}, your membership expires on ${member.expiryDate}. Renew now to keep training.`,
          type: 'expiry',
          targetId: member.id,
        });
        await this.dispatchEmail(notification, member);
      }
      this.logger.log(
        `Queued ${expiring.length} expiry reminder notifications`,
      );
    } catch (err) {
      this.logger.error('Failed to send expiry reminders', err as Error);
    }
  }

  @Cron(CronExpression.EVERY_DAY_AT_9AM)
  async sendBirthdayMessages(): Promise<void> {
    this.logger.log('Birthday check ran (no birthday field in member schema)');
  }

  async sendAnnouncement(input: LogNotificationInput): Promise<Notification> {
    const allMembers = await this.db
      .select()
      .from(members)
      .where(and(isNull(members.deletedAt), eq(members.status, 'active')));
    const notification = await this.logNotification(input);
    for (const member of allMembers) {
      await this.dispatchEmail(notification, member);
    }
    return notification;
  }

  async sendPaymentConfirmation(
    memberId: string,
    receiptNumber: string,
  ): Promise<Notification> {
    const member = await this.membersRepository.findById(memberId);
    const notification = await this.logNotification({
      title: 'Payment confirmation',
      message: `Receipt ${receiptNumber} received. Thank you for your payment!`,
      type: 'payment',
      targetId: memberId,
    });
    if (member) await this.dispatchEmail(notification, member);
    return notification;
  }

  async logNotification(data: LogNotificationInput): Promise<Notification> {
    return this.notificationsRepository.create({
      title: data.title,
      message: data.message,
      type: data.type,
      targetId: data.targetId ?? null,
      isSent: false,
    });
  }

  async listAll(
    page: number,
    limit: number,
  ): Promise<PaginatedResponse<Notification>> {
    const { rows, total } = await this.notificationsRepository.findAll({
      page,
      limit,
    });
    return paginated(rows, total, page, limit);
  }

  async dispatchAfterCommit(
    notificationId: string,
    member: Member,
  ): Promise<void> {
    const { rows } = await this.notificationsRepository.findAll({
      page: 1,
      limit: 1000,
    });
    const notification = rows.find((r) => r.id === notificationId);
    if (!notification) return;
    await this.dispatchEmail(notification, member);
  }

  private async dispatchEmail(
    notification: Notification,
    member?: Member,
  ): Promise<void> {
    const recipient =
      member?.email ??
      (notification.targetId
        ? (await this.membersRepository.findById(notification.targetId))?.email
        : null);
    if (!recipient) {
      this.logger.debug(
        `No email for notification ${notification.id}, marking sent anyway`,
      );
      await this.notificationsRepository.markAsSent(notification.id);
      return;
    }
    const ok = await this.mailService.send({
      to: recipient,
      subject: notification.title,
      text: notification.message,
    });
    if (ok) {
      await this.notificationsRepository.markAsSent(notification.id);
    }
  }
}
