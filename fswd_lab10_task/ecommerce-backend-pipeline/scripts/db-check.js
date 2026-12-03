const { connect, ensureEnvFile, explainConnectionError, buildConfig } = require('./lib/db');

(async () => {
  ensureEnvFile();
  const cfg = buildConfig();
  console.log(`Checking PostgreSQL at ${cfg.host}:${cfg.port} (database: ${cfg.database}) ...`);

  let client;
  try {
    client = await connect();
  } catch (err) {
    // Database missing but server reachable? Say so clearly.
    if (err.code === '3D000') {
      try {
        const admin = await connect('postgres');
        await admin.end();
        console.log('✔ PostgreSQL server is reachable and credentials are valid.');
        console.log(`! Database "${cfg.database}" does not exist yet.`);
        console.log('  → Run:  npm run db:migrate  (creates the database and tables)');
        process.exit(0);
      } catch (inner) {
        explainConnectionError(inner);
        process.exit(1);
      }
    }
    explainConnectionError(err);
    process.exit(1);
  }

  try {
    const version = await client.query('SELECT version() AS v');
    console.log(`✔ Connected: ${version.rows[0].v.split(',')[0]}`);

    const tables = await client.query(
      `SELECT table_name FROM information_schema.tables
       WHERE table_schema = 'public' ORDER BY table_name`,
    );
    const names = tables.rows.map((r) => r.table_name);

    if (!names.includes('dishes')) {
      console.log('! Tables not created yet.  → Run:  npm run db:migrate');
    } else {
      const dishes = await client.query('SELECT COUNT(*)::int AS n FROM dishes');
      const orders = await client.query('SELECT COUNT(*)::int AS n FROM orders');
      console.log(`✔ Tables found: ${names.join(', ')}`);
      console.log(`  dishes: ${dishes.rows[0].n}   orders: ${orders.rows[0].n}`);
      if (dishes.rows[0].n === 0) console.log('! No dishes yet.  → Run:  npm run db:seed');
    }
    console.log('\n✔ Database check passed.');
  } catch (err) {
    console.error('✖ Check failed:', err.message);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
})();
