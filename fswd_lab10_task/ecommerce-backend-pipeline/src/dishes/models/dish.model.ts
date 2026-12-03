export interface DishRecord {
  id: number;
  name: string;
  price: number;
  category: string;
}

export class DishModel {
  id: number;
  name: string;
  price: number;
  category: string;

  constructor(data: DishRecord) {
    this.id = data.id;
    this.name = data.name;
    this.price = data.price;
    this.category = data.category;
  }
}
