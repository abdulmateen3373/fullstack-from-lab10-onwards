export class OrderModel {
  id: number;
  items: Array<{ dishId: number; name: string; price: number; quantity: number }>;
  delivery: number;
  status: string;

  constructor(data: OrderModel) {
    this.id = data.id;
    this.items = data.items;
    this.delivery = data.delivery;
    this.status = data.status;
  }

  getSubtotal(): number {
    return this.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }

  getTotal(): number {
    return this.getSubtotal() + this.delivery;
  }

  toJSON() {
    return {
      id: this.id,
      items: this.items,
      delivery: this.delivery,
      subtotal: this.getSubtotal(),
      total: this.getTotal(),
      status: this.status,
    };
  }
}
