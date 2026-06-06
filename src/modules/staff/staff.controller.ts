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
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { imageUploadOptions } from '../../common/storage/image-upload.config';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { StaffService } from './staff.service';
import { CreateStaffDto } from './dto/create-staff.dto';
import { UpdateStaffDto } from './dto/update-staff.dto';
import { RecordSalaryDto } from './dto/record-salary.dto';
import { PaginationQueryDto } from '../../common/dto/pagination.dto';

@ApiTags('staff')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('staff')
export class StaffController {
  constructor(private readonly staffService: StaffService) {}

  @Roles('admin')
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreateStaffDto) {
    return this.staffService.createStaff(dto);
  }

  @Roles('admin', 'receptionist')
  @Get()
  list(@Query('page') page = '1', @Query('limit') limit = '20') {
    return this.staffService.getAll({
      page: parseInt(page, 10) || 1,
      limit: parseInt(limit, 10) || 20,
    });
  }

  @Roles('admin', 'receptionist')
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.staffService.getById(id);
  }

  @Roles('admin')
  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateStaffDto) {
    return this.staffService.updateStaff(id, dto);
  }

  @Roles('admin')
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.staffService.deactivateStaff(id);
  }

  @Roles('admin', 'receptionist')
  @Post(':id/checkin')
  @HttpCode(HttpStatus.CREATED)
  checkin(@Param('id', ParseUUIDPipe) id: string) {
    return this.staffService.checkIn(id);
  }

  @Roles('admin', 'receptionist')
  @Post(':id/checkout')
  @HttpCode(HttpStatus.OK)
  checkout(@Param('id', ParseUUIDPipe) id: string) {
    return this.staffService.checkOut(id);
  }

  @Roles('admin')
  @Post(':id/salary')
  @HttpCode(HttpStatus.CREATED)
  salary(@Param('id', ParseUUIDPipe) id: string, @Body() dto: RecordSalaryDto) {
    return this.staffService.recordSalary(id, dto.amount, dto.month, dto.year);
  }

  @Roles('admin')
  @Get(':id/salary')
  salaryHistory(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() pagination: PaginationQueryDto,
  ) {
    return this.staffService.getSalaryHistory(
      id,
      pagination.page!,
      pagination.limit!,
    );
  }

  @Roles('admin')
  @Post(':id/photo')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
      required: ['file'],
    },
  })
  @UseInterceptors(FileInterceptor('file', imageUploadOptions))
  @HttpCode(HttpStatus.OK)
  uploadPhoto(
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.staffService.uploadPhoto(id, file);
  }
}
