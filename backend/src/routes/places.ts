import { Router } from 'express';
import type { RowDataPacket, ResultSetHeader } from 'mysql2';
import pool from '../config/db.js';
import { optionalAuth, requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { parseCoordinates } from '../utils/validation.js';

const router = Router();

interface PlaceRow extends RowDataPacket {
  place_id: number;
  place_name: string;
  address: string;
  phone_number: string | null;
  opening_hours: string | null;
  description: string | null;
  latitude: number;
  longitude: number;
  distance_meters: number | null;
  avg_rating: number;
  review_count: number;
  created_at: string;
  updated_at: string;
}

interface CategoryJoinRow extends RowDataPacket {
  place_id: number;
  category_id: number;
  category_name: string;
}

interface MenuRow extends RowDataPacket {
  menu_id: number;
  place_id: number;
  menu_name: string;
  price: number;
  spicy_level: string | null;
  description: string | null;
}

interface ToppingRow extends RowDataPacket {
  topping_id: number;
  place_id: number;
  topping_name: string;
  price: number;
}

interface ReviewRow extends RowDataPacket {
  review_id: number;
  user_id: number;
  place_id: number;
  full_name: string;
  rating: number;
  review: string | null;
  created_at: string;
}

router.get('/', optionalAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const q = String(req.query.q || '').trim();
    const categoryId = req.query.categoryId ? Number(req.query.categoryId) : null;
    const spicyLevel = String(req.query.spicyLevel || '').trim();
    const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : null;
    const radiusKm = req.query.radius ? Number(req.query.radius) : null;
    const sort = String(req.query.sort || 'nearest');
    const coords = parseCoordinates(req.query.lat, req.query.lng);

    const params: Array<string | number> = [];
    let distanceSelect = 'NULL AS distance_meters';
    if (coords) {
      const pointWkt = `POINT(${coords.lat} ${coords.lng})`;
      distanceSelect = 'ROUND(ST_Distance_Sphere(p.location, ST_GeomFromText(?, 4326))) AS distance_meters';
      params.push(pointWkt);
    }

    const whereClauses: string[] = ['1=1'];

    if (q.length > 0) {
      const like = `%${q}%`;
      whereClauses.push(
        `(p.place_name LIKE ? OR p.address LIKE ? OR p.description LIKE ? OR EXISTS (SELECT 1 FROM seblak_menus sm WHERE sm.place_id = p.place_id AND (sm.menu_name LIKE ? OR sm.description LIKE ?)))`
      );
      params.push(like, like, like, like, like);
    }

    if (categoryId && Number.isFinite(categoryId)) {
      whereClauses.push(
        `EXISTS (SELECT 1 FROM place_categories pc WHERE pc.place_id = p.place_id AND pc.category_id = ?)`
      );
      params.push(categoryId);
    }

    if (spicyLevel.length > 0) {
      whereClauses.push(
        `EXISTS (SELECT 1 FROM seblak_menus sm WHERE sm.place_id = p.place_id AND sm.spicy_level = ?)`
      );
      params.push(spicyLevel);
    }

    if (maxPrice && Number.isFinite(maxPrice) && maxPrice > 0) {
      whereClauses.push(
        `EXISTS (SELECT 1 FROM seblak_menus sm WHERE sm.place_id = p.place_id AND sm.price <= ?)`
      );
      params.push(maxPrice);
    }

    let havingClause = '';
    if (coords && radiusKm && Number.isFinite(radiusKm) && radiusKm > 0) {
      havingClause = 'HAVING distance_meters <= ?';
      params.push(radiusKm * 1000);
    }

    let orderBy = 'p.place_id ASC';
    if (sort === 'nearest' && coords) {
      orderBy = 'distance_meters ASC, avg_rating DESC';
    } else if (sort === 'rating') {
      orderBy = 'avg_rating DESC, review_count DESC, p.place_name ASC';
    } else if (sort === 'name') {
      orderBy = 'p.place_name ASC';
    } else if (coords) {
      orderBy = 'distance_meters ASC';
    }

    const sql = `
      SELECT
        p.place_id,
        p.place_name,
        p.address,
        p.phone_number,
        p.opening_hours,
        p.description,
        ST_Latitude(p.location) AS latitude,
        ST_Longitude(p.location) AS longitude,
        ${distanceSelect},
        COALESCE(ROUND(AVG(r.rating), 1), 0) AS avg_rating,
        COUNT(DISTINCT r.review_id) AS review_count,
        p.created_at,
        p.updated_at
      FROM seblak_places p
      LEFT JOIN place_reviews r ON r.place_id = p.place_id
      WHERE ${whereClauses.join(' AND ')}
      GROUP BY p.place_id
      ${havingClause}
      ORDER BY ${orderBy}
    `;

    const [places] = await pool.query<PlaceRow[]>(sql, params);

    if (places.length === 0) {
      res.json({ places: [] });
      return;
    }

    const placeIds = places.map((p) => p.place_id);
    const placeholders = placeIds.map(() => '?').join(',');

    const [catRows] = await pool.query<CategoryJoinRow[]>(
      `SELECT pc.place_id, c.category_id, c.category_name
       FROM place_categories pc
       JOIN seblak_categories c ON c.category_id = pc.category_id
       WHERE pc.place_id IN (${placeholders})
       ORDER BY c.category_name ASC`,
      placeIds
    );

    const [menuRows] = await pool.query<MenuRow[]>(
      `SELECT menu_id, place_id, menu_name, price, spicy_level, description
       FROM seblak_menus
       WHERE place_id IN (${placeholders})
       ORDER BY price ASC`,
      placeIds
    );

    let favoriteSet = new Set<number>();
    if (req.user) {
      const [favRows] = await pool.query<RowDataPacket[]>(
        `SELECT place_id FROM favorites WHERE user_id = ?`,
        [req.user.user_id]
      );
      favoriteSet = new Set(favRows.map((f) => Number(f.place_id)));
    }

    const catsByPlace = new Map<number, Array<{ category_id: number; category_name: string }>>();
    for (const c of catRows) {
      const list = catsByPlace.get(c.place_id) || [];
      list.push({ category_id: c.category_id, category_name: c.category_name });
      catsByPlace.set(c.place_id, list);
    }

    const menusByPlace = new Map<number, MenuRow[]>();
    for (const m of menuRows) {
      const list = menusByPlace.get(m.place_id) || [];
      list.push(m);
      menusByPlace.set(m.place_id, list);
    }

    const enriched = places.map((p) => {
      const menus = menusByPlace.get(p.place_id) || [];
      const prices = menus.map((m) => Number(m.price));
      return {
        ...p,
        avg_rating: Number(p.avg_rating || 0),
        review_count: Number(p.review_count || 0),
        distance_meters: p.distance_meters !== null ? Number(p.distance_meters) : null,
        categories: catsByPlace.get(p.place_id) || [],
        menus,
        min_price: prices.length > 0 ? Math.min(...prices) : null,
        max_price: prices.length > 0 ? Math.max(...prices) : null,
        is_favorite: favoriteSet.has(p.place_id),
      };
    });

    res.json({ places: enriched });
  } catch (err) {
    console.error('Get places error:', err);
    res.status(500).json({ message: 'Gagal mengambil data tempat seblak.' });
  }
});

router.get('/:id', optionalAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const placeId = Number(req.params.id);
    if (!Number.isInteger(placeId) || placeId <= 0) {
      res.status(400).json({ message: 'ID tempat seblak tidak valid.' });
      return;
    }

    const coords = parseCoordinates(req.query.lat, req.query.lng);
    const params: Array<string | number> = [];
    let distanceSelect = 'NULL AS distance_meters';
    if (coords) {
      distanceSelect = 'ROUND(ST_Distance_Sphere(p.location, ST_GeomFromText(?, 4326))) AS distance_meters';
      params.push(`POINT(${coords.lat} ${coords.lng})`);
    }
    params.push(placeId);

    const [places] = await pool.query<PlaceRow[]>(
      `SELECT
         p.place_id,
         p.place_name,
         p.address,
         p.phone_number,
         p.opening_hours,
         p.description,
         ST_Latitude(p.location) AS latitude,
         ST_Longitude(p.location) AS longitude,
         ${distanceSelect},
         COALESCE(ROUND(AVG(r.rating), 1), 0) AS avg_rating,
         COUNT(DISTINCT r.review_id) AS review_count,
         p.created_at,
         p.updated_at
       FROM seblak_places p
       LEFT JOIN place_reviews r ON r.place_id = p.place_id
       WHERE p.place_id = ?
       GROUP BY p.place_id`,
      params
    );

    if (places.length === 0) {
      res.status(404).json({ message: 'Tempat seblak tidak ditemukan.' });
      return;
    }

    const place = places[0];

    const [categories] = await pool.query<CategoryJoinRow[]>(
      `SELECT pc.place_id, c.category_id, c.category_name
       FROM place_categories pc
       JOIN seblak_categories c ON c.category_id = pc.category_id
       WHERE pc.place_id = ?
       ORDER BY c.category_name ASC`,
      [placeId]
    );

    const [menus] = await pool.query<MenuRow[]>(
      `SELECT menu_id, place_id, menu_name, price, spicy_level, description
       FROM seblak_menus
       WHERE place_id = ?
       ORDER BY price ASC`,
      [placeId]
    );

    const [toppings] = await pool.query<ToppingRow[]>(
      `SELECT topping_id, place_id, topping_name, price
       FROM seblak_toppings
       WHERE place_id = ?
       ORDER BY topping_name ASC`,
      [placeId]
    );

    const [reviews] = await pool.query<ReviewRow[]>(
      `SELECT r.review_id, r.user_id, r.place_id, u.full_name, r.rating, r.review, r.created_at
       FROM place_reviews r
       JOIN users u ON u.user_id = r.user_id
       WHERE r.place_id = ?
       ORDER BY r.created_at DESC`,
      [placeId]
    );

    let isFavorite = false;
    if (req.user) {
      const [favs] = await pool.query<RowDataPacket[]>(
        'SELECT favorite_id FROM favorites WHERE user_id = ? AND place_id = ? LIMIT 1',
        [req.user.user_id, placeId]
      );
      isFavorite = favs.length > 0;
    }

    res.json({
      place: {
        ...place,
        avg_rating: Number(place.avg_rating || 0),
        review_count: Number(place.review_count || 0),
        distance_meters: place.distance_meters !== null ? Number(place.distance_meters) : null,
        categories: categories.map((c) => ({
          category_id: c.category_id,
          category_name: c.category_name,
        })),
        menus,
        toppings: toppings.map((topping) => ({ ...topping, price: Number(topping.price) })),
        reviews,
        is_favorite: isFavorite,
      },
    });
  } catch (err) {
    console.error('Get place detail error:', err);
    res.status(500).json({ message: 'Gagal memuat detail tempat seblak.' });
  }
});

router.post('/:id/reviews', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const placeId = Number(req.params.id);
    const rating = Number(req.body?.rating);
    const review = req.body?.review ? String(req.body.review).trim() : null;

    if (!Number.isInteger(placeId) || placeId <= 0) {
      res.status(400).json({ message: 'ID tempat tidak valid.' });
      return;
    }

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      res.status(400).json({ message: 'Rating harus berupa angka bulat antara 1 sampai 5.' });
      return;
    }

    const [placeRows] = await pool.query<RowDataPacket[]>(
      'SELECT place_id FROM seblak_places WHERE place_id = ? LIMIT 1',
      [placeId]
    );
    if (placeRows.length === 0) {
      res.status(404).json({ message: 'Tempat seblak tidak ditemukan.' });
      return;
    }

    const [result] = await pool.query<ResultSetHeader>(
      'INSERT INTO place_reviews (user_id, place_id, rating, review) VALUES (?, ?, ?, ?)',
      [req.user!.user_id, placeId, rating, review]
    );

    res.status(201).json({
      review: {
        review_id: result.insertId,
        user_id: req.user!.user_id,
        place_id: placeId,
        full_name: req.user!.full_name,
        rating,
        review,
        created_at: new Date().toISOString(),
      },
    });
  } catch (err) {
    console.error('Post review error:', err);
    res.status(500).json({ message: 'Gagal mengirim ulasan.' });
  }
});

export default router;
