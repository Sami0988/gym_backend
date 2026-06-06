import { Controller, Get, Header, Query, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { ReportsService } from './reports.service';
import { PaginationQueryDto } from '../../common/dto/pagination.dto';

@ApiTags('reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Roles('admin')
  @Get('members/active')
  activeMembers() {
    return this.reportsService.getTotalActiveMembers();
  }

  @Roles('admin')
  @Get('members/expiring')
  expiring(@Query('days') days = '7', @Query() pagination: PaginationQueryDto) {
    return this.reportsService.getExpiringSoon(
      parseInt(days, 10) || 7,
      pagination.page!,
      pagination.limit!,
    );
  }

  @Roles('admin')
  @Get('revenue')
  revenue(@Query('month') month?: string, @Query('year') year?: string) {
    const now = new Date();
    return this.reportsService.getRevenueComparison(
      month ? parseInt(month, 10) : now.getMonth() + 1,
      year ? parseInt(year, 10) : now.getFullYear(),
    );
  }

  @Roles('admin')
  @Get('plans/popular')
  popularPlan() {
    return this.reportsService.getMostPopularPlan();
  }

  @Roles('admin')
  @Get('attendance/trends')
  trends(
    @Query('startDate') startDate: string | undefined,
    @Query('endDate') endDate: string | undefined,
    @Query() pagination: PaginationQueryDto,
  ) {
    const end = endDate ? new Date(endDate) : new Date();
    const start = startDate
      ? new Date(startDate)
      : new Date(end.getTime() - 30 * 24 * 60 * 60 * 1000);
    return this.reportsService.getAttendanceTrends(
      start,
      end,
      pagination.page!,
      pagination.limit!,
    );
  }

  @Roles('admin')
  @Get('export/members')
  @Header('Content-Type', 'text/csv')
  @Header('Content-Disposition', 'attachment; filename="members.csv"')
  async exportMembers(@Res() res: Response) {
    const csv = await this.reportsService.exportMembersCsv();
    res.send(csv);
  }

  @Roles('admin')
  @Get('export/payments')
  @Header('Content-Type', 'text/csv')
  @Header('Content-Disposition', 'attachment; filename="payments.csv"')
  async exportPayments(@Res() res: Response) {
    const csv = await this.reportsService.exportPaymentsCsv();
    res.send(csv);
  }
}
