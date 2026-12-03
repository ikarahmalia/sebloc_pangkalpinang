import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const FALLBACK_JWT_SECRET = crypto.randomBytes(32).toString('hex');

export function getJwtSecret(): string {
  const configured = process.env.JWT_SECRET?.trim();
  return configured && configured.length > 0 ? configured : FALLBACK_JWT_SECRET;
}

export interface JwtUserPayload {
  user_id: number;
  full_name: string;
  phone_number: string;
  email: string | null;
  role: 'admin' | 'user';
}

export interface AuthenticatedRequest extends Request {
  user?: JwtUserPayload;
}

export function signToken(payload: JwtUserPayload): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: '7d' });
}

export function extractToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }
  const cookieToken = req.cookies?.selboc_token;
  if (typeof cookieToken === 'string' && cookieToken.trim().length > 0) {
    return cookieToken.trim();
  }
  return null;
}

export function optionalAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  const token = extractToken(req);
  if (!token) {
    next();
    return;
  }
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as JwtUserPayload;
    req.user = decoded;
  } catch {
    req.user = undefined;
  }
  next();
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractToken(req);
  if (!token) {
    res.status(401).json({ message: 'Silakan masuk terlebih dahulu untuk mengakses fitur ini.' });
    return;
  }
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as JwtUserPayload;
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ message: 'Sesi login tidak valid atau telah berakhir.' });
  }
}

export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ message: 'Autentikasi diperlukan.' });
    return;
  }
  if (req.user.role !== 'admin') {
    res.status(403).json({ message: 'Akses ditolak. Fitur ini khusus Administrator.' });
    return;
  }
  next();
}

export function setAuthCookie(res: Response, token: string): void {
  const isProd = process.env.NODE_ENV === 'production';
  res.cookie('selboc_token', token, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie('selboc_token', { path: '/' });
}
