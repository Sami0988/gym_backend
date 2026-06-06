import { Injectable, NotFoundException } from '@nestjs/common';
import { MembershipPlansRepository } from './membership-plans.repository';
import { CreatePlanDto } from './dto/create-plan.dto';
import { UpdatePlanDto } from './dto/update-plan.dto';
import { MembershipPlan } from '../../database/schema/membership-plans.schema';
import { PaginatedResponse, paginated } from '../../common/dto/pagination.dto';

@Injectable()
export class MembershipPlansService {
  constructor(private readonly plansRepository: MembershipPlansRepository) {}

  async createPlan(dto: CreatePlanDto): Promise<MembershipPlan> {
    return this.plansRepository.create({
      name: dto.name,
      durationDays: String(dto.durationDays),
      price: dto.price,
      description: dto.description ?? null,
      isActive: true,
    });
  }

  async getAll(
    page: number,
    limit: number,
  ): Promise<PaginatedResponse<MembershipPlan>> {
    const { rows, total } = await this.plansRepository.findAll({ page, limit });
    return paginated(rows, total, page, limit);
  }

  async getById(id: string): Promise<MembershipPlan> {
    const plan = await this.plansRepository.findById(id);
    if (!plan) throw new NotFoundException('Plan not found');
    return plan;
  }

  async updatePlan(id: string, dto: UpdatePlanDto): Promise<MembershipPlan> {
    await this.getById(id);
    return this.plansRepository.update(id, {
      ...(dto.name !== undefined && { name: dto.name }),
      ...(dto.durationDays !== undefined && {
        durationDays: String(dto.durationDays),
      }),
      ...(dto.price !== undefined && { price: dto.price }),
      ...(dto.description !== undefined && { description: dto.description }),
    });
  }

  async deactivatePlan(id: string): Promise<MembershipPlan> {
    await this.getById(id);
    return this.plansRepository.softDelete(id);
  }
}
