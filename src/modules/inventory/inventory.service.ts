import { Injectable, NotFoundException } from '@nestjs/common';
import {
  InventoryRepository,
  ListInventoryFilters,
} from './inventory.repository';
import { CreateEquipmentDto } from './dto/create-equipment.dto';
import { UpdateEquipmentDto } from './dto/update-equipment.dto';
import { InventoryItem } from '../../database/schema/inventory.schema';
import { PaginatedResponse, paginated } from '../../common/dto/pagination.dto';

@Injectable()
export class InventoryService {
  constructor(private readonly inventoryRepository: InventoryRepository) {}

  async addEquipment(dto: CreateEquipmentDto): Promise<InventoryItem> {
    return this.inventoryRepository.create({
      name: dto.name,
      category: dto.category,
      quantity: dto.quantity,
      condition: dto.condition,
      nextMaintenanceDate: dto.nextMaintenanceDate ?? null,
      notes: dto.notes ?? null,
    });
  }

  async getAll(filters: ListInventoryFilters) {
    return this.inventoryRepository.findAll(filters);
  }

  async getById(id: string): Promise<InventoryItem> {
    const row = await this.inventoryRepository.findById(id);
    if (!row) throw new NotFoundException('Equipment not found');
    return row;
  }

  async updateEquipment(
    id: string,
    dto: UpdateEquipmentDto,
  ): Promise<InventoryItem> {
    await this.getById(id);
    return this.inventoryRepository.update(id, {
      ...(dto.name !== undefined && { name: dto.name }),
      ...(dto.category !== undefined && { category: dto.category }),
      ...(dto.quantity !== undefined && { quantity: dto.quantity }),
      ...(dto.condition !== undefined && { condition: dto.condition }),
      ...(dto.nextMaintenanceDate !== undefined && {
        nextMaintenanceDate: dto.nextMaintenanceDate,
      }),
      ...(dto.notes !== undefined && { notes: dto.notes }),
    });
  }

  async deleteEquipment(id: string): Promise<{ deleted: true }> {
    await this.getById(id);
    await this.inventoryRepository.softDelete(id);
    return { deleted: true };
  }

  async getMaintenanceDue(
    page: number,
    limit: number,
  ): Promise<PaginatedResponse<InventoryItem>> {
    const { rows, total } = await this.inventoryRepository.getMaintenanceDue({
      page,
      limit,
    });
    return paginated(rows, total, page, limit);
  }
}
