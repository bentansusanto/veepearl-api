import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import { CurrentUser } from 'src/common/decorators/user.decorator';
import { WebResponse } from 'src/types/response/index.type';
import { CreateProfileDto, UpdateProfileDto } from './dto/create-profile.dto';
import { ProfilesService } from './profiles.service';

@Controller('profiles')
export class ProfilesController {
  constructor(private readonly profilesService: ProfilesService) {}

  @Post('create')
  @HttpCode(HttpStatus.CREATED)
  async create(
    @CurrentUser() user: any,
    @Body() createProfileDto: CreateProfileDto,
  ): Promise<WebResponse> {
    const result = await this.profilesService.create(user.id, createProfileDto);
    return {
      message: result.message,
      data: result.data,
    };
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  async findOne(
    @CurrentUser() user: any,
    @Param('id') id: string,
  ): Promise<WebResponse> {
    const result = await this.profilesService.findOne(user.id, id);
    return {
      message: result.message,
      data: result.data,
    };
  }

  @Put('update/:id')
  async update(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() updateProfileDto: UpdateProfileDto,
  ): Promise<WebResponse> {
    const result = await this.profilesService.update(
      user.id,
      id,
      updateProfileDto,
    );
    return {
      message: result.message,
      data: result.data,
    };
  }

  @Delete('delete/:id')
  @HttpCode(HttpStatus.OK)
  async remove(
    @CurrentUser() user: any,
    @Param('id') id: string,
  ): Promise<WebResponse> {
    const result = await this.profilesService.remove(user.id, id);
    return {
      message: result.message,
    };
  }
}
