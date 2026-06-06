import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { PaymentsService } from './payments.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { ListPaymentsQueryDto } from './dto/list-payments.dto';
import { RevenueQueryDto } from './dto/revenue-query.dto';
import { PaginationQueryDto } from '../../common/dto/pagination.dto';

@ApiTags('payments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Roles('admin', 'receptionist')
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreatePaymentDto) {
    return this.paymentsService.recordPayment(dto);
  }

  @Roles('admin', 'receptionist')
  @Get()
  list(@Query() query: ListPaymentsQueryDto) {
    return this.paymentsService.getAll({
      page: query.page ?? 1,
      limit: query.limit ?? 20,
      memberId: query.memberId,
      method: query.method,
      startDate: query.startDate,
      endDate: query.endDate,
    });
  }

  @Roles('admin', 'receptionist')
  @Get('reports/daily')
  daily(@Query() query: RevenueQueryDto) {
    return {
      date: query.date ?? new Date(),
      total: query.date
        ? this.paymentsService.getDailyRevenue(query.date)
        : this.paymentsService.getDailyRevenue(),
    };
  }

  @Roles('admin')
  @Get('reports/monthly')
  monthly(@Query() query: RevenueQueryDto) {
    const now = new Date();
    const month = query.month ?? now.getMonth() + 1;
    const year = query.year ?? now.getFullYear();
    return {
      month,
      year,
      total: this.paymentsService.getMonthlyRevenue(month, year),
    };
  }

  @Roles('admin', 'receptionist')
  @Get('member/:memberId')
  byMember(
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @Query() pagination: PaginationQueryDto,
  ) {
    return this.paymentsService.getByMember(
      memberId,
      pagination.page!,
      pagination.limit!,
    );
  }

  @Roles('admin', 'receptionist')
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.paymentsService.getById(id);
  }
}
