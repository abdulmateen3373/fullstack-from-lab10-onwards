const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const example = path.join(root, '.env.example');
const target = path.join(root, '.env');
const force = process.argv.includes('--force');

if (!fs.existsSync(example)) {
  console.error('✖ .env.example not found.');
  process.exit(1);
}

if (fs.existsSync(target) && !force) {
  console.log('✔ .env already exists — leaving it unchanged.');
  console.log('  (use "npm run setup:env -- --force" to overwrite it with defaults)');
  process.exit(0);
}

fs.copyFileSync(example, target);
console.log('✔ Created .env from .env.example');
console.log('  Open .env and set DB_PASSWORD (and other values) to match your PostgreSQL.');
