import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { eq, sql } from 'drizzle-orm';
import { PaymentsRepository, ListPaymentsFilters } from './payments.repository';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { Payment } from '../../database/schema/payments.schema';
import { MembersRepository } from '../members/members.repository';
import { MembershipPlansRepository } from '../membership-plans/membership-plans.repository';
import { NotificationsService } from '../notifications/notifications.service';
import { DATABASE_TOKEN } from '../../database/providers/database.constants';
import type { AppDatabase } from '../../database/providers/database.provider';
import { members } from '../../database/schema/members.schema';
import { payments } from '../../database/schema/payments.schema';
import { notifications } from '../../database/schema/notifications.schema';
import { PaginatedResponse, paginated } from '../../common/dto/pagination.dto';

@Injectable()
export class PaymentsService {
  constructor(
    @Inject(DATABASE_TOKEN) private readonly db: AppDatabase,
    private readonly paymentsRepository: PaymentsRepository,
    private readonly membersRepository: MembersRepository,
    private readonly plansRepository: MembershipPlansRepository,
    private readonly notificationsService: NotificationsService,
  ) {}

  async recordPayment(dto: CreatePaymentDto): Promise<Payment> {
    const member = await this.membersRepository.findById(dto.memberId);
    if (!member) throw new NotFoundException('Member not found');
    const plan = await this.plansRepository.findById(dto.membershipPlanId);
    if (!plan) throw new NotFoundException('Plan not found');

    const paidAt = new Date();
    const base = member.expiryDate ? new Date(member.expiryDate) : new Date();
    if (base < paidAt) base.setTime(paidAt.getTime());
    base.setDate(base.getDate() + parseInt(plan.durationDays, 10));
    const expiryStr = base.toISOString().slice(0, 10);
    const receipt = this.generateReceiptNumber();

    const result = await this.db.transaction(async (tx) => {
      const [payment] = await tx
        .insert(payments)
        .values({
          memberId: dto.memberId,
          amount: dto.amount,
          paymentMethod: dto.paymentMethod,
          membershipPlanId: dto.membershipPlanId,
          expiryDate: expiryStr,
          receiptNumber: receipt,
          notes: dto.notes ?? null,
          paidAt,
        })
        .returning();
      if (!payment) throw new Error('Failed to insert payment');

      await tx
        .update(members)
        .set({ expiryDate: expiryStr, status: 'active', updatedAt: new Date() })
        .where(eq(members.id, dto.memberId));

      const [notification] = await tx
        .insert(notifications)
        .values({
          title: 'Payment received',
          message: `Payment of ${dto.amount} received. Receipt ${receipt}.`,
          type: 'payment',
          targetId: dto.memberId,
          isSent: false,
        })
        .returning();

      return { payment, notification };
    });

    if (result.notification) {
      await this.notificationsService.dispatchAfterCommit(
        result.notification.id,
        member,
      );
    }
    return result.payment;
  }

  async getAll(filters: ListPaymentsFilters) {
    return this.paymentsRepository.findAll(filters);
  }

  async getById(id: string): Promise<Payment> {
    const payment = await this.paymentsRepository.findById(id);
    if (!payment) throw new NotFoundException('Payment not found');
    return payment;
  }

  async getByMember(
    memberId: string,
    page: number,
    limit: number,
  ): Promise<PaginatedResponse<Payment>> {
    const { rows, total } = await this.paymentsRepository.findByMember(
      memberId,
      { page, limit },
    );
    return paginated(rows, total, page, limit);
  }

  generateReceiptNumber(): string {
    const now = new Date();
    const ymd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(
      2,
      '0',
    )}${String(now.getDate()).padStart(2, '0')}`;
    const rand = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
    return `GYM-${ymd}-${rand}`;
  }

  async getDailyRevenue(date?: Date): Promise<number> {
    return this.paymentsRepository.getDailyRevenue(date ?? new Date());
  }

  async getMonthlyRevenue(month?: number, year?: number): Promise<number> {
    const now = new Date();
    return this.paymentsRepository.getMonthlyRevenue(
      month ?? now.getMonth() + 1,
      year ?? now.getFullYear(),
    );
  }
}
