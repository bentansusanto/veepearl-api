import { ResponseModel } from './index.type';

export class OrderData {
  id: string;
  pemesan_id?: string;
  subtotal: number;
  order_items?: OrderItemData[];
  notes?: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}

export class OrderItemData {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  price: number;
  createdAt: Date;
  updatedAt: Date;
}

export class OrderResponse extends ResponseModel<OrderData> {
  message: string;
  data?: OrderData;
  datas?: OrderData[];
}
