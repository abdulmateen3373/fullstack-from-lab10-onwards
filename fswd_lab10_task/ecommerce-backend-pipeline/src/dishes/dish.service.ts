import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { DishModel, DishRecord } from './models/dish.model';

const MAX_INT = 2147483647;

@Injectable()
export class DishService {
  constructor(private readonly db: DatabaseService) {}

  async findAll(category?: string): Promise<DishModel[]> {
    const { rows } = category
      ? await this.db.query<DishRecord>(
          `SELECT id, name, price, category FROM dishes
           WHERE LOWER(category) = LOWER($1) ORDER BY id`,
          [category],
        )
      : await this.db.query<DishRecord>(
          'SELECT id, name, price, category FROM dishes ORDER BY id',
        );

    return rows.map((row) => new DishModel(row));
  }

  async findOne(id: number): Promise<DishModel> {
    if (id < 1 || id > MAX_INT) throw new NotFoundException('Dish not found.');

    const { rows } = await this.db.query<DishRecord>(
      'SELECT id, name, price, category FROM dishes WHERE id = $1',
      [id],
    );
    if (!rows.length) throw new NotFoundException('Dish not found.');
    return new DishModel(rows[0]);
  }
}
