// Development helper: drops all app tables so you can migrate + seed from scratch.
//   npm run db:reset -- --yes
const { connect, ensureEnvFile, explainConnectionError } = require('./lib/db');

if (!process.argv.includes('--yes')) {
  console.log('This will DELETE all dishes and orders.');
  console.log('Run again with:  npm run db:reset -- --yes');
  process.exit(0);
}

(async () => {
  ensureEnvFile();
  let client;
  try {
    client = await connect();
  } catch (err) {
    explainConnectionError(err);
    process.exit(1);
  }
  try {
    await client.query(`
      DROP TABLE IF EXISTS order_items, orders, dishes, schema_migrations CASCADE;
      DROP SEQUENCE IF EXISTS orders_id_seq CASCADE;
    `);
    console.log('✔ All tables dropped. Now run: npm run db:migrate && npm run db:seed');
  } catch (err) {
    console.error('✖ Reset failed:', err.message);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
})();
