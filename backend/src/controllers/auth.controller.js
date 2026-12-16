/**
 * Controller Autentikasi
 * Menangani login, profil user, dan perubahan password
 */
import bcrypt from 'bcryptjs';
import prisma from '../config/database.js';
import { generateToken } from '../middleware/auth.js';

/**
 * Login user dengan email dan password
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
export async function login(req, res) {
  try {
    const { email, password, role } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();

    // Cari user berdasarkan email (termasuk status aktif)
    const rows = await prisma.$queryRaw`
      SELECT id, name, email, password, role, is_active AS isActive, created_at AS createdAt, updated_at AS updatedAt
      FROM users
      WHERE email = ${normalizedEmail}
      LIMIT 1
    `;
    const user = rows[0];

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Email atau password salah.',
      });
    }

    // Bandingkan password
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Email atau password salah.',
      });
    }

    // Periksa status aktif akun
    if (!Boolean(user.isActive)) {
      return res.status(403).json({
        success: false,
        message: 'Akun Anda telah dinonaktifkan oleh Owner. Tidak dapat masuk ke sistem.',
      });
    }

    // Validasi kesesuaian role yang dipilih dengan role akun
    if (!role || !['admin', 'owner', 'kitchen'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Role wajib dipilih (Admin, Owner, atau Tim Dapur).',
      });
    }

    if (user.role !== role) {
      return res.status(403).json({
        success: false,
        message: 'Role yang dipilih tidak sesuai dengan email akun ini.',
      });
    }

    // Buat JWT token
    const token = generateToken(user);

    // Kirim response tanpa password
    const { password: _, isActive: rawActive, ...rest } = user;

    return res.json({
      success: true,
      message: 'Login berhasil.',
      data: {
        token,
        user: {
          ...rest,
          isActive: Boolean(rawActive),
        },
      },
    });
  } catch (error) {
    console.error('[AuthController.login]', error);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan pada server.',
    });
  }
}

/**
 * Mendapatkan profil user yang sedang login
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
export async function getMe(req, res) {
  try {
    const rows = await prisma.$queryRaw`
      SELECT id, name, email, role, is_active AS isActive, created_at AS createdAt, updated_at AS updatedAt
      FROM users
      WHERE id = ${req.user.id}
      LIMIT 1
    `;
    const user = rows[0];

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User tidak ditemukan.',
      });
    }

    if (!Boolean(user.isActive)) {
      return res.status(401).json({
        success: false,
        code: 'ACCOUNT_DISABLED',
        message: 'Akun Anda telah dinonaktifkan oleh Owner.',
      });
    }

    return res.json({
      success: true,
      data: {
        ...user,
        isActive: Boolean(user.isActive),
      },
    });
  } catch (error) {
    console.error('[AuthController.getMe]', error);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan pada server.',
    });
  }
}

/**
 * Mengubah password user yang sedang login
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
export async function changePassword(req, res) {
  try {
    const { oldPassword, newPassword } = req.body;

    if (!oldPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Password lama dan password baru wajib diisi.',
      });
    }

    if (newPassword.length < 4) {
      return res.status(400).json({
        success: false,
        message: 'Password baru minimal 4 karakter.',
      });
    }

    // Ambil user dari database untuk mendapatkan hash password
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User tidak ditemukan.',
      });
    }

    // Verifikasi password lama
    const isMatch = await bcrypt.compare(oldPassword, user.password);

    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Password lama tidak sesuai.',
      });
    }

    // Hash password baru dan update
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await prisma.user.update({
      where: { id: req.user.id },
      data: { password: hashedPassword },
    });

    return res.json({
      success: true,
      message: 'Password berhasil diubah.',
    });
  } catch (error) {
    console.error('[AuthController.changePassword]', error);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan pada server.',
    });
  }
}
