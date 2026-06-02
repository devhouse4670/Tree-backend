import dotenv from "dotenv";
dotenv.config();
import pkg from "pg";
const { Pool } = pkg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

console.log(process.env.DATABASE_URL);
async function createTable() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS members (
        id SERIAL PRIMARY KEY,
        first_name VARCHAR(100),
        last_name VARCHAR(100),
        gender VARCHAR(20),
        father_id INTEGER,
        mother_id INTEGER,
        spouse_id INTEGER
      );
    `);
    console.log(process.env.DATABASE_URL);
    console.log("Table created successfully ✅");
  } catch (err) {
    console.error(err);
  } finally {
    await pool.end();
  }
}

createTable();
