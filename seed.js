import pkg from "pg";
const { Pool } = pkg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

async function seed() {
  try {
    console.log("Seeding data...");

    await pool.query(`
      INSERT INTO members (name, email, parent_id)
      VALUES 
      ('John Doe', 'john@example.com', NULL),
      ('Jane Doe', 'jane@example.com', 1);
    `);

    console.log("Data inserted successfully ✅");
  } catch (err) {
    console.error("Seed error:", err);
  } finally {
    await pool.end();
  }
}

seed();
