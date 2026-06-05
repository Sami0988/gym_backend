import {
  Body,
  Controller,
  Get,
  Patch,
  Post,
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
import { GymProfileService } from './gym-profile.service';
import { UpdateGymProfileDto } from './dto/update-gym-profile.dto';

@ApiTags('gym-profile')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('gym-profile')
export class GymProfileController {
  constructor(private readonly gymProfileService: GymProfileService) {}

  @Roles('admin', 'receptionist', 'staff', 'member')
  @Get()
  get() {
    return this.gymProfileService.getProfile();
  }

  @Roles('admin')
  @Patch()
  update(@Body() dto: UpdateGymProfileDto) {
    return this.gymProfileService.updateProfile(dto);
  }

  @Roles('admin')
  @Post('logo')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
      required: ['file'],
    },
  })
  @UseInterceptors(FileInterceptor('file', imageUploadOptions))
  uploadLogo(@UploadedFile() file: Express.Multer.File) {
    return this.gymProfileService.uploadLogo(file);
  }
}
