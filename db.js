const { Pool } = require('pg');
require('dotenv').config();

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL nao foi definida no arquivo .env');
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 1 });

module.exports = pool;
