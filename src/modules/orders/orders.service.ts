import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { WINSTON_MODULE_NEST_PROVIDER } from 'nest-winston';
import { errOrderMessage } from 'src/libs/errors/order_error';
import { successOrderMessage } from 'src/libs/success/order_success';
import { Product } from 'src/modules/products/entities/product.entity';
import { OrderResponse } from 'src/types/response/order.type';
import { In, Repository } from 'typeorm';
import { Logger } from 'winston';
import { PemesansService } from '../pemesans/pemesans.service';
import { ProductsService } from '../products/products.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { OrderDetail } from './entities/order-detail.entity';
import { Order, OrderStatus } from './entities/order.entity';

@Injectable()
export class OrdersService {
  constructor(
    @Inject(WINSTON_MODULE_NEST_PROVIDER) private readonly logger: Logger,
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(OrderDetail)
    private readonly orderDetailRepository: Repository<OrderDetail>,
    private readonly productService: ProductsService,
    private readonly pemesansService: PemesansService,
  ) {}

  // create orders
  async create(
    user: any,
    createOrderDto: CreateOrderDto,
  ): Promise<OrderResponse> {
    try {
      const { items, notes } = createOrderDto;

      // 1. Find existing draft order
      let order = await this.orderRepository.findOne({
        where: { user: { id: user.id }, status: OrderStatus.DRAFT },
        relations: ['orderDetails', 'orderDetails.product'],
      });

      // 2. If not exists, create new
      if (!order) {
        // Validate if there is any ongoing order (not DELIVERED, not CANCELLED, not DRAFT)
        // Since we already checked for DRAFT above, we just need to check for PROCESSING or SHIPPED
        const ongoingOrder = await this.orderRepository.findOne({
          where: {
            user: { id: user.id },
            status: In([OrderStatus.PROCESSING, OrderStatus.SHIPPED]),
          },
        });

        if (ongoingOrder) {
          throw new BadRequestException(
            'You have an ongoing order. Please wait until it is delivered.',
          );
        }

        order = this.orderRepository.create({
          user: { id: user.id },
          status: OrderStatus.DRAFT,
          subtotal: 0,
          orderDetails: [],
          notes: notes,
        });
        order = await this.orderRepository.save(order);
      } else {
        // If updating existing order, update notes if provided
        if (notes) {
          order.notes = notes;
        }
      }

      // 3. Process items
      for (const itemDto of items) {
        const productResponse = await this.productService.findOne(
          itemDto.productId,
        );
        const productData = productResponse.data;

        if (!productData) {
          throw new NotFoundException(
            `Product with ID ${itemDto.productId} not found`,
          );
        }

        let detail = order.orderDetails.find(
          (od) => od.product.id === productData.id,
        );

        if (detail) {
          detail.qty += itemDto.qty;
          detail.price = productData.price; // Update price to current
          detail.total = detail.qty * detail.price;
          await this.orderDetailRepository.save(detail);
        } else {
          // Need to fetch full entity for relationship because ProductData is just a DTO/POJO
          // But TypeORM create can accept partial entity with ID
          const productEntity = { id: productData.id } as Product;

          detail = this.orderDetailRepository.create({
            order: order,
            product: productEntity,
            qty: itemDto.qty,
            price: productData.price,
            total: itemDto.qty * productData.price,
          });
          await this.orderDetailRepository.save(detail);
        }
      }

      // 4. Recalculate subtotal
      const updatedOrderDetails = await this.orderDetailRepository.find({
        where: { order: { id: order.id } },
      });
      order.subtotal = updatedOrderDetails.reduce(
        (sum, od) => sum + Number(od.total),
        0,
      );

      await this.orderRepository.save(order);

      const finalOrder = await this.orderRepository.findOne({
        where: { id: order.id },
        relations: ['orderDetails', 'orderDetails.product', 'pemesan'],
      });

      return {
        message: successOrderMessage.SUCCESS_CREATE_ORDER,
        data: {
          id: finalOrder.id,
          subtotal: finalOrder.subtotal,
          notes: finalOrder.notes,
          status: finalOrder.status,
          createdAt: finalOrder.createdAt,
          updatedAt: finalOrder.updatedAt,
          pemesan_id: finalOrder.pemesan?.id,
          order_items: finalOrder.orderDetails.map((od) => ({
            id: od.id,
            order_id: finalOrder.id,
            product_id: od.product?.id,
            quantity: od.qty,
            price: od.price,
            createdAt: od.createdAt,
            updatedAt: od.updatedAt,
          })),
        },
      };
    } catch (error) {
      this.logger.error(errOrderMessage.ERR_CREATE_ORDER, error);
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        errOrderMessage.ERR_CREATE_ORDER,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  // find all orders
  findAll() {
    return `This action returns all orders`;
  }

  // find order by id
  findOne(id: string) {
    return this.orderRepository.findOne({
      where: { id },
      relations: ['pemesan', 'orderDetails', 'orderDetails.product'],
    });
  }

  // update order by id
  async update(id: string, updateOrderDto: UpdateOrderDto):Promise<any> {
    try {

    } catch (error) {
      this.logger.error(errOrderMessage.ERR_UPDATE_ORDER, error);
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        errOrderMessage.ERR_UPDATE_ORDER,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  // cancel order by id
  cancelOrder(id: string) {
    return `This action cancels a #${id} order`;
  }
}
