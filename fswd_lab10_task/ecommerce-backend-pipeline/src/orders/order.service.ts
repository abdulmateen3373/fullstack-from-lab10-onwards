import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrderModel } from './models/order.model';

const MAX_INT = 2147483647;
const DELIVERY_FEE = 80;

const ORDER_SELECT = `
  SELECT o.id, o.delivery, o.status,
         COALESCE(
           json_agg(
             json_build_object(
               'dishId', i.dish_id, 'name', i.name,
               'price', i.price, 'quantity', i.quantity
             ) ORDER BY i.id
           ) FILTER (WHERE i.id IS NOT NULL),
           '[]'::json
         ) AS items
  FROM orders o
  LEFT JOIN order_items i ON i.order_id = o.id
`;

@Injectable()
export class OrderService {
  constructor(private readonly db: DatabaseService) {}

  async create(dto: CreateOrderDto) {
    if (!dto.items?.length) {
      throw new BadRequestException('Order must contain at least one item.');
    }

    const dishIds = [...new Set(dto.items.map((item) => item.dishId))];
    if (dishIds.some((id) => id > MAX_INT)) {
      throw new BadRequestException('Invalid dish id.');
    }

    const orderId = await this.db.transaction(async (client) => {
      const dishResult = await client.query<{ id: number; name: string; price: number }>(
        'SELECT id, name, price FROM dishes WHERE id = ANY($1::int[])',
        [dishIds],
      );
      const dishMap = new Map(dishResult.rows.map((d) => [d.id, d]));

      for (const item of dto.items) {
        if (!dishMap.has(item.dishId)) {
          throw new BadRequestException(`Dish ${item.dishId} not found.`);
        }
      }

      const orderResult = await client.query<{ id: number }>(
        `INSERT INTO orders (delivery, status) VALUES ($1, 'pending') RETURNING id`,
        [DELIVERY_FEE],
      );
      const id = orderResult.rows[0].id;

      for (const item of dto.items) {
        const dish = dishMap.get(item.dishId)!;
        await client.query(
          `INSERT INTO order_items (order_id, dish_id, name, price, quantity)
           VALUES ($1, $2, $3, $4, $5)`,
          [id, dish.id, dish.name, dish.price, item.quantity],
        );
      }

      return id;
    });

    return this.findOne(orderId);
  }

  async findAll() {
    const { rows } = await this.db.query(`${ORDER_SELECT} GROUP BY o.id ORDER BY o.id`);
    return rows.map((row) => new OrderModel(row).toJSON());
  }

  async findOne(id: number) {
    if (id < 1 || id > MAX_INT) throw new NotFoundException('Order not found.');

    const { rows } = await this.db.query(`${ORDER_SELECT} WHERE o.id = $1 GROUP BY o.id`, [id]);
    if (!rows.length) throw new NotFoundException('Order not found.');
    return new OrderModel(rows[0]).toJSON();
  }
}
