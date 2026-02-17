import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { WINSTON_MODULE_NEST_PROVIDER } from 'nest-winston';
import { errorProductMessage } from 'src/libs/errors/product_error';
import { successProductMessage } from 'src/libs/success/product_success';
import { ProductResponse } from 'src/types/response/product.type';
import { Repository } from 'typeorm';
import { Logger } from 'winston';
import { CategoriesService } from './categories/categories.service';
import { CreateProductDto, UpdateProductDto } from './dto/create-product.dto';
import { Product } from './entities/product.entity';

@Injectable()
export class ProductsService {
  constructor(
    @Inject(WINSTON_MODULE_NEST_PROVIDER) private readonly logger: Logger,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    private readonly categoryService: CategoriesService,
  ) {}
  // generate slug from name_product
  private generateSlug(name_product: string): string {
    return name_product
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^\w-]+/g, '');
  }

  // create a new product
  async create(createProductDto: CreateProductDto): Promise<ProductResponse> {
    try {
      // check if category id is valid
      const category = await this.categoryService.findOne(
        createProductDto.category_id,
      );
      if (!category) {
        throw new HttpException(
          errorProductMessage.ERROR_FIND_ONE_CATEGORY,
          HttpStatus.BAD_REQUEST,
        );
      }

      // check if slug already exists generated from name_product with add increment number
      let slug = this.generateSlug(createProductDto.name_product);
      let existingProduct = await this.productRepository.findOne({
        where: { slug },
      });
      if (existingProduct) {
        let increment = 1;
        while (existingProduct) {
          slug = `${this.generateSlug(createProductDto.name_product)}-${increment}`;
          existingProduct = await this.productRepository.findOne({
            where: { slug },
          });
          increment++;
        }
      }

      // create a new product
      const product = this.productRepository.create({
        ...createProductDto,
        slug: this.generateSlug(createProductDto.name_product),
        category: {
          id: createProductDto.category_id,
        },
        images: Array.isArray(createProductDto.images)
          ? createProductDto.images
          : [],
        video: Array.isArray(createProductDto.video)
          ? createProductDto.video
          : [],
      });
      await this.productRepository.save(product);
      this.logger.debug(
        `${successProductMessage.SUCCESS_CREATE_PRODUCT}:${product.name_product}`,
      );
      return {
        message: successProductMessage.SUCCESS_CREATE_PRODUCT,
        data: {
          ...product,
          categoryId: product.category.id,
          createdAt: product.createdAt,
          updatedAt: product.updatedAt,
        },
      };
    } catch (error) {
      this.logger.error(
        `${errorProductMessage.ERROR_CREATE_PRODUCT}: ${error.message}`,
      );
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        errorProductMessage.ERROR_CREATE_PRODUCT,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  // find all products
  async findAll(): Promise<ProductResponse> {
    try {
      const products = await this.productRepository.find({
        relations: ['category'],
      });
      if (products.length === 0) {
        this.logger.warn(errorProductMessage.ERROR_FIND_ALL_PRODUCT);
        throw new HttpException(
          errorProductMessage.ERROR_FIND_ALL_PRODUCT,
          HttpStatus.NOT_FOUND,
        );
      }
      return {
        message: successProductMessage.SUCCESS_FIND_ALL_PRODUCT,
        datas: products.map((product) => ({
          ...product,
          images: Array.isArray(product.images) ? product.images : [],
          video: Array.isArray(product.video) ? product.video : [],
          categoryId: product.category.id,
          createdAt: product.createdAt,
          updatedAt: product.updatedAt,
        })),
      };
    } catch (error) {
      this.logger.error(
        `${errorProductMessage.ERROR_FIND_ALL_PRODUCT}: ${error.message}`,
      );
      throw new HttpException(
        errorProductMessage.ERROR_FIND_ALL_PRODUCT,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  // find product id
  async findOne(id: string): Promise<ProductResponse> {
    try {
      const product = await this.productRepository.findOne({
        where: { id },
        relations: ['category'],
      });
      if (!product) {
        throw new HttpException(
          errorProductMessage.ERROR_FIND_ONE_PRODUCT,
          HttpStatus.NOT_FOUND,
        );
      }
      return {
        message: successProductMessage.SUCCESS_FIND_ONE_PRODUCT,
        data: {
          ...product,
          images: Array.isArray(product.images) ? product.images : [],
          video: Array.isArray(product.video) ? product.video : [],
          categoryId: product.category.id,
          createdAt: product.createdAt,
          updatedAt: product.updatedAt,
        },
      };
    } catch (error) {
      this.logger.error(
        `${errorProductMessage.ERROR_FIND_ONE_PRODUCT}: ${error.message}`,
      );
      throw new HttpException(
        errorProductMessage.ERROR_FIND_ONE_PRODUCT,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  // update product id
  async update(
    id: string,
    updateProductDto: UpdateProductDto,
  ): Promise<ProductResponse> {
    try {
      //  check product and category
      const [findCategory, findProduct] = await Promise.all([
        this.categoryService.findOne(updateProductDto.category_id),
        this.findOne(id),
      ]);
      await this.productRepository.update(id, {
        ...updateProductDto,
        slug: this.generateSlug(updateProductDto.name_product),
        category: {
          id: updateProductDto.category_id,
        },
        images: Array.isArray(updateProductDto.images)
          ? updateProductDto.images
          : [],
        video: Array.isArray(updateProductDto.video)
          ? updateProductDto.video
          : [],
        updatedAt: new Date(),
      });
      return {
        message: successProductMessage.SUCCESS_UPDATE_PRODUCT,
        data: {
          ...findProduct.data,
          images: Array.isArray(updateProductDto.images)
            ? updateProductDto.images
            : [],
          video: Array.isArray(updateProductDto.video)
            ? updateProductDto.video
            : [],
          categoryId: findCategory.data.id,
          updatedAt: findProduct.data.updatedAt,
        },
      };
    } catch (error) {
      this.logger.error(
        `${errorProductMessage.ERROR_UPDATE_PRODUCT}: ${error.message}`,
      );
      throw new HttpException(
        errorProductMessage.ERROR_UPDATE_PRODUCT,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async remove(id: string): Promise<ProductResponse> {
    try {
      await this.findOne(id);
      await this.productRepository.softDelete(id);
      return {
        message: successProductMessage.SUCCESS_DELETE_PRODUCT,
      };
    } catch (error) {
      this.logger.error(
        `${errorProductMessage.ERROR_DELETE_PRODUCT}: ${error.message}`,
      );
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        errorProductMessage.ERROR_DELETE_PRODUCT,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
