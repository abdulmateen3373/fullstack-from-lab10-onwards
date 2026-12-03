const { connect, ensureEnvFile, explainConnectionError } = require('./lib/db');

const dishes = [
  { id: 1, name: 'Chicken Karahi (Half)', price: 950, category: 'Karahi' },
  { id: 2, name: 'Seekh Kebab Platter', price: 680, category: 'BBQ' },
  { id: 3, name: 'Garlic Naan', price: 90, category: 'Pakistani' },
  { id: 4, name: 'Kheer', price: 220, category: 'Desserts' },
];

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
    const exists = await client.query(`SELECT to_regclass('public.dishes') AS t`);
    if (!exists.rows[0].t) {
      console.error('✖ Table "dishes" does not exist. Run "npm run db:migrate" first.');
      process.exit(1);
    }

    await client.query('BEGIN');
    for (const d of dishes) {
      await client.query(
        `INSERT INTO dishes (id, name, price, category)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (id) DO UPDATE
           SET name = EXCLUDED.name, price = EXCLUDED.price, category = EXCLUDED.category`,
        [d.id, d.name, d.price, d.category],
      );
    }
    // Keep the SERIAL sequence ahead of the explicit ids we just inserted
    await client.query(
      `SELECT setval(pg_get_serial_sequence('dishes', 'id'), (SELECT MAX(id) FROM dishes))`,
    );
    await client.query('COMMIT');

    console.log(`✔ Seeded ${dishes.length} dishes (safe to run again — no duplicates).`);
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('✖ Seeding failed:', err.message);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
})();
