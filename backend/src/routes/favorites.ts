import { Router } from 'express';
import type { RowDataPacket } from 'mysql2';
import pool from '../config/db.js';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT f.favorite_id, f.place_id, f.created_at,
              p.place_name, p.address, p.phone_number, p.opening_hours,
              ST_Latitude(p.location) AS latitude,
              ST_Longitude(p.location) AS longitude,
              COALESCE(ROUND(AVG(r.rating), 1), 0) AS avg_rating,
              COUNT(DISTINCT r.review_id) AS review_count
       FROM favorites f
       JOIN seblak_places p ON p.place_id = f.place_id
       LEFT JOIN place_reviews r ON r.place_id = p.place_id
       WHERE f.user_id = ?
       GROUP BY f.favorite_id, p.place_id
       ORDER BY f.created_at DESC`,
      [req.user!.user_id]
    );
    res.json({ favorites: rows });
  } catch (err) {
    console.error('Get favorites error:', err);
    res.status(500).json({ message: 'Gagal memuat daftar favorit.' });
  }
});

router.post('/:placeId', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const placeId = Number(req.params.placeId);
    if (!Number.isInteger(placeId) || placeId <= 0) {
      res.status(400).json({ message: 'ID tempat tidak valid.' });
      return;
    }

    await pool.query(
      'INSERT IGNORE INTO favorites (user_id, place_id) VALUES (?, ?)',
      [req.user!.user_id, placeId]
    );
    res.status(201).json({ message: 'Ditambahkan ke favorit.', place_id: placeId, is_favorite: true });
  } catch (err) {
    console.error('Add favorite error:', err);
    res.status(500).json({ message: 'Gagal menambahkan favorit.' });
  }
});

router.delete('/:placeId', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const placeId = Number(req.params.placeId);
    if (!Number.isInteger(placeId) || placeId <= 0) {
      res.status(400).json({ message: 'ID tempat tidak valid.' });
      return;
    }

    await pool.query(
      'DELETE FROM favorites WHERE user_id = ? AND place_id = ?',
      [req.user!.user_id, placeId]
    );
    res.json({ message: 'Dihapus dari favorit.', place_id: placeId, is_favorite: false });
  } catch (err) {
    console.error('Delete favorite error:', err);
    res.status(500).json({ message: 'Gagal menghapus favorit.' });
  }
});

export default router;
