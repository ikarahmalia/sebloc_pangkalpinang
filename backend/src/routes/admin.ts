import { Router } from 'express';
import bcrypt from 'bcryptjs';
import type { RowDataPacket, ResultSetHeader } from 'mysql2';
import pool from '../config/db.js';
import { requireAdmin, requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import {
  isValidOptionalEmail,
  isValidPhoneNumber,
  normalizePhoneNumber,
  parseCoordinates,
} from '../utils/validation.js';

const router = Router();
router.use(requireAuth, requireAdmin);

// Dashboard stats
router.get('/stats', async (_req, res) => {
  try {
    const [[places]] = await pool.query<RowDataPacket[]>('SELECT COUNT(*) AS count FROM seblak_places');
    const [[menus]] = await pool.query<RowDataPacket[]>('SELECT COUNT(*) AS count FROM seblak_menus');
    const [[categories]] = await pool.query<RowDataPacket[]>('SELECT COUNT(*) AS count FROM seblak_categories');
    const [[reviews]] = await pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) AS count, COALESCE(ROUND(AVG(rating), 1), 0) AS avg_rating FROM place_reviews'
    );
    const [[users]] = await pool.query<RowDataPacket[]>('SELECT COUNT(*) AS count FROM users');

    res.json({
      stats: {
        places: Number(places.count),
        menus: Number(menus.count),
        categories: Number(categories.count),
        reviews: Number(reviews.count),
        avg_rating: Number(reviews.avg_rating),
        users: Number(users.count),
      },
    });
  } catch (err) {
    console.error('Admin stats error:', err);
    res.status(500).json({ message: 'Gagal memuat statistik admin.' });
  }
});

// ======================== SEBLAK PLACES CRUD ========================
router.get('/places', async (_req, res) => {
  try {
    const [places] = await pool.query<RowDataPacket[]>(
      `SELECT place_id, place_name, address, phone_number, opening_hours, description,
              ST_Latitude(location) AS latitude, ST_Longitude(location) AS longitude,
              created_at, updated_at
       FROM seblak_places
       ORDER BY place_id DESC`
    );
    const [placeCats] = await pool.query<RowDataPacket[]>(
      `SELECT pc.id, pc.place_id, pc.category_id, c.category_name
       FROM place_categories pc
       JOIN seblak_categories c ON c.category_id = pc.category_id`
    );
    const catMap = new Map<number, number[]>();
    for (const row of placeCats) {
      const list = catMap.get(Number(row.place_id)) || [];
      list.push(Number(row.category_id));
      catMap.set(Number(row.place_id), list);
    }
    res.json({
      places: places.map((p) => ({
        ...p,
        category_ids: catMap.get(Number(p.place_id)) || [],
      })),
    });
  } catch (err) {
    console.error('Admin get places error:', err);
    res.status(500).json({ message: 'Gagal memuat daftar tempat.' });
  }
});

router.post('/places', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const placeName = String(req.body?.place_name || '').trim();
    const address = String(req.body?.address || '').trim();
    const phoneNumber = req.body?.phone_number ? String(req.body.phone_number).trim() : null;
    const openingHours = req.body?.opening_hours ? String(req.body.opening_hours).trim() : null;
    const description = req.body?.description ? String(req.body.description).trim() : null;
    const coords = parseCoordinates(req.body?.latitude, req.body?.longitude);
    const categoryIds: number[] = Array.isArray(req.body?.category_ids)
      ? req.body.category_ids.map(Number).filter((n: number) => Number.isInteger(n) && n > 0)
      : [];

    if (!placeName || !address || !coords) {
      res.status(400).json({ message: 'Nama usaha, alamat, latitude, dan longitude wajib diisi dengan benar.' });
      return;
    }

    await conn.beginTransaction();
    const pointWkt = `POINT(${coords.lat} ${coords.lng})`;
    const [result] = await conn.query<ResultSetHeader>(
      `INSERT INTO seblak_places (place_name, address, phone_number, opening_hours, description, location)
       VALUES (?, ?, ?, ?, ?, ST_GeomFromText(?, 4326))`,
      [placeName, address, phoneNumber, openingHours, description, pointWkt]
    );

    const placeId = result.insertId;
    for (const catId of categoryIds) {
      await conn.query('INSERT IGNORE INTO place_categories (place_id, category_id) VALUES (?, ?)', [
        placeId,
        catId,
      ]);
    }
    await conn.commit();
    res.status(201).json({ place_id: placeId, message: 'Tempat seblak berhasil ditambahkan.' });
  } catch (err) {
    await conn.rollback();
    console.error('Admin create place error:', err);
    res.status(500).json({ message: 'Gagal menambahkan tempat seblak.' });
  } finally {
    conn.release();
  }
});

router.put('/places/:id', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const placeId = Number(req.params.id);
    const placeName = String(req.body?.place_name || '').trim();
    const address = String(req.body?.address || '').trim();
    const phoneNumber = req.body?.phone_number ? String(req.body.phone_number).trim() : null;
    const openingHours = req.body?.opening_hours ? String(req.body.opening_hours).trim() : null;
    const description = req.body?.description ? String(req.body.description).trim() : null;
    const coords = parseCoordinates(req.body?.latitude, req.body?.longitude);
    const categoryIds: number[] | null = Array.isArray(req.body?.category_ids)
      ? req.body.category_ids.map(Number).filter((n: number) => Number.isInteger(n) && n > 0)
      : null;

    if (!Number.isInteger(placeId) || !placeName || !address || !coords) {
      res.status(400).json({ message: 'Data tempat seblak tidak lengkap atau koordinat tidak valid.' });
      return;
    }

    await conn.beginTransaction();
    const pointWkt = `POINT(${coords.lat} ${coords.lng})`;
    await conn.query(
      `UPDATE seblak_places
       SET place_name = ?, address = ?, phone_number = ?, opening_hours = ?, description = ?,
           location = ST_GeomFromText(?, 4326)
       WHERE place_id = ?`,
      [placeName, address, phoneNumber, openingHours, description, pointWkt, placeId]
    );

    if (categoryIds !== null) {
      await conn.query('DELETE FROM place_categories WHERE place_id = ?', [placeId]);
      for (const catId of categoryIds) {
        await conn.query('INSERT IGNORE INTO place_categories (place_id, category_id) VALUES (?, ?)', [
          placeId,
          catId,
        ]);
      }
    }

    await conn.commit();
    res.json({ message: 'Data tempat seblak berhasil diperbarui.' });
  } catch (err) {
    await conn.rollback();
    console.error('Admin update place error:', err);
    res.status(500).json({ message: 'Gagal memperbarui tempat seblak.' });
  } finally {
    conn.release();
  }
});

router.delete('/places/:id', async (req, res) => {
  try {
    const placeId = Number(req.params.id);
    await pool.query('DELETE FROM seblak_places WHERE place_id = ?', [placeId]);
    res.json({ message: 'Tempat seblak berhasil dihapus.' });
  } catch (err) {
    console.error('Admin delete place error:', err);
    res.status(500).json({ message: 'Gagal menghapus tempat seblak.' });
  }
});

// ======================== CATEGORIES CRUD ========================
router.get('/categories', async (_req, res) => {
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
    console.error('Admin get categories error:', err);
    res.status(500).json({ message: 'Gagal memuat kategori.' });
  }
});

router.post('/categories', async (req, res) => {
  try {
    const name = String(req.body?.category_name || '').trim();
    if (!name) {
      res.status(400).json({ message: 'Nama kategori wajib diisi.' });
      return;
    }
    const [result] = await pool.query<ResultSetHeader>(
      'INSERT INTO seblak_categories (category_name) VALUES (?)',
      [name]
    );
    res.status(201).json({ category_id: result.insertId, category_name: name });
  } catch (err) {
    console.error('Admin create category error:', err);
    res.status(409).json({ message: 'Kategori sudah ada atau gagal disimpan.' });
  }
});

router.put('/categories/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const name = String(req.body?.category_name || '').trim();
    if (!name) {
      res.status(400).json({ message: 'Nama kategori wajib diisi.' });
      return;
    }
    await pool.query('UPDATE seblak_categories SET category_name = ? WHERE category_id = ?', [name, id]);
    res.json({ message: 'Kategori berhasil diperbarui.' });
  } catch (err) {
    console.error('Admin update category error:', err);
    res.status(500).json({ message: 'Gagal memperbarui kategori.' });
  }
});

router.delete('/categories/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    await pool.query('DELETE FROM seblak_categories WHERE category_id = ?', [id]);
    res.json({ message: 'Kategori berhasil dihapus.' });
  } catch (err) {
    console.error('Admin delete category error:', err);
    res.status(500).json({ message: 'Gagal menghapus kategori.' });
  }
});

// ======================== PLACE CATEGORIES CRUD ========================
router.get('/place-categories', async (_req, res) => {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT pc.id, pc.place_id, p.place_name, pc.category_id, c.category_name
       FROM place_categories pc
       JOIN seblak_places p ON p.place_id = pc.place_id
       JOIN seblak_categories c ON c.category_id = pc.category_id
       ORDER BY p.place_name ASC, c.category_name ASC`
    );
    res.json({ place_categories: rows });
  } catch (err) {
    console.error('Admin get place_categories error:', err);
    res.status(500).json({ message: 'Gagal memuat relasi kategori.' });
  }
});

router.post('/place-categories', async (req, res) => {
  try {
    const placeId = Number(req.body?.place_id);
    const categoryId = Number(req.body?.category_id);
    if (!Number.isInteger(placeId) || !Number.isInteger(categoryId)) {
      res.status(400).json({ message: 'place_id dan category_id wajib valid.' });
      return;
    }
    const [result] = await pool.query<ResultSetHeader>(
      'INSERT INTO place_categories (place_id, category_id) VALUES (?, ?)',
      [placeId, categoryId]
    );
    res.status(201).json({ id: result.insertId, message: 'Relasi kategori berhasil ditambahkan.' });
  } catch (err) {
    console.error('Admin add place_category error:', err);
    res.status(409).json({ message: 'Relasi kategori sudah ada.' });
  }
});

router.delete('/place-categories/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    await pool.query('DELETE FROM place_categories WHERE id = ?', [id]);
    res.json({ message: 'Relasi kategori dihapus.' });
  } catch (err) {
    console.error('Admin delete place_category error:', err);
    res.status(500).json({ message: 'Gagal menghapus relasi kategori.' });
  }
});

// ======================== MENUS CRUD ========================
router.get('/menus', async (_req, res) => {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT m.menu_id, m.place_id, p.place_name, m.menu_name, m.price, m.spicy_level, m.description
       FROM seblak_menus m
       JOIN seblak_places p ON p.place_id = m.place_id
       ORDER BY m.menu_id DESC`
    );
    res.json({ menus: rows });
  } catch (err) {
    console.error('Admin get menus error:', err);
    res.status(500).json({ message: 'Gagal memuat daftar menu.' });
  }
});

router.post('/menus', async (req, res) => {
  try {
    const placeId = Number(req.body?.place_id);
    const menuName = String(req.body?.menu_name || '').trim();
    const price = Number(req.body?.price);
    const spicyLevel = req.body?.spicy_level ? String(req.body.spicy_level).trim() : null;
    const description = req.body?.description ? String(req.body.description).trim() : null;

    if (!Number.isInteger(placeId) || !menuName || !Number.isFinite(price) || price < 0) {
      res.status(400).json({ message: 'Tempat, nama menu, dan harga valid wajib diisi.' });
      return;
    }

    const [result] = await pool.query<ResultSetHeader>(
      'INSERT INTO seblak_menus (place_id, menu_name, price, spicy_level, description) VALUES (?, ?, ?, ?, ?)',
      [placeId, menuName, price, spicyLevel, description]
    );
    res.status(201).json({ menu_id: result.insertId, message: 'Menu berhasil ditambahkan.' });
  } catch (err) {
    console.error('Admin create menu error:', err);
    res.status(500).json({ message: 'Gagal menambahkan menu.' });
  }
});

router.put('/menus/:id', async (req, res) => {
  try {
    const menuId = Number(req.params.id);
    const placeId = Number(req.body?.place_id);
    const menuName = String(req.body?.menu_name || '').trim();
    const price = Number(req.body?.price);
    const spicyLevel = req.body?.spicy_level ? String(req.body.spicy_level).trim() : null;
    const description = req.body?.description ? String(req.body.description).trim() : null;

    if (!Number.isInteger(menuId) || !Number.isInteger(placeId) || !menuName || !Number.isFinite(price) || price < 0) {
      res.status(400).json({ message: 'Data menu tidak valid.' });
      return;
    }

    await pool.query(
      'UPDATE seblak_menus SET place_id = ?, menu_name = ?, price = ?, spicy_level = ?, description = ? WHERE menu_id = ?',
      [placeId, menuName, price, spicyLevel, description, menuId]
    );
    res.json({ message: 'Menu berhasil diperbarui.' });
  } catch (err) {
    console.error('Admin update menu error:', err);
    res.status(500).json({ message: 'Gagal memperbarui menu.' });
  }
});

router.delete('/menus/:id', async (req, res) => {
  try {
    const menuId = Number(req.params.id);
    await pool.query('DELETE FROM seblak_menus WHERE menu_id = ?', [menuId]);
    res.json({ message: 'Menu berhasil dihapus.' });
  } catch (err) {
    console.error('Admin delete menu error:', err);
    res.status(500).json({ message: 'Gagal menghapus menu.' });
  }
});

// ======================== PRASMANAN TOPPINGS CRUD ========================
router.get('/toppings', async (_req, res) => {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT t.topping_id, t.place_id, p.place_name, t.topping_name, t.price
       FROM seblak_toppings t
       JOIN seblak_places p ON p.place_id = t.place_id
       ORDER BY p.place_name ASC, t.topping_name ASC`
    );
    res.json({
      toppings: rows.map((row) => ({ ...row, price: Number(row.price) })),
    });
  } catch (err) {
    console.error('Admin get toppings error:', err);
    res.status(500).json({ message: 'Gagal memuat daftar topping.' });
  }
});

router.post('/toppings', async (req, res) => {
  try {
    const placeId = Number(req.body?.place_id);
    const toppingName = String(req.body?.topping_name || '').trim();
    const price = Number(req.body?.price);

    if (!Number.isInteger(placeId) || placeId <= 0 || !toppingName || toppingName.length > 100 ||
        !Number.isFinite(price) || price < 0) {
      res.status(400).json({ message: 'Tempat, nama topping (maksimal 100 karakter), dan harga valid wajib diisi.' });
      return;
    }

    const [places] = await pool.query<RowDataPacket[]>(
      `SELECT p.place_id
       FROM seblak_places p
       JOIN place_categories pc ON pc.place_id = p.place_id
       JOIN seblak_categories c ON c.category_id = pc.category_id
       WHERE p.place_id = ? AND c.category_name = 'Seblak Prasmanan'
       LIMIT 1`,
      [placeId]
    );
    if (places.length === 0) {
      res.status(404).json({ message: 'Tempat berkategori Seblak Prasmanan tidak ditemukan.' });
      return;
    }

    const [result] = await pool.query<ResultSetHeader>(
      'INSERT INTO seblak_toppings (place_id, topping_name, price) VALUES (?, ?, ?)',
      [placeId, toppingName, price]
    );
    res.status(201).json({ topping_id: result.insertId, message: 'Topping berhasil ditambahkan.' });
  } catch (err) {
    console.error('Admin create topping error:', err);
    const isDuplicate =
      typeof err === 'object' && err !== null && 'code' in err && err.code === 'ER_DUP_ENTRY';
    res.status(isDuplicate ? 409 : 500).json({
      message: isDuplicate ? 'Topping dengan nama tersebut sudah ada untuk tempat ini.' : 'Gagal menambahkan topping.',
    });
  }
});

router.put('/toppings/:id', async (req, res) => {
  try {
    const toppingId = Number(req.params.id);
    const placeId = Number(req.body?.place_id);
    const toppingName = String(req.body?.topping_name || '').trim();
    const price = Number(req.body?.price);

    if (!Number.isInteger(toppingId) || toppingId <= 0 || !Number.isInteger(placeId) || placeId <= 0 ||
        !toppingName || toppingName.length > 100 || !Number.isFinite(price) || price < 0) {
      res.status(400).json({ message: 'Data topping tidak valid.' });
      return;
    }

    const [places] = await pool.query<RowDataPacket[]>(
      `SELECT p.place_id
       FROM seblak_places p
       JOIN place_categories pc ON pc.place_id = p.place_id
       JOIN seblak_categories c ON c.category_id = pc.category_id
       WHERE p.place_id = ? AND c.category_name = 'Seblak Prasmanan'
       LIMIT 1`,
      [placeId]
    );
    if (places.length === 0) {
      res.status(404).json({ message: 'Tempat berkategori Seblak Prasmanan tidak ditemukan.' });
      return;
    }

    const [existingToppings] = await pool.query<RowDataPacket[]>(
      'SELECT topping_id FROM seblak_toppings WHERE topping_id = ? LIMIT 1',
      [toppingId]
    );
    if (existingToppings.length === 0) {
      res.status(404).json({ message: 'Topping tidak ditemukan.' });
      return;
    }

    await pool.query<ResultSetHeader>(
      'UPDATE seblak_toppings SET place_id = ?, topping_name = ?, price = ? WHERE topping_id = ?',
      [placeId, toppingName, price, toppingId]
    );
    res.json({ message: 'Topping berhasil diperbarui.' });
  } catch (err) {
    console.error('Admin update topping error:', err);
    const isDuplicate =
      typeof err === 'object' && err !== null && 'code' in err && err.code === 'ER_DUP_ENTRY';
    res.status(isDuplicate ? 409 : 500).json({
      message: isDuplicate ? 'Topping dengan nama tersebut sudah ada untuk tempat ini.' : 'Gagal memperbarui topping.',
    });
  }
});

router.delete('/toppings/:id', async (req, res) => {
  try {
    const toppingId = Number(req.params.id);
    if (!Number.isInteger(toppingId) || toppingId <= 0) {
      res.status(400).json({ message: 'ID topping tidak valid.' });
      return;
    }
    const [result] = await pool.query<ResultSetHeader>(
      'DELETE FROM seblak_toppings WHERE topping_id = ?',
      [toppingId]
    );
    if (result.affectedRows === 0) {
      res.status(404).json({ message: 'Topping tidak ditemukan.' });
      return;
    }
    res.json({ message: 'Topping berhasil dihapus.' });
  } catch (err) {
    console.error('Admin delete topping error:', err);
    res.status(500).json({ message: 'Gagal menghapus topping.' });
  }
});

// ======================== REVIEWS CRUD ========================
router.get('/reviews', async (_req, res) => {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT r.review_id, r.user_id, u.full_name, u.phone_number, r.place_id, p.place_name, r.rating, r.review, r.created_at
       FROM place_reviews r
       JOIN users u ON u.user_id = r.user_id
       JOIN seblak_places p ON p.place_id = r.place_id
       ORDER BY r.created_at DESC`
    );
    res.json({ reviews: rows });
  } catch (err) {
    console.error('Admin get reviews error:', err);
    res.status(500).json({ message: 'Gagal memuat daftar ulasan.' });
  }
});

router.put('/reviews/:id', async (req, res) => {
  try {
    const reviewId = Number(req.params.id);
    const rating = Number(req.body?.rating);
    const review = req.body?.review ? String(req.body.review).trim() : null;
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      res.status(400).json({ message: 'Rating harus antara 1 sampai 5.' });
      return;
    }
    await pool.query('UPDATE place_reviews SET rating = ?, review = ? WHERE review_id = ?', [
      rating,
      review,
      reviewId,
    ]);
    res.json({ message: 'Ulasan berhasil diperbarui.' });
  } catch (err) {
    console.error('Admin update review error:', err);
    res.status(500).json({ message: 'Gagal memperbarui ulasan.' });
  }
});

router.delete('/reviews/:id', async (req, res) => {
  try {
    const reviewId = Number(req.params.id);
    await pool.query('DELETE FROM place_reviews WHERE review_id = ?', [reviewId]);
    res.json({ message: 'Ulasan berhasil dihapus.' });
  } catch (err) {
    console.error('Admin delete review error:', err);
    res.status(500).json({ message: 'Gagal menghapus ulasan.' });
  }
});

// ======================== USERS CRUD ========================
router.get('/users', async (_req, res) => {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT user_id, full_name, phone_number, email, role, created_at FROM users ORDER BY user_id DESC'
    );
    res.json({ users: rows });
  } catch (err) {
    console.error('Admin get users error:', err);
    res.status(500).json({ message: 'Gagal memuat daftar pengguna.' });
  }
});

router.post('/users', async (req, res) => {
  try {
    const fullName = String(req.body?.full_name || '').trim();
    const rawPhone = String(req.body?.phone_number || '').trim();
    const rawEmail = req.body?.email ? String(req.body.email).trim() : '';
    const password = String(req.body?.password || '');
    const role = req.body?.role === 'admin' ? 'admin' : 'user';

    if (!fullName || !isValidPhoneNumber(rawPhone) || !isValidOptionalEmail(rawEmail) || password.length < 6) {
      res.status(400).json({ message: 'Data pengguna tidak valid (password minimal 6 karakter).' });
      return;
    }

    const phone = normalizePhoneNumber(rawPhone);
    const email = rawEmail.length > 0 ? rawEmail.toLowerCase() : null;
    const hash = await bcrypt.hash(password, 10);

    const [result] = await pool.query<ResultSetHeader>(
      'INSERT INTO users (full_name, phone_number, email, password, role) VALUES (?, ?, ?, ?, ?)',
      [fullName, phone, email, hash, role]
    );
    res.status(201).json({ user_id: result.insertId, message: 'Pengguna berhasil ditambahkan.' });
  } catch (err) {
    console.error('Admin create user error:', err);
    res.status(409).json({ message: 'Nomor HP atau email sudah terdaftar.' });
  }
});

router.put('/users/:id', async (req, res) => {
  try {
    const userId = Number(req.params.id);
    const fullName = String(req.body?.full_name || '').trim();
    const rawPhone = String(req.body?.phone_number || '').trim();
    const rawEmail = req.body?.email ? String(req.body.email).trim() : '';
    const role = req.body?.role === 'admin' ? 'admin' : 'user';
    const newPassword = req.body?.password ? String(req.body.password) : '';

    if (!fullName || !isValidPhoneNumber(rawPhone) || !isValidOptionalEmail(rawEmail)) {
      res.status(400).json({ message: 'Nama, nomor HP, atau email tidak valid.' });
      return;
    }

    const phone = normalizePhoneNumber(rawPhone);
    const email = rawEmail.length > 0 ? rawEmail.toLowerCase() : null;

    if (newPassword.length > 0) {
      if (newPassword.length < 6) {
        res.status(400).json({ message: 'Password baru minimal 6 karakter.' });
        return;
      }
      const hash = await bcrypt.hash(newPassword, 10);
      await pool.query(
        'UPDATE users SET full_name = ?, phone_number = ?, email = ?, role = ?, password = ? WHERE user_id = ?',
        [fullName, phone, email, role, hash, userId]
      );
    } else {
      await pool.query(
        'UPDATE users SET full_name = ?, phone_number = ?, email = ?, role = ? WHERE user_id = ?',
        [fullName, phone, email, role, userId]
      );
    }
    res.json({ message: 'Data pengguna berhasil diperbarui.' });
  } catch (err) {
    console.error('Admin update user error:', err);
    res.status(409).json({ message: 'Nomor HP atau email bentrok dengan pengguna lain.' });
  }
});

router.delete('/users/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const userId = Number(req.params.id);
    if (req.user!.user_id === userId) {
      res.status(400).json({ message: 'Anda tidak dapat menghapus akun admin yang sedang digunakan.' });
      return;
    }
    await pool.query('DELETE FROM users WHERE user_id = ?', [userId]);
    res.json({ message: 'Pengguna berhasil dihapus.' });
  } catch (err) {
    console.error('Admin delete user error:', err);
    res.status(500).json({ message: 'Gagal menghapus pengguna.' });
  }
});

export default router;
