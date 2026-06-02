import dotenv from "dotenv";
dotenv.config();

import pkg from "pg";
const { Pool } = pkg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

async function updateSchema() {
  try {
    console.log("Updating members table...");

    await pool.query(`
      ALTER TABLE members
      ADD COLUMN IF NOT EXISTS father_id INTEGER,
      ADD COLUMN IF NOT EXISTS mother_id INTEGER,
      ADD COLUMN IF NOT EXISTS spouse_id INTEGER,
      ADD COLUMN IF NOT EXISTS first_name VARCHAR(100),
      ADD COLUMN IF NOT EXISTS last_name VARCHAR(100),
      ADD COLUMN IF NOT EXISTS gender VARCHAR(20);
    `);

    console.log("Schema updated successfully ✅");
  } catch (err) {
    console.error(err);
  } finally {
    await pool.end();
  }
}

updateSchema();
