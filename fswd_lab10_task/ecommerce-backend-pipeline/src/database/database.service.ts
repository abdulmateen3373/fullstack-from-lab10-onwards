import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Pool, PoolClient, PoolConfig, QueryResult, QueryResultRow } from 'pg';

function buildPoolConfig(): PoolConfig {
  const ssl =
    String(process.env.DB_SSL || 'false').toLowerCase() === 'true'
      ? { rejectUnauthorized: false }
      : false;

  if (process.env.DATABASE_URL) {
    return { connectionString: process.env.DATABASE_URL, ssl };
  }

  return {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 5432),
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'food_delivery',
    ssl,
  };
}

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger('Database');
  private readonly pool = new Pool(buildPoolConfig());

  async onModuleInit() {
    try {
      await this.pool.query('SELECT 1');
    } catch (err) {
      this.logger.error(`Cannot connect to PostgreSQL: ${(err as Error).message}`);
      this.logger.error('Run "npm run db:check" to diagnose, and make sure .env is configured.');
      throw err;
    }

    const { rows } = await this.pool.query(`SELECT to_regclass('public.dishes') AS t`);
    if (!rows[0].t) {
      this.logger.warn('Tables not found. Run "npm run db:migrate" and "npm run db:seed".');
    } else {
      this.logger.log('Connected to PostgreSQL');
    }
  }

  async onModuleDestroy() {
    await this.pool.end();
  }

  query<T extends QueryResultRow = any>(text: string, params?: unknown[]): Promise<QueryResult<T>> {
    return this.pool.query<T>(text, params);
  }

  /** Runs the callback inside a transaction; rolls back automatically on error. */
  async transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await work(client);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
}
