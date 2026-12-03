import { Router } from 'express';
import type { RowDataPacket } from 'mysql2';
import pool from '../config/db.js';

const router = Router();

router.get('/', async (_req, res) => {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT c.category_id, c.category_name, COUNT(pc.place_id) AS place_count
       FROM seblak_categories c
       LEFT JOIN place_categories pc ON pc.category_id = c.category_id
       GROUP BY c.category_id
       ORDER BY c.category_id ASC`
    );
    res.json({ categories: rows });
  } catch (err) {
    console.error('Get categories error:', err);
    res.status(500).json({ message: 'Gagal memuat kategori seblak.' });
  }
});

export default router;
