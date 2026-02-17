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
import { Public } from 'src/common/decorators/public.decorator';
import { Roles } from 'src/common/decorators/role.decorator';
import { WebResponse } from 'src/types/response/index.type';
import { CreateProductDto, UpdateProductDto } from './dto/create-product.dto';
import { ProductsService } from './products.service';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Roles('admin', 'owner')
  @Post('create')
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Body() createProductDto: CreateProductDto,
  ): Promise<WebResponse> {
    const result = await this.productsService.create(createProductDto);
    return {
      message: result.message,
      data: result.data,
    };
  }

  @Public()
  @Get('find-all')
  @HttpCode(HttpStatus.OK)
  async findAll(): Promise<WebResponse> {
    const result = await this.productsService.findAll();
    return {
      message: result.message,
      data: result.datas,
    };
  }

  @Public()
  @Get(':id')
  @HttpCode(HttpStatus.OK)
  async findOne(@Param('id') id: string): Promise<WebResponse> {
    const result = await this.productsService.findOne(id);
    return {
      message: result.message,
      data: result.data,
    };
  }

  @Roles('admin', 'owner')
  @Put('update/:id')
  @HttpCode(HttpStatus.OK)
  async update(
    @Param('id') id: string,
    @Body() updateProductDto: UpdateProductDto,
  ): Promise<WebResponse> {
    const result = await this.productsService.update(id, updateProductDto);
    return {
      message: result.message,
      data: result.data,
    };
  }

  @Roles('admin', 'owner')
  @Delete('delete/:id')
  @HttpCode(HttpStatus.OK)
  async remove(@Param('id') id: string): Promise<WebResponse> {
    const result = await this.productsService.remove(id);
    return {
      message: result.message,
    };
  }
}
