const { Pool } = require("pg");
require("dotenv").config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

async function createTables() {
  try {
    console.log("Creating tables...");

    await pool.query(`
      CREATE TABLE IF NOT EXISTS members (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT,
        parent_id INT,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    console.log("Tables created successfully ✅");
  } catch (err) {
    console.error(err);
  } finally {
    await pool.end();
  }
}

createTables();
