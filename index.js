require("dotenv").config();
// server/index.js
const express = require("express");
const mysql = require("mysql2/promise");
const cors = require("cors");
const { Pool } = require("pg");

const app = express();
app.use(cors());
app.use(express.json());

// ─── DB Connection ───────────────────────────────────────────────────────────
// const pool = mysql.createPool({
//   host: process.env.DB_HOST || "localhost",
//   user: process.env.DB_USER || "root",
//   password: process.env.DB_PASSWORD || "",
//   database: process.env.DB_NAME || "family_tree_db",
//   waitForConnections: true,
//   connectionLimit: 10,
// });
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false,
  },
});

pool
  .connect()
  .then(() => console.log("PostgreSQL Connected ✅"))
  .catch((err) => console.error("DB Error:", err));
// ─── GET all members ─────────────────────────────────────────────────────────
app.get("/api/members", async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        m.*,
        CONCAT(f.first_name, ' ', f.last_name) AS father_name,
        CONCAT(mo.first_name, ' ', mo.last_name) AS mother_name,
        CONCAT(s.first_name, ' ', s.last_name) AS spouse_name
      FROM members m
      LEFT JOIN members f  ON m.father_id  = f.id
      LEFT JOIN members mo ON m.mother_id  = mo.id
      LEFT JOIN members s  ON m.spouse_id  = s.id
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET single member ───────────────────────────────────────────────────────
app.get("/api/members/:id", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `
      SELECT
        m.*,
        CONCAT(f.first_name, ' ', f.last_name) AS father_name,
        CONCAT(mo.first_name, ' ', mo.last_name) AS mother_name,
        CONCAT(s.first_name, ' ', s.last_name) AS spouse_name
      FROM members m
      LEFT JOIN members f  ON m.father_id  = f.id
      LEFT JOIN members mo ON m.mother_id  = mo.id
      LEFT JOIN members s  ON m.spouse_id  = s.id
      WHERE m.id = ?
    `,
      [req.params.id],
    );

    if (!rows.length)
      return res.status(404).json({ error: "Member not found" });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET children of a member ─────────────────────────────────────────────
app.get("/api/members/:id/children", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT * FROM members WHERE father_id = ? OR mother_id = ?`,
      [req.params.id, req.params.id],
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── POST create member ───────────────────────────────────────────────────────
app.post("/api/members", async (req, res) => {
  const {
    first_name,
    last_name,
    gender,
    birth_date,
    death_date,
    bio,
    photo_url,
    parent_id,
    mother_id,
    spouse_id,
  } = req.body;
  try {
    const [result] = await pool.query(
      `INSERT INTO members (first_name, last_name, gender, birth_date, death_date, bio, photo_url, father_id, mother_id, spouse_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        first_name,
        last_name,
        gender,
        birth_date || null,
        death_date || null,
        bio || null,
        photo_url || null,
        father_id || null,
        mother_id || null,
        spouse_id || null,
      ],
    );

    // If spouse set, update the other side too
    if (spouse_id) {
      await pool.query(`UPDATE members SET spouse_id = ? WHERE id = ?`, [
        result.insertId,
        spouse_id,
      ]);
    }

    res.status(201).json({ id: result.insertId, message: "Member created" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── PUT update member ────────────────────────────────────────────────────────
app.put("/api/members/:id", async (req, res) => {
  const {
    first_name,
    last_name,
    gender,
    birth_date,
    death_date,
    bio,
    photo_url,
    father_id,
    mother_id,
    spouse_id,
  } = req.body;
  try {
    // Clear old spouse link
    const [old] = await pool.query(
      `SELECT spouse_id FROM members WHERE id = ?`,
      [req.params.id],
    );
    if (old[0]?.spouse_id && old[0].spouse_id !== spouse_id) {
      await pool.query(`UPDATE members SET spouse_id = NULL WHERE id = ?`, [
        old[0].spouse_id,
      ]);
    }

    await pool.query(
      `UPDATE members SET first_name=?, last_name=?, gender=?, birth_date=?, death_date=?, bio=?, photo_url=?, father_id=?, mother_id=?, spouse_id=?
       WHERE id = ?`,
      [
        first_name,
        last_name,
        gender,
        birth_date || null,
        death_date || null,
        bio || null,
        photo_url || null,
        father_id || null,
        mother_id || null,
        spouse_id || null,
        req.params.id,
      ],
    );

    if (spouse_id) {
      await pool.query(`UPDATE members SET spouse_id = ? WHERE id = ?`, [
        req.params.id,
        spouse_id,
      ]);
    }

    res.json({ message: "Member updated" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── DELETE member ────────────────────────────────────────────────────────────
app.delete("/api/members/:id", async (req, res) => {
  try {
    // Clear spouse link
    await pool.query(
      `UPDATE members SET spouse_id = NULL WHERE spouse_id = ?`,
      [req.params.id],
    );
    await pool.query(`DELETE FROM members WHERE id = ?`, [req.params.id]);
    res.json({ message: "Member deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET tree data (for visualization) ───────────────────────────────────────
app.get("/api/tree", async (req, res) => {
  try {
    const [members] = await pool.query(`SELECT * FROM members`);
    res.json(members);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () =>
  console.log(`🌳 Family Tree API running on port ${PORT}`),
);
