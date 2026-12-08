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
    const { email, password } = req.body;

    // Cari user berdasarkan email
    const user = await prisma.user.findUnique({ where: { email } });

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

    // Buat JWT token
    const token = generateToken(user);

    // Kirim response tanpa password
    const { password: _, ...userWithoutPassword } = user;

    return res.json({
      success: true,
      message: 'Login berhasil.',
      data: {
        token,
        user: userWithoutPassword,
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
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User tidak ditemukan.',
      });
    }

    return res.json({
      success: true,
      data: user,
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
