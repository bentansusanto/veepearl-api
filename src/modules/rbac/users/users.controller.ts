import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import { Roles } from 'src/common/decorators/role.decorator';
import { WebResponse } from 'src/types/response/index.type';
import { CreateUserDto } from './dto/create-user.dto';
import { UsersService } from './users.service';
import { CurrentUser } from 'src/common/decorators/user.decorator';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Roles('owner', 'admin')
  @Post('create')
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() createUserDto: CreateUserDto): Promise<WebResponse> {
    const result = await this.usersService.createUser(createUserDto);
    return {
      message: result.message,
      data: result.data,
    };
  }

  @Roles('owner', 'admin')
  @Get('find-all')
  @HttpCode(HttpStatus.OK)
  async findAll():Promise<WebResponse> {
    const result = await this.usersService.findAll();
    return {
      message: result.message,
      data: result.datas,
    };
  }

  @Roles('owner', 'admin')
  @Get(':id')
  @HttpCode(HttpStatus.OK)
  async findOne(@Param('id') id: string):Promise<WebResponse> {
    const result = await this.usersService.findOne(id);
    return {
      message: result.message,
      data: result.data,
    };
  }

  @Get('me')
  @HttpCode(HttpStatus.OK)
  async findMe(@CurrentUser() user: any):Promise<WebResponse> {
    const result = await this.usersService.findOne(user.id);
    return {
      message: result.message,
      data: result.data,
    };
  }

  // @Put(':id')
  // update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
  //   return this.usersService.update(id, updateUserDto);
  // }

  @Roles('owner', 'admin')
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async remove(@Param('id') id: string):Promise<WebResponse> {
    const result = await this.usersService.remove(id);
    return {
      message: result.message,
      data: result.data,
    };
  }
}
