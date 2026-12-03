-- Initial schema for the food delivery store

CREATE TABLE IF NOT EXISTS dishes (
  id         SERIAL PRIMARY KEY,
  name       VARCHAR(150) NOT NULL UNIQUE,
  price      INTEGER      NOT NULL CHECK (price >= 0),
  category   VARCHAR(80)  NOT NULL,
  created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_dishes_category_lower ON dishes (LOWER(category));

-- Order ids start at 148 to match the original in-memory behaviour
CREATE SEQUENCE IF NOT EXISTS orders_id_seq START WITH 148;

CREATE TABLE IF NOT EXISTS orders (
  id         INTEGER PRIMARY KEY DEFAULT nextval('orders_id_seq'),
  delivery   INTEGER     NOT NULL DEFAULT 80 CHECK (delivery >= 0),
  status     VARCHAR(30) NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER SEQUENCE orders_id_seq OWNED BY orders.id;

CREATE TABLE IF NOT EXISTS order_items (
  id        SERIAL PRIMARY KEY,
  order_id  INTEGER      NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  dish_id   INTEGER      NOT NULL REFERENCES dishes (id),
  name      VARCHAR(150) NOT NULL,  -- snapshot of dish name at order time
  price     INTEGER      NOT NULL CHECK (price >= 0), -- snapshot of price at order time
  quantity  INTEGER      NOT NULL CHECK (quantity >= 1)
);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items (order_id);
