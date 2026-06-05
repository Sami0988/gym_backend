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
import { AttendanceService } from './attendance.service';
import { CheckinDto } from './dto/checkin.dto';
import { ListAttendanceQueryDto } from './dto/list-attendance.dto';

@ApiTags('attendance')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('attendance')
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Roles('admin', 'receptionist')
  @Post('checkin')
  @HttpCode(HttpStatus.CREATED)
  checkin(@Body() dto: CheckinDto) {
    return this.attendanceService.checkIn(dto);
  }

  @Roles('admin', 'receptionist')
  @Post('checkout')
  @HttpCode(HttpStatus.OK)
  checkout(@Body('memberId', ParseUUIDPipe) memberId: string) {
    return this.attendanceService.checkOut(memberId);
  }

  @Roles('admin', 'receptionist')
  @Get('today')
  today() {
    return this.attendanceService.getTodayAttendance();
  }

  @Roles('admin', 'receptionist')
  @Get('inside')
  inside() {
    return this.attendanceService.getCurrentlyInside();
  }

  @Roles('admin', 'receptionist')
  @Get('member/:memberId')
  byMember(@Param('memberId', ParseUUIDPipe) memberId: string) {
    return this.attendanceService.getByMember(memberId);
  }

  @Roles('admin', 'receptionist')
  @Get()
  list(@Query() query: ListAttendanceQueryDto) {
    return this.attendanceService.getTodayAttendance();
  }
}
