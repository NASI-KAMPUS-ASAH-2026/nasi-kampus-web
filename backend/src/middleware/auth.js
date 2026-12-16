/**
 * Middleware autentikasi JWT
 * Memverifikasi token, memeriksa status aktif akun di database, dan melampirkan data user ke request
 */
import jwt from 'jsonwebtoken';
import prisma from '../config/database.js';

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

/**
 * Membuat JWT token untuk user yang terautentikasi
 * @param {{ id: number, email: string, role: string, name: string }} user
 * @returns {string} JWT token
 */
export function generateToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

/**
 * Middleware untuk memverifikasi JWT token dari header Authorization
 * Sekaligus memastikan akun masih ada dan berstatus aktif di database
 * Format header: `Authorization: Bearer <token>`
 */
export async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Token autentikasi tidak ditemukan.',
      });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);

    const rows = await prisma.$queryRaw`
      SELECT id, name, email, role, is_active AS isActive
      FROM users
      WHERE id = ${decoded.id}
      LIMIT 1
    `;
    const user = rows[0];

    if (!user) {
      return res.status(401).json({
        success: false,
        code: 'ACCOUNT_NOT_FOUND',
        message: 'Akun tidak ditemukan. Silakan login kembali.',
      });
    }

    if (!Boolean(user.isActive)) {
      return res.status(401).json({
        success: false,
        code: 'ACCOUNT_DISABLED',
        message: 'Akun Anda telah dinonaktifkan oleh Owner. Hubungi Owner untuk informasi lebih lanjut.',
      });
    }

    // Lampirkan data user terbaru dari database ke request
    req.user = {
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
      isActive: Boolean(user.isActive),
    };

    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token sudah kedaluwarsa. Silakan login kembali.',
      });
    }

    return res.status(401).json({
      success: false,
      message: 'Token tidak valid.',
    });
  }
}
