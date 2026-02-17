import Hashids from 'hashids';
import {
  BeforeInsert,
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Category } from '../categories/entities/category.entity';
import { OrderDetail } from 'src/modules/orders/entities/order-detail.entity';

@Entity('products')
export class Product {
  @PrimaryColumn()
  id: string;

  @BeforeInsert()
  generateId() {
    if (!this.id) {
      this.id = new Hashids(process.env.ID_SECRET, 10).encode(Date.now());
    }
  }

  @ManyToOne(() => Category, (category) => category.products)
  @JoinColumn({ name: 'category_id' })
  category: Category;

  @Column()
  name_product: string;

  @Column()
  slug: string;

  @Column({ type: 'text' })
  description: string;

  @Column()
  price: number;

  @Column()
  grade: string;

  @Column()
  sku: string;

  @Column({ nullable: true })
  size: string;

  @Column()
  thumbnail: string;

  @Column({ default: true })
  stock_ready: boolean;

  @Column({ default: false })
  popular: boolean;

  @Column({ type: 'json' })
  images: string[];

  @Column({ type: 'json', nullable: true })
  video: string[];

  @OneToMany(() => OrderDetail, (orderDetail) => orderDetail.product)
  orderDetails: OrderDetail[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
