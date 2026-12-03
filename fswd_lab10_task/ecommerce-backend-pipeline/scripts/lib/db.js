const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });
const { Client } = require('pg');

function buildConfig(overrideDatabase) {
  const ssl =
    String(process.env.DB_SSL || 'false').toLowerCase() === 'true'
      ? { rejectUnauthorized: false }
      : false;

  if (process.env.DATABASE_URL) {
    const url = new URL(process.env.DATABASE_URL);
    return {
      host: url.hostname,
      port: Number(url.port || 5432),
      user: decodeURIComponent(url.username),
      password: decodeURIComponent(url.password),
      database: overrideDatabase || url.pathname.replace(/^\//, ''),
      ssl,
    };
  }

  return {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 5432),
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
    database: overrideDatabase || process.env.DB_NAME || 'food_delivery',
    ssl,
  };
}

function targetDatabaseName() {
  return buildConfig().database;
}

function ensureEnvFile() {
  const envPath = path.join(__dirname, '..', '..', '.env');
  if (!fs.existsSync(envPath) && !process.env.DATABASE_URL && !process.env.DB_HOST) {
    console.warn('! No .env file found. Run "npm run setup:env" first (using defaults for now).\n');
  }
}

async function connect(overrideDatabase) {
  const client = new Client(buildConfig(overrideDatabase));
  await client.connect();
  return client;
}

/** Creates the target database if it does not exist yet. Returns true if it was created. */
async function ensureDatabaseExists() {
  const name = targetDatabaseName();
  if (!/^[A-Za-z0-9_]+$/.test(name)) {
    throw new Error(`Invalid database name "${name}". Use only letters, numbers and underscores.`);
  }

  try {
    const client = await connect();
    await client.end();
    return false;
  } catch (err) {
    if (err.code !== '3D000') throw err; // 3D000 = database does not exist
  }

  const admin = await connect('postgres');
  try {
    await admin.query(`CREATE DATABASE "${name}"`);
    return true;
  } finally {
    await admin.end();
  }
}

function explainConnectionError(err) {
  const cfg = buildConfig();
  const where = `${cfg.user}@${cfg.host}:${cfg.port}/${cfg.database}`;
  console.error(`\n✖ Could not connect to PostgreSQL (${where})`);
  if (err.code === 'ECONNREFUSED') {
    console.error('  PostgreSQL is not running or the host/port is wrong.');
    console.error('  → Start PostgreSQL, or run:  docker compose up -d');
  } else if (err.code === '28P01') {
    console.error('  Wrong username or password.');
    console.error('  → Fix DB_USER / DB_PASSWORD in your .env file.');
  } else if (err.code === '3D000') {
    console.error(`  Database "${cfg.database}" does not exist.`);
    console.error('  → Run:  npm run db:migrate  (it creates the database automatically)');
  } else if (err.code === 'ENOTFOUND') {
    console.error('  Host not found. Check DB_HOST / DATABASE_URL in your .env file.');
  } else {
    console.error(`  ${err.message}`);
  }
  console.error('');
}

module.exports = {
  buildConfig,
  connect,
  ensureEnvFile,
  ensureDatabaseExists,
  explainConnectionError,
  targetDatabaseName,
};
