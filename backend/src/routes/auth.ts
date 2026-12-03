import { Router } from 'express';
import bcrypt from 'bcryptjs';
import type { RowDataPacket, ResultSetHeader } from 'mysql2';
import pool from '../config/db.js';
import {
  clearAuthCookie,
  requireAuth,
  setAuthCookie,
  signToken,
  type AuthenticatedRequest,
  type JwtUserPayload,
} from '../middleware/auth.js';
import {
  isValidOptionalEmail,
  isValidPhoneNumber,
  normalizePhoneNumber,
} from '../utils/validation.js';

const router = Router();

interface UserRow extends RowDataPacket {
  user_id: number;
  full_name: string;
  phone_number: string;
  email: string | null;
  password: string;
  role: 'admin' | 'user';
  created_at: string;
}

router.post('/register', async (req, res) => {
  try {
    const fullName = String(req.body?.full_name || '').trim();
    const rawPhone = String(req.body?.phone_number || '').trim();
    const rawEmail = req.body?.email ? String(req.body.email).trim() : '';
    const password = String(req.body?.password || '');

    if (fullName.length < 2) {
      res.status(400).json({ message: 'Nama lengkap minimal 2 karakter.' });
      return;
    }

    if (!isValidPhoneNumber(rawPhone)) {
      res.status(400).json({ message: 'Nomor HP tidak valid. Gunakan format Indonesia (contoh: 081234567890).' });
      return;
    }

    if (!isValidOptionalEmail(rawEmail)) {
      res.status(400).json({ message: 'Format email tidak valid.' });
      return;
    }

    if (password.length < 6) {
      res.status(400).json({ message: 'Password minimal 6 karakter.' });
      return;
    }

    const phone = normalizePhoneNumber(rawPhone);
    const email = rawEmail.length > 0 ? rawEmail.toLowerCase() : null;

    const [existingPhone] = await pool.query<UserRow[]>(
      'SELECT user_id FROM users WHERE phone_number = ? LIMIT 1',
      [phone]
    );
    if (existingPhone.length > 0) {
      res.status(409).json({ message: 'Nomor HP sudah terdaftar. Silakan masuk atau gunakan nomor lain.' });
      return;
    }

    if (email) {
      const [existingEmail] = await pool.query<UserRow[]>(
        'SELECT user_id FROM users WHERE email = ? LIMIT 1',
        [email]
      );
      if (existingEmail.length > 0) {
        res.status(409).json({ message: 'Email sudah digunakan oleh akun lain.' });
        return;
      }
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const [result] = await pool.query<ResultSetHeader>(
      'INSERT INTO users (full_name, phone_number, email, password, role) VALUES (?, ?, ?, ?, ?)',
      [fullName, phone, email, hashedPassword, 'user']
    );

    const payload: JwtUserPayload = {
      user_id: result.insertId,
      full_name: fullName,
      phone_number: phone,
      email,
      role: 'user',
    };

    const token = signToken(payload);
    setAuthCookie(res, token);
    res.status(201).json({ token, user: payload });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ message: 'Terjadi kesalahan saat mendaftarkan akun.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const rawPhone = String(req.body?.phone_number || '').trim();
    const password = String(req.body?.password || '');

    if (!rawPhone || !password) {
      res.status(400).json({ message: 'Nomor HP dan password wajib diisi.' });
      return;
    }

    const phone = normalizePhoneNumber(rawPhone);
    const [rows] = await pool.query<UserRow[]>(
      'SELECT user_id, full_name, phone_number, email, password, role FROM users WHERE phone_number = ? LIMIT 1',
      [phone]
    );

    if (rows.length === 0) {
      res.status(401).json({ message: 'Nomor HP atau password salah.' });
      return;
    }

    const userRow = rows[0];
    const match = await bcrypt.compare(password, userRow.password);
    if (!match) {
      res.status(401).json({ message: 'Nomor HP atau password salah.' });
      return;
    }

    const payload: JwtUserPayload = {
      user_id: userRow.user_id,
      full_name: userRow.full_name,
      phone_number: userRow.phone_number,
      email: userRow.email,
      role: userRow.role,
    };

    const token = signToken(payload);
    setAuthCookie(res, token);
    res.json({ token, user: payload });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Terjadi kesalahan saat proses login.' });
  }
});

router.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ message: 'Berhasil keluar.' });
});

router.get('/me', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const [rows] = await pool.query<UserRow[]>(
      'SELECT user_id, full_name, phone_number, email, role FROM users WHERE user_id = ? LIMIT 1',
      [req.user!.user_id]
    );
    if (rows.length === 0) {
      clearAuthCookie(res);
      res.status(401).json({ message: 'Akun tidak ditemukan.' });
      return;
    }
    const user: JwtUserPayload = {
      user_id: rows[0].user_id,
      full_name: rows[0].full_name,
      phone_number: rows[0].phone_number,
      email: rows[0].email,
      role: rows[0].role,
    };
    const token = signToken(user);
    res.json({ user, token });
  } catch (err) {
    console.error('Me error:', err);
    res.status(500).json({ message: 'Gagal memuat profil pengguna.' });
  }
});

export default router;
