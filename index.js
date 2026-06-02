import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import pg from "pg";

const { Pool } = pg;

const app = express();
app.use(cors());
app.use(express.json());

// ─── DB Connection ────────────────────────────────────────────────────────────
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

// ─── GET all members ──────────────────────────────────────────────────────────
app.get("/api/members", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        m.*,
        CONCAT(f.first_name,  ' ', f.last_name)  AS father_name,
        CONCAT(mo.first_name, ' ', mo.last_name) AS mother_name,
        CONCAT(s.first_name,  ' ', s.last_name)  AS spouse_name
      FROM members m
      LEFT JOIN members f  ON m.father_id = f.id
      LEFT JOIN members mo ON m.mother_id = mo.id
      LEFT JOIN members s  ON m.spouse_id = s.id
    `);
    return res.status(200).json(result.rows);
  } catch (err) {
    console.error("GET /api/members error:", err);
    return res
      .status(500)
      .json({ error: "Internal Server Error", message: err.message });
  }
});

// ─── GET single member ────────────────────────────────────────────────────────
app.get("/api/members/:id", async (req, res) => {
  try {
    const result = await pool.query(
      `
      SELECT
        m.*,
        CONCAT(f.first_name,  ' ', f.last_name)  AS father_name,
        CONCAT(mo.first_name, ' ', mo.last_name) AS mother_name,
        CONCAT(s.first_name,  ' ', s.last_name)  AS spouse_name
      FROM members m
      LEFT JOIN members f  ON m.father_id = f.id
      LEFT JOIN members mo ON m.mother_id = mo.id
      LEFT JOIN members s  ON m.spouse_id = s.id
      WHERE m.id = $1
      `,
      [req.params.id],
    );
    if (!result.rows.length)
      return res.status(404).json({ error: "Member not found" });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET children of a member ─────────────────────────────────────────────────
app.get("/api/members/:id/children", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM members WHERE father_id = $1 OR mother_id = $1`,
      [req.params.id],
    );
    res.json(result.rows);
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
    father_id,
    mother_id,
    spouse_id,
  } = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO members
         (first_name, last_name, gender, birth_date, death_date, bio, photo_url, father_id, mother_id, spouse_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING id`,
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

    const newId = result.rows[0].id;

    // Keep spouse link bidirectional
    if (spouse_id) {
      await pool.query(`UPDATE members SET spouse_id = $1 WHERE id = $2`, [
        newId,
        spouse_id,
      ]);
    }

    res.status(201).json({ id: newId, message: "Member created" });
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
    // Clear old spouse link if it changed
    const old = await pool.query(
      `SELECT spouse_id FROM members WHERE id = $1`,
      [req.params.id],
    );
    const oldSpouseId = old.rows[0]?.spouse_id;
    if (oldSpouseId && oldSpouseId !== spouse_id) {
      await pool.query(`UPDATE members SET spouse_id = NULL WHERE id = $1`, [
        oldSpouseId,
      ]);
    }

    await pool.query(
      `UPDATE members
       SET first_name=$1, last_name=$2, gender=$3, birth_date=$4, death_date=$5,
           bio=$6, photo_url=$7, father_id=$8, mother_id=$9, spouse_id=$10
       WHERE id = $11`,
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
      await pool.query(`UPDATE members SET spouse_id = $1 WHERE id = $2`, [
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
    await pool.query(
      `UPDATE members SET spouse_id = NULL WHERE spouse_id = $1`,
      [req.params.id],
    );
    await pool.query(`DELETE FROM members WHERE id = $1`, [req.params.id]);
    res.json({ message: "Member deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET tree data (for visualization) ───────────────────────────────────────
app.get("/api/tree", async (req, res) => {
  try {
    const result = await pool.query(`SELECT * FROM members`);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () =>
  console.log(`🌳 Family Tree API running on port ${PORT}`),
);
