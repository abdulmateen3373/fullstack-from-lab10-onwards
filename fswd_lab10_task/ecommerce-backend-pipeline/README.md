# Food Delivery E-Commerce Store — NestJS Request Pipeline + PostgreSQL

NestJS backend with the complete request pipeline, now backed by a real **PostgreSQL** database
(dishes, orders and order items are stored permanently — data survives restarts).

## Request pipeline

1. Middleware — `src/common/request-logger.middleware.ts`
2. Guard — `src/common/request.guard.ts`
3. Interceptor — `src/common/response.interceptor.ts`
4. Pipe — global `ValidationPipe` in `src/main.ts`
5. Controller — `src/dishes/dish.controller.ts`, `src/orders/order.controller.ts`
6. Service — `src/dishes/dish.service.ts`, `src/orders/order.service.ts` (talk to PostgreSQL)
7. Model — `src/dishes/models/dish.model.ts`, `src/orders/models/order.model.ts`
8. Exception Filter — `src/common/http-exception.filter.ts`

## Requirements

- Node.js 18+
- PostgreSQL 13+ running locally (or use the included `docker-compose.yml`)

No PostgreSQL installed? Start one with Docker:

```bash
docker compose up -d
```

## Quick start

```bash
npm install
npm run setup:env      # creates .env from .env.example
# open .env and set DB_PASSWORD to your PostgreSQL password
npm run db:check       # verifies the connection
npm run db:migrate     # creates the database (if missing) + tables
npm run db:seed        # inserts the sample dishes
npm run start:dev      # http://localhost:3000
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run setup:env` | Creates `.env` from `.env.example` (`-- --force` to overwrite) |
| `npm run db:check` | Tests the connection, shows tables and row counts, explains any problem |
| `npm run db:migrate` | Creates the database if needed and applies new SQL files in `database/migrations/` |
| `npm run db:seed` | Inserts/updates the sample dishes (safe to run repeatedly) |
| `npm run db:reset -- --yes` | Drops all tables (dev only) — then migrate + seed again |
| `npm run start:dev` | Starts the API in watch mode |
| `npm run build` / `npm run start:prod` | Production build / run |

## Configuration (`.env`)

```env
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=food_delivery
DB_SSL=false
# or a single URL:  DATABASE_URL=postgresql://user:pass@host:5432/dbname
```

For hosted databases (Neon, Supabase, Render, Railway) set `DATABASE_URL` and `DB_SSL=true`.

## Database schema

- `dishes` — id, name, price, category
- `orders` — id (starts at 148), delivery, status, created_at
- `order_items` — order_id → orders, dish_id → dishes, plus a snapshot of the dish name and price at order time
- `schema_migrations` — tracks which migration files have been applied

To change the schema later, add a new file such as `database/migrations/002_something.sql` and run `npm run db:migrate`.
Orders are created inside a transaction, so a failed order never leaves partial data.

## API

- GET `/api/dishes`
- GET `/api/dishes/1`
- GET `/api/dishes?category=Karahi`
- POST `/api/orders`
- GET `/api/orders`
- GET `/api/orders/148`

Example order:

```json
{
  "items": [
    { "dishId": 1, "quantity": 1 },
    { "dishId": 3, "quantity": 2 }
  ]
}
```

## Troubleshooting

Run `npm run db:check` — it tells you exactly what is wrong:

- **Connection refused** → PostgreSQL isn't running (start it, or `docker compose up -d`)
- **Wrong username or password** → fix `DB_USER` / `DB_PASSWORD` in `.env`
- **Database does not exist** → run `npm run db:migrate`
- **Tables not found** → run `npm run db:migrate`, then `npm run db:seed`
