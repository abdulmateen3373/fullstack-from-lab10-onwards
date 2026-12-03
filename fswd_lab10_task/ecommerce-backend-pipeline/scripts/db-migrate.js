const fs = require('fs');
const path = require('path');
const {
  connect,
  ensureEnvFile,
  ensureDatabaseExists,
  explainConnectionError,
  targetDatabaseName,
} = require('./lib/db');

const migrationsDir = path.join(__dirname, '..', 'database', 'migrations');

(async () => {
  ensureEnvFile();

  try {
    const created = await ensureDatabaseExists();
    if (created) console.log(`✔ Created database "${targetDatabaseName()}"`);
  } catch (err) {
    explainConnectionError(err);
    process.exit(1);
  }

  const client = await connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name       VARCHAR(255) PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    const applied = new Set(
      (await client.query('SELECT name FROM schema_migrations')).rows.map((r) => r.name),
    );

    const files = fs
      .readdirSync(migrationsDir)
      .filter((f) => f.endsWith('.sql'))
      .sort();

    let count = 0;
    for (const file of files) {
      if (applied.has(file)) {
        console.log(`- skip   ${file} (already applied)`);
        continue;
      }
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
      try {
        await client.query('BEGIN');
        await client.query(sql);
        await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [file]);
        await client.query('COMMIT');
        console.log(`✔ applied ${file}`);
        count++;
      } catch (err) {
        await client.query('ROLLBACK');
        console.error(`✖ Migration ${file} failed: ${err.message}`);
        process.exit(1);
      }
    }

    console.log(count ? `\n✔ ${count} migration(s) applied.` : '\n✔ Database already up to date.');
  } finally {
    await client.end();
  }
})();
