import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { NotificationsService } from './notifications.service';
import { SendNotificationDto } from './dto/send-notification.dto';
import { PaginationQueryDto } from '../../common/dto/pagination.dto';

@ApiTags('notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Roles('admin')
  @Post('announcement')
  @HttpCode(HttpStatus.CREATED)
  announcement(@Body() dto: SendNotificationDto) {
    return this.notificationsService.sendAnnouncement(dto);
  }

  @Roles('admin')
  @Get()
  list(@Query() pagination: PaginationQueryDto) {
    return this.notificationsService.listAll(
      pagination.page!,
      pagination.limit!,
    );
  }
}
