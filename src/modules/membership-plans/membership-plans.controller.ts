import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { MembershipPlansService } from './membership-plans.service';
import { CreatePlanDto } from './dto/create-plan.dto';
import { UpdatePlanDto } from './dto/update-plan.dto';
import { PaginationQueryDto } from '../../common/dto/pagination.dto';

@ApiTags('membership-plans')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('membership-plans')
export class MembershipPlansController {
  constructor(
    private readonly membershipPlansService: MembershipPlansService,
  ) {}

  @Roles('admin')
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreatePlanDto) {
    return this.membershipPlansService.createPlan(dto);
  }

  @Roles('admin', 'receptionist', 'staff', 'member')
  @Get()
  findAll(@Query() query: PaginationQueryDto) {
    return this.membershipPlansService.getAll(query.page!, query.limit!);
  }

  @Roles('admin', 'receptionist', 'staff', 'member')
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.membershipPlansService.getById(id);
  }

  @Roles('admin')
  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdatePlanDto) {
    return this.membershipPlansService.updatePlan(id, dto);
  }

  @Roles('admin')
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.membershipPlansService.deactivatePlan(id);
  }
}
