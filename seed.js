import pkg from "pg";
const { Pool } = pkg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

async function seed() {
  try {
    console.log("Seeding family tree data...");

    await pool.query(`
      INSERT INTO members (
        first_name,
        last_name,
        gender,
        father_id,
        mother_id,
        spouse_id
      )
      VALUES
      ('Rajesh', 'Shah', 'male', NULL, NULL, 2),
      ('Sunita', 'Shah', 'female', NULL, NULL, 1),
      ('Amit', 'Shah', 'male', 1, 2, NULL);
    `);

    console.log("Family tree data inserted successfully ✅");
  } catch (err) {
    console.error("Seed error:", err);
  } finally {
    await pool.end();
  }
}

seed();
