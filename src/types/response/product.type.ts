import { ResponseModel } from './index.type';

export class ProductData {
  id: string;
  name_product: string;
  slug: string;
  sku: string;
  categoryId: string;
  price: number;
  description: string;
  grade: string;
  size: string;
  thumbnail: string;
  stock_ready: boolean;
  popular: boolean;
  images: string[];
  video?: string[];
  createdAt?: Date;
  updatedAt?: Date;
}

export class ProductResponse extends ResponseModel<ProductData> {
  message: string;
  data?: ProductData;
  datas?: ProductData[];
}
