const { Client } = require("pg");
require("dotenv").config();

const client = new Client({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

async function run() {
  try {
    console.log("Connecting...");
    await client.connect();
    console.log("Connected successfully ✅");
  } catch (err) {
    console.error(err);
  } finally {
    await client.end();
  }
}

run();
